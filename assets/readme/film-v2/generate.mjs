/**
 * generate.mjs — one entry point for the whole film.
 * フィルム全体のビルド入口。
 *
 *   node film-v2/generate.mjs              # score → 1080p60 master → 30s cut → gif
 *   node film-v2/generate.mjs audio        # score only
 *   node film-v2/generate.mjs render       # render only
 *   node film-v2/generate.mjs cut          # 30s condensed cut
 *   node film-v2/generate.mjs gif          # README loop
 *   node film-v2/generate.mjs all --scale 2   # 4K60 master as well
 *
 * Everything downstream of the render is derived from the master, so a fix in
 * a scene means re-running `render` and nothing else.
 * （マスターから全部派生するので、直すのは render だけで済む）
 *
 * Made by Nitin Sharma.
 */

import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { HERE } from "./engine/harness.mjs";
import { buildAudio, SR } from "./engine/audio-synth.mjs";
import { DUR } from "./timeline.mjs";

const OUT = join(HERE, "output");
mkdirSync(OUT, { recursive: true });

const argv = process.argv.slice(2);
const cmd = argv[0] && !argv[0].startsWith("--") ? argv[0] : "all";
const arg = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i === -1 ? fallback : argv[i + 1];
};

const MASTER = join(OUT, "ningx-film.mp4");
const MASTER_4K = join(OUT, "ningx-film-4k.mp4");
const CUT = join(OUT, "ningx-film-30s.mp4");
const GIF = join(OUT, "ningx-film-loop.gif");
const SCORE = join(OUT, "score.wav");

const mb = (p) => (existsSync(p) ? (statSync(p).size / 1048576).toFixed(1) + " MB" : "—");

/** Run ffmpeg and wait. No shell, so filter strings pass through intact. */
const ff = (args) =>
  new Promise((res, rej) => {
    const p = spawn("ffmpeg", ["-hide_banner", "-loglevel", "error", ...args], {
      stdio: ["ignore", "inherit", "inherit"],
    });
    p.on("close", (c) => (c === 0 ? res() : rej(new Error(`ffmpeg exited ${c}`))));
  });

const node = (script, args = []) =>
  new Promise((res, rej) => {
    const p = spawn(process.execPath, [join(HERE, script), ...args], { stdio: "inherit" });
    p.on("close", (c) => (c === 0 ? res() : rej(new Error(`${script} exited ${c}`))));
  });

// ── 1. score（音楽） ──
async function audio() {
  console.log(`\n▸ score — ${DUR}s, ${SR} Hz stereo`);
  const r = buildAudio(SCORE, DUR);
  const expect = Math.round(DUR * SR);
  if (r.frames !== expect) throw new Error(`score is ${r.frames} frames, expected ${expect}`);
  console.log(`  ${SCORE}  ${(r.bytes / 1048576).toFixed(1)} MB  ${r.frames} frames`);
}

// ── 2. render（本編） ──
async function render() {
  const scale = arg("scale", "1");
  const fps = arg("fps", "60");
  console.log(`\n▸ render — ${scale === "2" ? "4K60 master + 1080p60 + 720p60" : "1080p60 + 720p60"}`);
  await node("renderer.mjs", ["--scale", scale, "--fps", fps, "--audio", SCORE]);
}

// ── 3. 30-second cut（30秒版） ──
/**
 * Six windows out of the master, hard-cut. The audio gets a 30 ms fade at each
 * join so the cuts land as edits rather than clicks. Every window starts on a
 * beat where something is already moving, so no segment opens on a dead frame.
 */
const SEGMENTS = [
  // Opens mid-draw and ends on the last clean frame of the lockup: 5.70 is the
  // last frame before the light sweep starts moving. A cut that opened at 0.0
  // opened on a black stage. （0.8 は描画途中、5.7 はスイープ直前）
  [0.8, 5.7], // mark drawing, wordmark, tagline, rule
  [6.3, 11.3], // the ring filling
  [14.4, 19.4], // specimens cycling
  [30.3, 35.6], // gate running, the fail
  [39.8, 44.6], // terminal + page build
  [48.4, 53.4], // signature
];

async function cut() {
  if (!existsSync(MASTER)) throw new Error(`no master at ${MASTER} — run render first`);
  const total = SEGMENTS.reduce((n, [a, b]) => n + (b - a), 0);
  console.log(`\n▸ 30s cut — ${SEGMENTS.length} windows, ${total.toFixed(1)}s`);

  const parts = [];
  const pads = [];
  SEGMENTS.forEach(([a, b], i) => {
    const d = b - a;
    parts.push(
      `[0:v]trim=start=${a}:end=${b},setpts=PTS-STARTPTS[v${i}]`,
      `[0:a]atrim=start=${a}:end=${b},asetpts=PTS-STARTPTS,` +
        `afade=t=in:st=0:d=0.03,afade=t=out:st=${(d - 0.03).toFixed(2)}:d=0.03[a${i}]`,
    );
    pads.push(`[v${i}][a${i}]`);
  });

  const filter =
    parts.join(";") + `;${pads.join("")}concat=n=${SEGMENTS.length}:v=1:a=1[v][a]`;

  await ff([
    "-i", MASTER,
    "-filter_complex", filter,
    "-map", "[v]", "-map", "[a]",
    "-c:v", "libx264", "-preset", "slow", "-crf", "18",
    "-bf", "2", "-pix_fmt", "yuv420p", "-profile:v", "high",
    "-maxrate", "18M", "-bufsize", "36M",
    "-r", "60",
    "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
    "-movflags", "+faststart",
    "-y", CUT,
  ]);
  console.log(`  ${CUT}  ${mb(CUT)}`);
}

// ── 4. README loop（自動再生 GIF） ──
/**
 * The opening six seconds, which is the only stretch that loops cleanly: it
 * starts on black and ends as the tagline settles. GitHub will not autoplay a
 * video, so this is what the README shows.
 */
async function gif() {
  if (!existsSync(MASTER)) throw new Error(`no master at ${MASTER} — run render first`);
  console.log(`\n▸ loop gif — 6.0s from the opening`);

  const palette = join(OUT, "_loop.pal.png");
  await ff([
    "-ss", "0", "-t", "6", "-i", MASTER,
    "-vf", "fps=12,scale=720:-2:flags=lanczos,palettegen=stats_mode=diff",
    "-y", palette,
  ]);
  await ff([
    "-ss", "0", "-t", "6", "-i", MASTER,
    "-i", palette,
    "-lavfi",
    "fps=12,scale=720:-2:flags=lanczos[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle",
    "-loop", "0",
    "-y", GIF,
  ]);
  const size = statSync(GIF).size / 1048576;
  console.log(`  ${GIF}  ${size.toFixed(2)} MB${size > 9 ? "  ⚠ over 9 MB" : ""}`);
}

// ── 5. verify（検証） ──
async function verify() {
  console.log("\n▸ verify");
  const r = spawnSync(process.execPath, [join(HERE, "verify.mjs")], { stdio: "inherit" });
  if (r.status !== 0) throw new Error("verification failed");
}

// ── run（実行） ──
const t0 = Date.now();
try {
  if (cmd === "audio" || cmd === "all") await audio();
  if (cmd === "render" || cmd === "all") await render();
  if (cmd === "cut" || cmd === "all") await cut();
  if (cmd === "gif" || cmd === "all") await gif();
  if (cmd === "verify" || cmd === "all") await verify();

  if (cmd === "all") {
    console.log(`\n▸ deliverables`);
    for (const [label, p] of [
      ["4K60 master", MASTER_4K],
      ["1080p60 master", MASTER],
      ["720p60", join(OUT, "ningx-film-720.mp4")],
      ["30s cut", CUT],
      ["loop gif", GIF],
      ["poster", join(OUT, "ningx-film-poster.png")],
      ["score", SCORE],
    ]) {
      if (existsSync(p)) console.log(`  ${label.padEnd(16)} ${mb(p).padStart(10)}  ${p}`);
    }
  }
  console.log(`\ndone in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
} catch (err) {
  console.error("\n" + (err && err.message ? err.message : err));
  process.exit(1);
}
