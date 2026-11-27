/**
 * timeline.mjs — the edit. Every cut point in the film lives here.
 * 編集点はこのファイルだけ。秒数はここ以外に書かない。
 *
 * Seven scenes, 55.0s. Cut lengths are deliberately uneven: the opening and
 * the end card get room to breathe, the middle scenes run on a 8s/9s grid so
 * the film accelerates through the substance and settles at the signature.
 *
 * （尺は意図的に不均等。頭と最後はゆっくり、中盤で加速する）
 */

export const DUR = 55.0;

export const SCENES = [
  {
    id: "01-awakening",
    n: 1,
    start: 0.0,
    end: 6.0,
    // Camera: the only shot that opens from pure black. Slow push-in.
    camera: "push-in",
    title: "THE AWAKENING",
    caption: "ENGINEERING BEYOND DEFAULTS",
    transitionIn: "black",
    transitionOut: "light-sweep",
  },
  {
    id: "02-team",
    n: 2,
    lead: 0.7,
    start: 6.0,
    end: 14.0,
    camera: "pull-back",
    title: "THE ENGINEERING TEAM",
    caption: "12 SPECIALIZED ENGINEERING ROLES",
    transitionIn: "light-sweep",
    transitionOut: "curtain-up",
  },
  {
    id: "03-design-intelligence",
    n: 3,
    lead: 1.0,
    start: 14.0,
    end: 22.0,
    camera: "lateral-drift",
    title: "DESIGN INTELLIGENCE",
    caption: "24 NAMED UI TYPES",
    transitionIn: "curtain-up",
    transitionOut: "match-cut",
  },
  {
    id: "04-engineering-craft",
    n: 4,
    lead: 0.7,
    start: 22.0,
    end: 30.0,
    camera: "slow-push",
    title: "ENGINEERING CRAFT",
    caption: "CRAFT. STRUCTURE. CONSISTENCY.",
    transitionIn: "match-cut",
    transitionOut: "iris",
  },
  {
    id: "05-quality-gate",
    n: 5,
    lead: 0.7,
    start: 30.0,
    end: 39.0,
    camera: "locked",
    title: "THE QUALITY GATE",
    caption: "QUALITY IS ENFORCED. NOT ASSUMED.",
    transitionIn: "iris",
    transitionOut: "whip-down",
  },
  {
    id: "06-build-workflow",
    n: 6,
    lead: 0.7,
    start: 39.0,
    end: 47.0,
    camera: "push-in",
    title: "THE BUILD WORKFLOW",
    caption: "DIRECTION · BUILD · AUDIT · METRICS",
    transitionIn: "whip-down",
    transitionOut: "fade-down",
  },
  {
    id: "07-brand-signature",
    n: 7,
    lead: 0.4,
    start: 47.0,
    end: 55.0,
    camera: "hold",
    title: "THE BRAND SIGNATURE",
    caption: "BUILD WITH INTENTION. SHIP WITH CONFIDENCE.",
    transitionIn: "fade-down",
    transitionOut: "black",
  },
];

/** Scene lookup by time. Used by the renderer and the preview player. */
export function sceneAt(t) {
  for (const s of SCENES) if (t >= s.start && t < s.end) return s;
  return SCENES[SCENES.length - 1];
}

/**
 * Pre-roll. A scene's clock starts `lead` seconds before its cut so the
 * handoff lands on a composed frame instead of an empty stage. The cue sheet
 * is shifted by the same amount, which is why this lives here and not in the
 * player — picture and sound read one number. （音と映像で同じプリロール）
 */
export function audioCues() {
  return CUES.map((c) => {
    const s = sceneAt(c.t);
    if (!s || !s.lead) return c;
    // A cue sitting exactly on a cut is the cut. It does not move.
    if (Math.abs(c.t - s.start) < 1e-6) return c;
    return { ...c, t: Math.max(0, c.t - s.lead) };
  });
}

/**
 * Cue sheet. The audio synth reads this, so picture and sound cannot drift
 * apart — one table drives both. （音と映像は同じ表から作る）
 *
 * `hit` = a transient lands here. `sweep` = a filtered noise transition.
 */
export const CUES = [
  { t: 0.0, kind: "silence" },
  { t: 0.9, kind: "sub-swell" },
  { t: 2.2, kind: "hit", gain: 0.5 },
  { t: 3.1, kind: "hit", gain: 0.35 },
  { t: 4.35, kind: "hit", gain: 0.7 },
  { t: 5.55, kind: "sweep" },

  { t: 6.0, kind: "hit", gain: 0.8 },
  { t: 7.1, kind: "tick" },
  { t: 7.55, kind: "tick" },
  { t: 8.0, kind: "tick" },
  { t: 8.45, kind: "tick" },
  { t: 8.9, kind: "tick" },
  { t: 9.35, kind: "tick" },
  { t: 9.8, kind: "tick" },
  { t: 10.25, kind: "tick" },
  { t: 10.7, kind: "tick" },
  { t: 11.15, kind: "tick" },
  { t: 11.6, kind: "tick" },
  { t: 12.05, kind: "tick" },
  { t: 13.4, kind: "sweep" },

  { t: 14.0, kind: "hit", gain: 0.75 },
  { t: 15.6, kind: "whoosh" },
  { t: 17.2, kind: "whoosh" },
  { t: 18.8, kind: "whoosh" },
  { t: 20.4, kind: "whoosh" },
  { t: 21.5, kind: "sweep" },

  { t: 22.0, kind: "hit", gain: 0.85 },
  { t: 23.2, kind: "tick" },
  { t: 23.7, kind: "tick" },
  { t: 24.2, kind: "tick" },
  { t: 24.7, kind: "tick" },
  { t: 25.2, kind: "tick" },
  { t: 25.7, kind: "tick" },
  { t: 26.2, kind: "tick" },
  { t: 27.4, kind: "hit", gain: 0.45 },
  { t: 29.2, kind: "sweep" },

  { t: 30.0, kind: "hit", gain: 0.95 },
  { t: 31.0, kind: "tick" },
  { t: 31.35, kind: "tick" },
  { t: 31.7, kind: "tick" },
  { t: 32.05, kind: "tick" },
  { t: 32.4, kind: "tick" },
  { t: 32.75, kind: "tick" },
  { t: 33.1, kind: "tick" },
  { t: 33.45, kind: "tick" },
  { t: 33.8, kind: "tick" },
  { t: 34.15, kind: "tick" },
  { t: 34.5, kind: "tick" },
  { t: 34.85, kind: "tick" },
  { t: 35.2, kind: "tick" },
  { t: 35.55, kind: "tick" },
  { t: 35.9, kind: "tick" },
  { t: 36.25, kind: "tick" },
  { t: 36.6, kind: "fail" },
  { t: 37.4, kind: "hit", gain: 0.5 },
  { t: 38.4, kind: "sweep" },

  { t: 39.0, kind: "hit", gain: 0.7 },
  { t: 40.4, kind: "key", pitch: 0 },
  { t: 40.9, kind: "key", pitch: 1 },
  { t: 41.4, kind: "key", pitch: 2 },
  { t: 41.9, kind: "key", pitch: 3 },
  { t: 42.4, kind: "key", pitch: 4 },
  { t: 43.6, kind: "hit", gain: 0.6 },
  { t: 45.4, kind: "hit", gain: 0.5 },
  { t: 46.3, kind: "sweep" },

  { t: 47.0, kind: "sub-swell" },
  { t: 48.6, kind: "hit", gain: 0.6 },
  { t: 50.2, kind: "hit", gain: 0.5 },
  { t: 51.8, kind: "logo" },
  { t: 53.6, kind: "tail" },
];
