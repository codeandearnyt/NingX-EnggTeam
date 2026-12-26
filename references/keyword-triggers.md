# Keyword Triggers

**NingX-EnggTeam** · Made by Nitin Sharma

The prompt picks the skill. A keyword in the user's message loads the matching `SKILL.md` before the first line of code — in any harness, with or without hooks.

## Why this exists

Skill files are only useful if they get loaded. Relying on a model to remember 32 skills and notice the right one fails quietly. So every skill carries its trigger keywords in two places the agent cannot miss:

1. **The `description` frontmatter** of every `skills/*/SKILL.md` — ends with `MANDATORY KEYWORD TRIGGER - ... - <keywords>`. Harnesses with automatic skill discovery (Claude Code, agent-skills loaders) match the prompt against this list.
2. **`rules/keyword-triggers.md`** — an always-loaded rule file mapping keywords to skill paths. Harnesses without skill discovery (Codex, OpenCode, Cursor, Copilot, Windsurf) still get the full map because they load `AGENTS.md` and `rules/`.

## The three automatic layers

| Layer | File | What it does |
|---|---|---|
| Always-loaded rule | `rules/keyword-triggers.md` | Keyword → skill path tables in every session |
| Session start | `hooks/session-brief.py` | Prints the keyword map before the first turn (Claude Code) |
| Per prompt | `hooks/keyword-trigger.py` | Reads the user prompt, matches keywords, injects the exact `SKILL.md` paths to load (Claude Code `UserPromptSubmit`) |

The machine source is [`keyword-triggers.json`](keyword-triggers.json) — `hooks/keyword-trigger.py`, `hooks/session-brief.py`, and this documentation all read it.

## Worked example

Prompt:

> make a website for me in glassmorphism UI

Keywords found: `website`, `ui` → web baseline; `glassmorphism`, `glassmorphism ui` → `ui-14-glassmorphism`.

Result the hook injects:

```
NINGX KEYWORD TRIGGER — the prompt names these skills. Load each SKILL.md before writing code.
  - ui-14-glassmorphism (ui-type) -> skills/ui-14-glassmorphism/SKILL.md  [matched: glassmorphism, glassmorphism ui, glass ui]
  - Web build baseline -> load skills/responsive-layout/SKILL.md, skills/accessibility-wcag/SKILL.md, skills/web-performance/SKILL.md, skills/anti-slop-review/SKILL.md  [matched: website, ui]
  - Write the ui-type comment at the top of the page. Two types maximum.
```

So the build loads `ui-14-glassmorphism` for the glass surface and the baseline craft skills for responsive, accessibility, performance, and the anti-slop gate.

More examples:

| Prompt | Skills loaded |
|---|---|
| `build in 60fps` / `make this scroll smooth at 60 fps` | `sixty-fps-web-motion` |
| `bento grid landing page` | `ui-10-bento-grid` + baseline |
| `neumorphism calculator UI` | `ui-15-neumorphism` + baseline |
| `glassmorphism dashboard with 60fps animations` | `ui-14-glassmorphism` + `sixty-fps-web-motion` + baseline |
| `fix the accessibility and LCP on my page` | `accessibility-wcag`, `web-performance` + baseline |
| `design tokens for dark mode` | `design-system-tokens`, `ui-12-layered-dark` |
| `build a REST API with pagination` | `backend-architecture` |

## Matching rules

- **Case-insensitive**, any language around the keywords.
- **Word boundaries** for short tokens. `ui` matches "the ui" but never "build"; `api` never matches "capital".
- **Separator tolerant** — `60 fps`, `60-fps`, `60fps` are one keyword; `glass-ui` matches `glass ui`.
- **Multiple matches load every matched skill.** The two-UI-type-per-page budget still applies; three style keywords mean pick the two the brief needs and say why.
- **Web words load the baseline** — `website`, `web app`, `landing page`, `ui`, `frontend`, `dashboard`, `portfolio`, `pricing page` load `responsive-layout`, `accessibility-wcag`, `web-performance`, `anti-slop-review`.
- **No match, no guess** — a web build with no style keyword still names a UI type (`/pick-ui-type`).

## How each harness gets it

| Harness | Mechanism |
|---|---|
| **Claude Code** | Plugin: `UserPromptSubmit` hook injects the matched paths every prompt; `SessionStart` prints the map; skills auto-discover from the keyworded descriptions |
| **Codex / OpenCode / Antigravity / Qoder** | `AGENTS.md` + `rules/keyword-triggers.md` are read at the project root — the keyword tables tell the agent which `SKILL.md` to open |
| **Cursor** | Convert `rules/*.md` to `.cursor/rules/*.mdc` (see `docs/harnesses.md`) — `keyword-triggers.mdc` then applies `alwaysApply: true` |
| **Copilot / Windsurf** | Same: copy `AGENTS.md` / `rules/keyword-triggers.md` into the project instructions |
| **Anything else** | Paste `rules/keyword-triggers.md` into the system prompt. It is plain markdown |

The original sixty-fps skill also ships ready-made adapter files at `skills/sixty-fps-web-motion/assets/ide-adapters/` if you want to wire the 60 FPS rules into a specific project without the full plugin.

## Testing the trigger by hand

```bash
echo '{"prompt":"make a website for me in glassmorphism UI"}' \
  | python3 hooks/keyword-trigger.py

echo '{"prompt":"build me a 60fps landing page"}' \
  | python3 hooks/keyword-trigger.py
```

No output means no keyword matched. Exit code is always `0` — a hook bug never breaks a session.

## Adding a new skill

1. Add its entry to `references/keyword-triggers.json` (`name`, `path`, `layer`, `keywords`).
2. Add a row to `rules/keyword-triggers.md`.
3. End its `SKILL.md` description with `MANDATORY KEYWORD TRIGGER - activate this skill immediately whenever the user prompt contains any of these keywords (case-insensitive) - <keywords>`.
4. No hook edit needed — both hooks read the JSON.
