/**
 * data.mjs — every word of substance in the film.
 * 映像に出る事実はすべてここ。数字を捏造しない。
 *
 * Everything below is read from the actual repository. If a name is in this
 * file it exists on disk. Nothing here is invented for the film.
 * （この中の名前はすべて実在する。創作は入れない）
 */

export const ROLES = [
  { key: "web-architect", scope: "structure", ring: 0 },
  { key: "ui-ux-director", scope: "direction", ring: 0 },
  { key: "design-system-engineer", scope: "tokens", ring: 0 },
  { key: "frontend-lead", scope: "build", ring: 1 },
  { key: "backend-lead", scope: "services", ring: 1 },
  { key: "motion-engineer", scope: "timing", ring: 1 },
  { key: "webgl-engineer", scope: "shaders", ring: 1 },
  { key: "performance-engineer", scope: "budget", ring: 2 },
  { key: "accessibility-lead", scope: "audit", ring: 2 },
  { key: "seo-engineer", scope: "crawl", ring: 2 },
  { key: "qa-lead", scope: "verify", ring: 2 },
  { key: "code-reviewer", scope: "diff", ring: 2 },
];

/** The 24 named UI types, in catalogue order. */
export const UI_TYPES = [
  "01-terminal-cli",
  "02-wireframe",
  "03-brutalist-html",
  "04-pure-flat",
  "05-swiss-grid",
  "06-editorial-typographic",
  "07-line-art-handdrawn",
  "08-neobrutalism",
  "09-card-masonry",
  "10-bento-grid",
  "11-material-elevated",
  "12-layered-dark",
  "13-aurora-mesh-gradient",
  "14-glassmorphism",
  "15-neumorphism",
  "16-retro-y2k",
  "17-claymorphism",
  "18-skeuomorphism",
  "19-isometric",
  "20-parallax",
  "21-scrollytelling-kinetic",
  "22-embedded-3d",
  "23-webgl-shader",
  "24-spatial-webxr",
];

/** Seven craft skills. */
export const SKILLS = [
  { key: "frontend-architecture", note: "boundaries, data flow" },
  { key: "backend-architecture", note: "services, contracts" },
  { key: "design-system-tokens", note: "one scale, one source" },
  { key: "responsive-layout", note: "320 → 2560" },
  { key: "accessibility-wcag", note: "2.2 AA, keyboard" },
  { key: "web-performance", note: "LCP, INP, CLS" },
  { key: "anti-slop-review", note: "30 checks, one verdict" },
];

/** Eight files in rules/, always loaded. */
export const RULES = [
  "rules/accessibility.md",
  "rules/anti-slop.md",
  "rules/backend-craft.md",
  "rules/design-quality.md",
  "rules/frontend-craft.md",
  "rules/performance.md",
  "rules/security.md",
  "rules/README.md",
];

/**
 * The gate, as it actually exists in skills/anti-slop-review/SKILL.md.
 * 8 categories, 30 checks. The repo's README says "twenty-four"; its own
 * category breakdown sums to thirty, and the skill file contains thirty.
 * The film shows thirty, because that is what runs. （実数は30）
 */
export const GATE = [
  { id: "S", label: "Structure", checks: ["S1", "S2", "S3", "S4"] },
  { id: "C", label: "Colour", checks: ["C1", "C2", "C3", "C4"] },
  { id: "T", label: "Type", checks: ["T1", "T2", "T3", "T4", "T5"] },
  { id: "Sp", label: "Space", checks: ["Sp1", "Sp2", "Sp3"] },
  { id: "Sh", label: "Shape", checks: ["Sh1", "Sh2", "Sh3"] },
  { id: "Co", label: "Content", checks: ["Co1", "Co2", "Co3", "Co4"] },
  { id: "M", label: "Motion", checks: ["M1", "M2", "M3"] },
  { id: "Cr", label: "Craft", checks: ["Cr1", "Cr2", "Cr3", "Cr4"] },
];

export const GATE_COUNT = GATE.reduce((n, g) => n + g.checks.length, 0); // 30

/** The build pipeline, in order. */
export const PIPELINE = [
  { key: "Direction", cmd: "/build-page", note: "brief, ui-type, tokens" },
  { key: "Build", cmd: "write", note: "components, states, copy" },
  { key: "Audit", cmd: "/audit-page", note: "30 checks, verdict" },
  { key: "Metrics", cmd: "/ship-check", note: "LCP · INP · CLS" },
];

/** Terminal transcript for scene 06. Every line is a real command. */
export const TERMINAL = [
  { kind: "prompt", text: "/build-page marketing/landing" },
  { kind: "out", text: "ui-type  05-swiss-grid + 13-aurora-mesh", delay: 0 },
  { kind: "out", text: "tokens   colour · type · space resolved", delay: 0.28 },
  { kind: "out", text: "agents   12 loaded · 4 active", delay: 0.56 },
  { kind: "out", text: "gate     30 checks armed", delay: 0.84 },
  { kind: "ok", text: "shipped  SHIP · 0 fail · 24.1 kB css", delay: 1.16 },
];

export const BRAND = {
  name: "NingX-EnggTeam",
  author: "Nitin Sharma",
  repo: "codeandearnyt/NingX-EnggTeam",
  tagline: "ENGINEERING BEYOND DEFAULTS",
  endLine1: "BUILD WITH INTENTION.",
  endLine2: "SHIP WITH CONFIDENCE.",
};
