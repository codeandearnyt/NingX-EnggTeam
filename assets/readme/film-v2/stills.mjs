/**
 * stills.mjs — QA stills and contact sheets.
 * 確認用の静止画とコンタクトシート。
 *
 *   node film-v2/stills.mjs                       # every 2s → output/qa/
 *   node film-v2/stills.mjs --at 12.4,31.2,51.9
 *   node film-v2/stills.mjs --scale 2             # 4K stills for print
 *
 * Contact sheets land at output/qa/sheet-1.png … 4 across × 3 down.
 */

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { HERE, openFilm } from "./engine/harness.mjs";

const argv = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i === -1 ? fallback : argv[i + 1];
};

const OUT = join(HERE, "output", "qa");
const SCALE = Number(arg("scale", 1));
const PORT = Number(arg("port", 9371));
const CHROME = arg("chrome", undefined);

mkdirSync(OUT, { recursive: true });

const film = await openFilm({ port: PORT, scale: SCALE, chrome: CHROME });
const dur = film.duration;

const at = arg("at", null)
  ? arg("at")
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n))
  : Array.from({ length: Math.ceil(dur / 2) }, (_, i) => Math.min(dur - 0.05, i * 2));

console.log(`capturing ${at.length} stills at ${SCALE}× — ${dur}s film`);

const files = [];
for (let i = 0; i < at.length; i++) {
  const t = Math.max(0, Math.min(dur - 0.02, at[i]));
  await film.seek(t);
  const p = join(OUT, `s_${String(i).padStart(2, "0")}.png`);
  writeFileSync(p, await film.png());
  files.push({ p, t });
  process.stdout.write(`  ${String(i + 1).padStart(2)}/${at.length}  t=${t.toFixed(2)}s\n`);
}

if (film.errors.length) {
  console.log("\npage errors:");
  for (const e of [...new Set(film.errors)].slice(0, 10)) console.log("  " + e);
}

film.close();

// ── contact sheets（コンタクトシート） ──
const run = (args) =>
  new Promise((res, rej) => {
    const p = spawn("ffmpeg", args, { stdio: ["ignore", "ignore", "inherit"] });
    p.on("close", (c) => (c === 0 ? res() : rej(new Error(`ffmpeg exited ${c}`))));
  });

const PER = 12;
const sheets = Math.ceil(files.length / PER);

for (let s = 0; s < sheets; s++) {
  const chunk = files.slice(s * PER, s * PER + PER);
  // tile needs a sequential pattern, so the chunk is copied into a temp dir.
  const tmp = join(OUT, `_tile${s}`);
  mkdirSync(tmp, { recursive: true });
  chunk.forEach((f, i) => {
    writeFileSync(join(tmp, `f_${String(i).padStart(2, "0")}.png`), readFileSync(f.p));
  });

  const cols = 4;
  const rows = Math.ceil(chunk.length / cols);
  await run([
    "-hide_banner", "-loglevel", "error",
    "-framerate", "1",
    "-i", join(tmp, "f_%02d.png"),
    "-vf", `scale=440:-2:flags=lanczos,tile=${cols}x${rows}:padding=6:margin=6:color=0x06111c`,
    "-frames:v", "1",
    "-y", join(OUT, `sheet-${s + 1}.png`),
  ]);

  rmSync(tmp, { recursive: true, force: true });
  console.log(`  sheet-${s + 1}.png  ${chunk.length} frames`);
}

console.log(`stills in ${OUT}`);
process.exit(0);
