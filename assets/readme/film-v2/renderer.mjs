/**
 * renderer.mjs — film-v2 → MP4.
 * film-v2 を 1 フレームずつ描画して MP4 にする。
 *
 * One capture, several encodes: the JPEG stream from Chrome is written to
 * every sink's stdin, and each sink does its own downscale and frame drop in
 * the filter chain. No second decode pass, no intermediate frames on disk.
 *
 *   node film-v2/renderer.mjs                     # 1080p60 + 720p60
 *   node film-v2/renderer.mjs --scale 2           # 4K60 master + 1080p60 + 720p60
 *   node film-v2/renderer.mjs --fps 24 --preview  # fast QA pass
 *   node film-v2/renderer.mjs --from 30 --to 39   # one scene
 *
 * Made by Nitin Sharma.
 */

import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { HERE, openFilm } from "./engine/harness.mjs";

const OUT = join(HERE, "output");
mkdirSync(OUT, { recursive: true });

// ── args（引数） ──
const argv = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i === -1 ? fallback : argv[i + 1];
};
const has = (name) => argv.includes(`--${name}`);

const FPS = Number(arg("fps", 60));
const SCALE = Number(arg("scale", 1));
const PREVIEW = has("preview");
const NAME = arg("name", "ningx-film");
const PORT = Number(arg("port", 9361));
const FROM = Number(arg("from", 0));
const TO = arg("to", null);
const POSTER_AT = Number(arg("poster-at", 51.9));
const AUDIO = arg("audio", join(OUT, "score.wav"));
const CHROME = arg("chrome", undefined);

let film = await openFilm({ port: PORT, scale: SCALE, chrome: CHROME });
const duration = film.duration;

// A 4K pass is a heavy compositor job: Chromium rasterises a 3840x2160 surface
// in software on every capture, and after a few hundred frames the renderer can
// wedge. The CDP call then hangs until its deadline and takes the whole pass
// with it. Every frame is a pure function of `t`, so the honest recovery is a
// fresh browser and a re-seek — never a lost fifty minutes.
// （4K はソフトウェア描画で重く、数百フレームで固まることがある。作り直して継続）
const pageErrors = [];
const BOOT_FRAMES = Number(arg("boot-frames", 300)); // ~5s of film; a fresh renderer resets the drift
let restarts = 0;
let sinceBoot = 0;

async function reboot(t, why) {
  restarts++;
  console.error(`  ! ${why} at ${t.toFixed(2)}s — restarting browser (${restarts})`);
  pageErrors.push(...film.errors);
  try {
    film.close();
  } catch {
    /* already gone */
  }
  await new Promise((r) => setTimeout(r, 1200));
  // A fresh port: the old static server may not have released its socket yet.
  film = await openFilm({ port: PORT + 10 * restarts, scale: SCALE, chrome: CHROME });
  sinceBoot = 0;
}

async function withRecovery(t, fn) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (attempt >= 3) throw err;
      await reboot(t, err.message);
    }
  }
}

const capture = async (t) => {
  if (sinceBoot >= BOOT_FRAMES) await reboot(t, "scheduled restart");
  sinceBoot++;
  return withRecovery(t, async () => {
    await film.seek(t);
    return film.jpeg(96);
  });
};

const START = Math.max(0, Math.min(duration, FROM));
const END = TO === null ? duration : Math.max(START, Math.min(duration, Number(TO)));
const partial = TO !== null;
const withAudio = existsSync(AUDIO) && !partial;

const total = Math.round((END - START) * FPS);
const OUT_W = 1920 * SCALE;
const OUT_H = 1080 * SCALE;

console.log(
  `rendering ${total} frames at ${FPS}fps — ${START}s → ${END}s, ${OUT_W}x${OUT_H}` +
    (withAudio ? `, audio ${AUDIO.split(/[\\/]/).pop()}` : ", silent"),
);

// ── ffmpeg sinks（ffmpeg へ流す） ──
function openEncoder(outPath, width, crf, preset, outFps = FPS, maxMbps = null) {
  const args = [
    "-hide_banner",
    "-loglevel", "error",
    "-f", "image2pipe",
    "-framerate", String(FPS),
    "-i", "-",
  ];

  if (withAudio) args.push("-ss", String(START), "-i", AUDIO);

  const chain = [];
  if (width && width !== OUT_W) chain.push(`scale=${width}:-2:flags=lanczos`);
  if (outFps !== FPS) chain.push(`fps=${outFps}`);
  if (chain.length) args.push("-vf", chain.join(","));

  args.push(
    "-c:v", "libx264",
    "-preset", preset,
    "-crf", String(crf),
    // B-frames buy back bitrate on a piece that is mostly slow drift and type.
    "-bf", "2",
    "-pix_fmt", "yuv420p",
    "-profile:v", "high",
    "-level", "5.2",
    "-g", String(outFps * 2),
    "-movflags", "+faststart",
  );

  // CRF alone starves fast motion: the encoder spends the budget on the first
  // fast move and smears everything after it. A ceiling with a two-second
  // buffer keeps cuts clean without inflating the quiet shots.
  if (maxMbps) args.push("-maxrate", `${maxMbps}M`, "-bufsize", `${maxMbps * 2}M`);

  if (withAudio) {
    args.push("-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", "-shortest");
  }

  args.push("-y", outPath);
  return spawn("ffmpeg", args, { stdio: ["pipe", "inherit", "inherit"] });
}

const suffix = PREVIEW ? "-preview" : "";
const masterPath = join(OUT, `${NAME}${suffix}.mp4`);
const smallPath = join(OUT, `${NAME}${suffix}-720.mp4`);
const fourKPath = join(OUT, `${NAME}${suffix}-4k.mp4`);
const posterPath = join(OUT, `${NAME}-poster.png`);

const sinks = [];
const addSink = (path, ...rest) => sinks.push({ path, proc: openEncoder(path, ...rest) });

if (SCALE >= 2) {
  // Three simultaneous x264 encoders on top of a 4K software raster is more
  // memory than this machine has. Two here; 720p is derived from the finished
  // 1080p master below, which is also the better source for it.
  // （4K 時は 720p を 1080p から後段で作る）
  addSink(fourKPath, 3840, 17, "medium", 60, 60);
  addSink(masterPath, 1920, 18, "slow", 60, 18);
} else if (PREVIEW) {
  addSink(masterPath, 1920, 20, "veryfast", FPS, 14);
} else {
  addSink(masterPath, 1920, 18, "slow", 60, 18);
  addSink(smallPath, 1280, 20, "medium", 60, 8);
}

const write = (stream, buf) =>
  new Promise((res) => {
    if (stream.write(buf)) return res();
    stream.once("drain", res);
  });

// ── frame loop（フレームループ） ──
const t0 = Date.now();
let posterDone = partial;

for (let f = 0; f < total; f++) {
  const t = START + f / FPS;

  const buf = await capture(t);
  for (const s of sinks) await write(s.proc.stdin, buf);

  if (!posterDone && t >= POSTER_AT) {
    const png = await withRecovery(t, () => film.png());
    if (SCALE > 1) {
      // The capture inherits deviceScaleFactor, so a 4K pass would write a 4K
      // poster. The README shows it at 1920 and a 6 MB PNG behind a README
      // image is a bad trade, so downscale once with lanczos.
      // （ポスターは常に1920幅）
      const big = posterPath.replace(/\.png$/, ".4k.png");
      writeFileSync(big, png);
      spawnSync("ffmpeg", [
        "-hide_banner", "-loglevel", "error", "-i", big,
        "-vf", "scale=1920:-2:flags=lanczos", "-y", posterPath,
      ], { stdio: "inherit" });
      rmSync(big, { force: true });
    } else {
      writeFileSync(posterPath, png);
    }
    posterDone = true;
  }

  if (f % Math.max(1, Math.round(FPS)) === 0) {
    const pct = ((f / total) * 100).toFixed(0).padStart(3);
    const secs = ((Date.now() - t0) / 1000).toFixed(0);
    const eta = f > 0 ? (((Date.now() - t0) / f) * (total - f)) / 1000 : 0;
    process.stdout.write(`  ${pct}%  frame ${f}/${total}  ${secs}s  eta ${eta.toFixed(0)}s\n`);
  }
}

for (const s of sinks) s.proc.stdin.end();
await Promise.all(
  sinks.map(
    (s) =>
      new Promise((res, rej) => {
        s.proc.on("close", (c) => (c === 0 ? res() : rej(new Error(`${s.path} exited ${c}`))));
      }),
  ),
);

if (!posterDone) {
  const pt = Math.min(POSTER_AT, duration);
  writeFileSync(posterPath, await withRecovery(pt, async () => {
    await film.seek(pt);
    return film.png();
  }));
}

// ── derived（派生） ──
const run = (args) =>
  new Promise((res, rej) => {
    const p = spawn("ffmpeg", args, { stdio: "inherit" });
    p.on("close", (c) => (c === 0 ? res() : rej(new Error(`ffmpeg exited ${c}`))));
  });

if (existsSync(posterPath)) {
  // ffmpeg will not read and write the same PNG — go through a temp file.
  const tmp = join(OUT, "_poster.tmp.png");
  await run([
    "-hide_banner", "-loglevel", "error",
    "-i", posterPath,
    "-vf", "scale=1920:-2:flags=lanczos",
    "-y", tmp,
  ]);
  rmSync(posterPath, { force: true });
  writeFileSync(posterPath, readFileSync(tmp));
  rmSync(tmp, { force: true });
}

// The 720p deliverable, from the finished 1080p master. Only needed on a 4K
// pass, where it is not encoded live. （4K 実行時のみ 720p を生成）
if (SCALE >= 2 && !partial && existsSync(masterPath)) {
  await run([
    "-hide_banner", "-loglevel", "error",
    "-i", masterPath,
    "-vf", "scale=1280:-2:flags=lanczos",
    "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-bf", "2",
    "-pix_fmt", "yuv420p", "-profile:v", "high", "-level", "4.0",
    "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "2",
    "-movflags", "+faststart", "-y", smallPath,
  ]);
}

const allErrors = [...pageErrors, ...film.errors];
if (allErrors.length) {
  console.log("\npage errors during render:");
  for (const e of [...new Set(allErrors)].slice(0, 10)) console.log("  " + e);
}
if (restarts) console.log(`\n${restarts} browser restart(s) — frames were re-seeked, the timeline is unaffected`);

console.log(`done in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
for (const s of sinks) {
  console.log(`  ${s.path}  ${(statSync(s.path).size / 1048576).toFixed(1)} MB`);
}
if (existsSync(posterPath)) console.log(`  ${posterPath}`);

film.close();
process.exit(0);
