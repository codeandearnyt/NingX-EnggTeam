# film-v2 — NINGX / Engineering Beyond Defaults

The 55-second brand film for **NingX-EnggTeam**. Seven scenes, one lighting rig,
one score. No npm packages, no bundler, no build step.

```
node generate.mjs all            # score → 1080p60 master → 720p60 → 30s cut → gif → verify
node generate.mjs audio          # score.wav only
node generate.mjs render         # master + 720p only
node generate.mjs all --scale 2  # 4K60 master as well
```

Open `film.html` through the harness to scrub it by hand. The page has no
animation of its own — it renders only when `seek(t)` is called, which is what
makes the output reproducible. `node stills.mjs --at 21.9` is the quickest way
to look at a single moment.

## How it is put together

| File | Job |
| --- | --- |
| `timeline.mjs` | Cut points, camera pose per scene, transition assignment, and the `CUES` table that drives the score. One table, picture and sound. |
| `player.mjs` | `mount()` + `seek(t)`. Scene opacity, camera, dust, grain, transition overlay, per-scene pre-roll. |
| `scenes/0*.mjs` | One module per scene. Each exports `build(root)` and `draw(t, local, root)`. |
| `engine/` | `easing`, `camera`, `particles`, `lighting`, `transitions`, `typography`, `audio-synth`, `harness`. |
| `styles/` | `tokens.css` is the canonical palette. `scenes.css` is layout only. |
| `renderer.mjs` | Chrome via CDP over a native WebSocket, JPEG frames piped into ffmpeg. One capture, several encodes. |
| `stills.mjs` | QA stills and contact sheets. `--at 5.9,6.1` |
| `verify.mjs` | Duration, resolution, fps, black runs, duplicate frames, audio presence. |

## Determinism

Every visual is a pure function of `t`. There are **zero `@keyframes` and zero
`transition:` declarations** in the stylesheets — if the renderer stops calling
`draw()`, the film freezes. Randomness is a seeded `rng` / `noise1`, never
`Math.random`. No frame reads state left by the previous frame.

That is what allows a still at `t = 21.9` to be identical to frame 1314 of the
master, and why QA can be done on stills instead of a full re-render.

## Pre-roll

A scene's clock starts `lead` seconds before its cut (`SCENES[].lead`), so a
handoff lands on a composed frame instead of an empty stage. `audioCues()`
shifts the cue sheet by the same amount, so a hit still lands on the frame that
caused it. Scene 01 has no lead — the film opens on the mark drawing itself.

## The transitions

Seven boundaries, seven different handoffs — never the same move twice.

| Boundary | Move |
| --- | --- |
| 01 → 02 | `light-sweep` — a lit band crosses the frame |
| 02 → 03 | `curtain-up` — a panel rises, swaps the scene under full cover, clears |
| 03 → 04 | `match-cut` — hard cut on a composed frame |
| 04 → 05 | `iris` — aperture closes on the rule stack, opens on the gate |
| 05 → 06 | `whip-down` — the stage drops out and back |
| 06 → 07 | `fade-down` — through black |
| 07 → end | fade to black |

## What is on screen is real

- 12 agent roles, from `.claude/agents/`
- 24 named UI types, from `skills/`
- 7 craft skills and 8 always-loaded rule files
- **30** quality checks — the README says "twenty-four", but its own breakdown
  and `skills/anti-slop-review/SKILL.md` list 30 (S4, C4, T5, Sp3, Sh3, Co4, M3,
  Cr4). The film shows 30 because 30 is what runs.
- `/build-page` — the actual command, four stages
- Scene 05 fails check C3 on purpose and re-checks it to PASS. A gate that has
  never failed anything is decoration.

## Palette

Locked. Nothing else is allowed in.

| Token | Value |
| --- | --- |
| midnight | `#06111C` |
| deep | `#0D2740` |
| aqua | `#22D3EE` |
| blue | `#5AA7E9` |
| light | `#A9D8F8` |
| white | `#EAF3FB` |

---

Made by Nitin Sharma.
