/**
 * verify.mjs — proves the deliverables are what they claim.
 * 納品物が主張どおりかを検証する。
 *
 * The one that matters: duplicate-frame count. A file that says 60 fps but was
 * captured at 30 returns ~50% identical neighbours. A real 60 fps capture
 * returns ~0. That number is the proof, not the encoder's word for it.
 * （重複フレーム数が本当の fps を暴く）
 *
 *   node film-v2/verify.mjs
 *   node film-v2/verify.mjs --max-dup 2
 */

import { spawnSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { HERE } from "./engine/harness.mjs";
import { DUR } from "./timeline.mjs";

const OUT = join(HERE, "output");
const argv = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i === -1 ? fallback : argv[i + 1];
};
const MAX_DUP = Number(arg("max-dup", 2)); // percent

const probe = (file) => {
  const r = spawnSync(
    "ffprobe",
    ["-v", "error", "-print_format", "json", "-show_streams", "-show_format", file],
    { encoding: "utf8", maxBuffer: 1 << 24 },
  );
  if (r.status !== 0) throw new Error(`ffprobe failed on ${file}`);
  const j = JSON.parse(r.stdout);
  const v = j.streams.find((s) => s.codec_type === "video");
  const a = j.streams.find((s) => s.codec_type === "audio");
  return { v, a, format: j.format };
};

/** Count consecutive identical frame hashes. */
const duplicates = (file) => {
  const r = spawnSync(
    "ffmpeg",
    ["-hide_banner", "-loglevel", "error", "-i", file, "-map", "0:v:0", "-f", "framemd5", "-"],
    { encoding: "utf8", maxBuffer: 1 << 28 },
  );
  if (r.status !== 0) throw new Error(`framemd5 failed on ${file}`);
  const lines = r.stdout.split(/\r?\n/).filter((l) => l && !l.startsWith("#"));
  let prev = null;
  let dup = 0;
  for (const l of lines) {
    const parts = l.split(",");
    const h = (parts[5] || "").trim();
    if (prev !== null && h === prev) dup++;
    prev = h;
  }
  return { frames: lines.length, dup };
};

/** Longest run of pure black, and where it starts. */
const blackRuns = (file) => {
  const r = spawnSync(
    "ffmpeg",
    [
      "-hide_banner", "-nostats",
      "-i", file,
      "-map", "0:v:0",
      "-vf", "blackdetect=d=0.4:pix_th=0.06",
      "-f", "null", "-",
    ],
    { encoding: "utf8", maxBuffer: 1 << 24 },
  );
  const out = (r.stderr || "") + (r.stdout || "");
  return [...out.matchAll(/black_start:([\d.]+)\s+black_end:([\d.]+)/g)].map((m) => ({
    start: Number(m[1]),
    end: Number(m[2]),
  }));
};

const files = [
  { label: "1080p60 master", path: join(OUT, "ningx-film.mp4"), w: 1920, h: 1080, fps: 60, dur: DUR },
  { label: "720p60", path: join(OUT, "ningx-film-720.mp4"), w: 1280, h: 720, fps: 60, dur: DUR },
  { label: "4K60 master", path: join(OUT, "ningx-film-4k.mp4"), w: 3840, h: 2160, fps: 60, dur: DUR, optional: true },
  { label: "30s cut", path: join(OUT, "ningx-film-30s.mp4"), w: 1920, h: 1080, fps: 60, dur: 30 },
];

let failures = 0;
const fail = (m) => {
  failures++;
  console.log(`    ✗ ${m}`);
};
const ok = (m) => console.log(`    ✓ ${m}`);

console.log(`\nverifying deliverables in ${OUT}\n`);

for (const f of files) {
  if (!existsSync(f.path)) {
    if (f.optional) {
      console.log(`${f.label} — not built, skipped`);
      continue;
    }
    console.log(`${f.label} — MISSING`);
    failures++;
    continue;
  }

  const { v, a, format } = probe(f.path);
  const size = (statSync(f.path).size / 1048576).toFixed(1);
  const dur = Number(format.duration);
  const [num, den] = String(v.avg_frame_rate).split("/").map(Number);
  const fps = den ? num / den : 0;

  console.log(`${f.label}  ${size} MB  ${v.width}x${v.height}  ${fps.toFixed(3)} fps  ${dur.toFixed(3)}s`);

  if (v.width !== f.w || v.height !== f.h) fail(`resolution ${v.width}x${v.height}, expected ${f.w}x${f.h}`);
  else ok(`${f.w}x${f.h}`);

  if (Math.abs(fps - f.fps) > 0.01) fail(`frame rate ${fps.toFixed(3)}, expected ${f.fps}`);
  else ok(`${f.fps} fps`);

  if (Math.abs(dur - f.dur) > 0.06) fail(`duration ${dur.toFixed(3)}s, expected ${f.dur}s`);
  else ok(`duration ${dur.toFixed(3)}s`);

  if (!a) fail("no audio stream");
  else if (Number(a.sample_rate) !== 48000 || a.channels !== 2) {
    fail(`audio ${a.sample_rate} Hz ${a.channels}ch, expected 48000 Hz 2ch`);
  } else ok(`audio AAC 48 kHz stereo`);

  const d = duplicates(f.path);
  const pct = (d.dup / Math.max(1, d.frames)) * 100;
  if (pct > MAX_DUP) fail(`${d.dup}/${d.frames} duplicate frames (${pct.toFixed(1)}%) — capture is not ${f.fps} fps`);
  else ok(`${d.dup}/${d.frames} duplicate frames (${pct.toFixed(1)}%)`);

  const blacks = blackRuns(f.path);
  const bad = blacks.filter((b) => b.start > 0.6 && b.end < f.dur - 0.6);
  if (bad.length) fail(`${bad.length} black run(s) inside the film: ${bad.map((b) => `${b.start.toFixed(2)}–${b.end.toFixed(2)}`).join(", ")}`);
  else ok(blacks.length ? `black only at head/tail (${blacks.map((b) => b.start.toFixed(1) + "s").join(", ")})` : "no black frames");

  console.log("");
}

// ── poster + gif（静止画と GIF） ──
const poster = join(OUT, "ningx-film-poster.png");
if (existsSync(poster)) {
  const { v } = probe(poster);
  console.log(`poster  ${(statSync(poster).size / 1048576).toFixed(2)} MB  ${v.width}x${v.height}`);
  if (v.width !== 1920) fail("poster is not 1920 wide");
  else ok("poster 1920 wide");
} else {
  console.log("poster — MISSING");
  failures++;
}

const gif = join(OUT, "ningx-film-loop.gif");
if (existsSync(gif)) {
  const size = statSync(gif).size / 1048576;
  console.log(`\nloop gif  ${size.toFixed(2)} MB`);
  if (size > 9) fail(`gif is ${size.toFixed(1)} MB — GitHub will be slow above 9`);
  else ok("gif under 9 MB");
} else {
  console.log("\nloop gif — not built, skipped");
}

console.log(failures === 0 ? "\nALL CHECKS PASS\n" : `\n${failures} CHECK(S) FAILED\n`);
process.exit(failures === 0 ? 0 : 1);
