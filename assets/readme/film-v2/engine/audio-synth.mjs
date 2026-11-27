/**
 * audio-synth.mjs — the score, synthesised from nothing.
 * 音はすべてコードで生成する。サンプルもライブラリも使わない。
 *
 * Two layers: a sustained pad that carries the room, and a transient layer
 * driven by CUES in timeline.mjs. Because picture and sound read the same cue
 * table, they cannot drift.
 * （映像と音は同じキュー表から作るのでズレない）
 *
 * Output: 48 kHz, 16-bit, stereo. Peak −1.0 dBFS, soft-limited.
 */

import { writeFileSync } from "node:fs";
import { audioCues, DUR } from "../timeline.mjs";

export const SR = 48000;

const TAU = Math.PI * 2;

/** Deterministic white noise. Same seed, same score. */
function prng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = s;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return (((x ^ (x >>> 14)) >>> 0) / 4294967296) * 2 - 1;
  };
}

/** One-pole coefficients. */
const lpA = (f) => 1 - Math.exp((-TAU * f) / SR);

/**
 * Bus: two Float32Arrays and additive writers.
 * Everything is added, then the master stage normalises and limits.
 */
class Bus {
  constructor(seconds) {
    this.n = Math.ceil(seconds * SR);
    this.L = new Float32Array(this.n);
    this.R = new Float32Array(this.n);
  }

  /** Stereo sine with an exponential decay envelope. */
  sine(t0, dur, f, gain, opt = {}) {
    const { attack = 0.006, decay = 4.2, pan = 0, detune = 0 } = opt;
    const i0 = Math.max(0, Math.floor(t0 * SR));
    const i1 = Math.min(this.n, Math.floor((t0 + dur) * SR));
    const gl = gain * Math.cos(((pan + 1) * Math.PI) / 4);
    const gr = gain * Math.sin(((pan + 1) * Math.PI) / 4);
    const wl = (TAU * f) / SR;
    const wr = (TAU * (f + detune)) / SR;
    for (let i = i0; i < i1; i++) {
      const t = (i - i0) / SR;
      const env =
        t < attack
          ? t / attack
          : Math.exp(-(t - attack) * decay);
      const s = Math.sin(wl * (i - i0)) * env;
      this.L[i] += s * gl;
      this.R[i] += Math.sin(wr * (i - i0)) * env * gr;
    }
  }

  /** Filtered noise burst. `shape` is 'bp' | 'lp' | 'hp'. */
  noise(t0, dur, gain, opt = {}) {
    const {
      shape = "bp",
      f0 = 1200,
      f1 = null,
      q = 0.6,
      attack = 0.004,
      decay = 5.5,
      pan = 0,
      seed = 12345,
    } = opt;
    const i0 = Math.max(0, Math.floor(t0 * SR));
    const i1 = Math.min(this.n, Math.floor((t0 + dur) * SR));
    const n = i1 - i0;
    if (n <= 0) return;
    const r = prng(seed);
    const gl = gain * Math.cos(((pan + 1) * Math.PI) / 4);
    const gr = gain * Math.sin(((pan + 1) * Math.PI) / 4);

    let yl = 0;
    let yr = 0;
    let hl = 0;
    let hr = 0;

    for (let i = 0; i < n; i++) {
      const p = i / n;
      const f = f1 === null ? f0 : f0 + (f1 - f0) * p;
      const a = lpA(Math.max(40, f));
      const env = i / SR < attack ? i / SR / attack : Math.exp(-((i / SR) - attack) * decay);

      const xl = r();
      const xr = r();

      // One-pole low-pass, then derive the band/high variants from it.
      yl += a * (xl - yl);
      yr += a * (xr - yr);

      let sl;
      let sr;
      if (shape === "lp") {
        sl = yl;
        sr = yr;
      } else if (shape === "hp") {
        sl = xl - yl * (1 - q);
        sr = xr - yr * (1 - q);
      } else {
        // Band: difference of two one-poles, roughly a resonant band.
        hl += a * 0.42 * (xl - hl);
        hr += a * 0.42 * (xr - hr);
        sl = yl - hl;
        sr = yr - hr;
      }

      this.L[i0 + i] += sl * env * gl;
      this.R[i0 + i] += sr * env * gr;
    }
  }

  /** Low sine thump — the body under a hit. */
  thump(t0, gain, f = 54, dur = 0.9) {
    const i0 = Math.max(0, Math.floor(t0 * SR));
    const i1 = Math.min(this.n, Math.floor((t0 + dur) * SR));
    for (let i = i0; i < i1; i++) {
      const t = (i - i0) / SR;
      // Pitch drops a fifth over the first 90ms — that is the "knock".
      const ff = f * (1 + 0.55 * Math.exp(-t * 22));
      const env = Math.exp(-t * 6.5) * (t < 0.004 ? t / 0.004 : 1);
      const s = Math.sin(TAU * ff * t) * env * gain;
      this.L[i] += s;
      this.R[i] += s;
    }
  }
}

/** Pad: five partials, slow amplitude LFOs, one shared envelope. */
function pad(bus) {
  const CHORD = [
    { f: 36.71, g: 0.055, lfo: 0.031 }, // D1
    { f: 73.42, g: 0.05, lfo: 0.043 }, // D2
    { f: 110.0, g: 0.034, lfo: 0.037 }, // A2
    { f: 174.61, g: 0.022, lfo: 0.029 }, // F3
    { f: 261.63, g: 0.012, lfo: 0.023 }, // C4
    { f: 329.63, g: 0.007, lfo: 0.019 }, // E4
  ];

  const n = bus.n;
  for (const p of CHORD) {
    const w = (TAU * p.f) / SR;
    const wd = (TAU * (p.f + 0.11)) / SR;
    const lfo = TAU * p.lfo;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      // Global envelope: in over 2.2s, swell through the middle, out at the end.
      const rise = t < 2.2 ? t / 2.2 : 1;
      const fall = t > 51.5 ? Math.max(0, 1 - (t - 51.5) / 3.4) : 1;
      const env = rise * fall;
      const am = 0.68 + 0.32 * Math.sin(lfo * t + p.f);
      const s = Math.sin(w * i) * am * env * p.g;
      bus.L[i] += s * (1 + 0.06 * Math.sin(lfo * 0.7 * t));
      bus.R[i] += Math.sin(wd * i) * am * env * p.g;
    }
  }
}

/** Short mechanical click. Used for typing and check ticks. */
function click(bus, t0, gain, f = 2400, pan = 0) {
  bus.noise(t0, 0.014, gain, {
    shape: "hp",
    f0: f,
    q: 0.9,
    attack: 0.0006,
    decay: 260,
    pan,
    seed: Math.floor(t0 * 1000) + 7,
  });
  bus.sine(t0, 0.03, f * 0.28, gain * 0.35, { attack: 0.001, decay: 90, pan });
}

/** The score. */
export function synth(seconds = DUR) {
  const bus = new Bus(seconds);
  pad(bus);

  for (const c of audioCues()) {
    const g = c.gain ?? 1;
    switch (c.kind) {
      case "sub-swell":
        // A slow rise with no transient: the room taking a breath.
        bus.noise(c.t, 1.9, 0.05 * g, {
          shape: "lp",
          f0: 120,
          f1: 420,
          attack: 0.9,
          decay: 1.6,
          pan: 0,
          seed: 991,
        });
        bus.sine(c.t + 0.35, 1.5, 36.71, 0.075 * g, { attack: 0.6, decay: 1.1 });
        break;

      case "hit":
        bus.thump(c.t, 0.34 * g);
        bus.noise(c.t, 0.34, 0.1 * g, {
          shape: "bp",
          f0: 900,
          f1: 260,
          attack: 0.002,
          decay: 11,
          pan: -0.15,
          seed: 2000 + Math.floor(c.t * 100),
        });
        bus.sine(c.t, 0.5, 146.83, 0.05 * g, { attack: 0.004, decay: 7 });
        break;

      case "tick":
        click(bus, c.t, 0.055, 2900, ((c.t * 37) % 1) * 1.2 - 0.6);
        break;

      case "key":
        click(bus, c.t, 0.05, 2100 + (c.pitch ?? 0) * 180, 0.12);
        bus.noise(c.t + 0.02, 0.02, 0.03, {
          shape: "bp",
          f0: 1400,
          attack: 0.001,
          decay: 200,
          pan: -0.1,
          seed: 4100 + (c.pitch ?? 0),
        });
        break;

      case "whoosh":
        bus.noise(c.t, 0.85, 0.075, {
          shape: "bp",
          f0: 320,
          f1: 2600,
          attack: 0.22,
          decay: 3.4,
          pan: -0.35,
          seed: 5200 + Math.floor(c.t * 10),
        });
        bus.noise(c.t + 0.06, 0.8, 0.05, {
          shape: "bp",
          f0: 2400,
          f1: 380,
          attack: 0.26,
          decay: 3.0,
          pan: 0.35,
          seed: 5300 + Math.floor(c.t * 10),
        });
        break;

      case "sweep":
        bus.noise(c.t - 0.18, 0.95, 0.085, {
          shape: "bp",
          f0: 180,
          f1: 5200,
          attack: 0.4,
          decay: 4.2,
          pan: 0.1,
          seed: 6100 + Math.floor(c.t * 10),
        });
        bus.sine(c.t + 0.1, 0.7, 73.42, 0.05, { attack: 0.28, decay: 3.2 });
        break;

      case "fail":
        // A dull, wrong interval. Deliberately not musical.
        bus.sine(c.t, 0.42, 116.54, 0.09, { attack: 0.003, decay: 9, pan: -0.1 });
        bus.sine(c.t, 0.42, 123.47, 0.07, { attack: 0.003, decay: 9, pan: 0.1 });
        bus.noise(c.t, 0.16, 0.05, { shape: "bp", f0: 600, attack: 0.002, decay: 22, seed: 7001 });
        break;

      case "logo":
        // The only consonant bloom in the film.
        bus.thump(c.t, 0.26, 46, 1.4);
        for (const [f, g, p] of [
          [73.42, 0.09, 0],
          [110.0, 0.07, -0.2],
          [146.83, 0.055, 0.2],
          [220.0, 0.035, -0.15],
          [293.66, 0.022, 0.15],
          [440.0, 0.012, 0],
        ]) {
          bus.sine(c.t, 3.4, f, g, { attack: 0.035, decay: 1.15, pan: p, detune: 0.17 });
        }
        bus.noise(c.t, 1.2, 0.045, {
          shape: "bp",
          f0: 3200,
          f1: 900,
          attack: 0.02,
          decay: 3.0,
          seed: 8001,
        });
        break;

      case "tail":
        bus.noise(c.t, 1.6, 0.03, {
          shape: "lp",
          f0: 900,
          f1: 180,
          attack: 0.4,
          decay: 2.2,
          seed: 9001,
        });
        break;

      default:
        break;
    }
  }

  return bus;
}

/**
 * Master stage: a short stereo delay for depth, a gentle high-shelf tilt,
 * then peak-normalise to −1 dBFS and soft-limit. （マスター処理）
 */
export function master(bus, peakDb = -1.0) {
  const { L, R, n } = bus;

  // 90 ms cross-fed delay — small room, not a canyon.
  const d = Math.floor(0.09 * SR);
  const fb = 0.22;
  for (let i = d; i < n; i++) {
    L[i] += R[i - d] * fb * 0.5;
    R[i] += L[i - d] * fb * 0.5;
  }

  // Find peak.
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.abs(L[i]);
    const b = Math.abs(R[i]);
    if (a > peak) peak = a;
    if (b > peak) peak = b;
  }
  if (peak <= 0) return bus;

  const target = Math.pow(10, peakDb / 20);
  const g = target / peak;

  // tanh knee at 0.92 keeps transients from squaring off.
  const knee = 0.92;
  const shape = (x) => {
    const v = x * g;
    const a = Math.abs(v);
    if (a <= knee) return v;
    const over = (a - knee) / (1 - knee);
    return Math.sign(v) * (knee + (1 - knee) * Math.tanh(over));
  };
  for (let i = 0; i < n; i++) {
    L[i] = shape(L[i]);
    R[i] = shape(R[i]);
  }
  return bus;
}

/** 16-bit PCM WAV, stereo. */
export function writeWav(path, bus) {
  const n = bus.n;
  const bytes = 44 + n * 4;
  const buf = Buffer.allocUnsafe(bytes);

  buf.write("RIFF", 0, "ascii");
  buf.writeUInt32LE(bytes - 8, 4);
  buf.write("WAVE", 8, "ascii");
  buf.write("fmt ", 12, "ascii");
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(2, 22); // stereo
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36, "ascii");
  buf.writeUInt32LE(n * 4, 40);

  let o = 44;
  for (let i = 0; i < n; i++) {
    const l = Math.max(-1, Math.min(1, bus.L[i]));
    const r = Math.max(-1, Math.min(1, bus.R[i]));
    buf.writeInt16LE((l * 32767) | 0, o);
    buf.writeInt16LE((r * 32767) | 0, o + 2);
    o += 4;
  }

  writeFileSync(path, buf);
  return { path, frames: n, bytes };
}

export function buildAudio(outPath, seconds = DUR) {
  const bus = synth(seconds);
  master(bus);
  return writeWav(outPath, bus);
}
