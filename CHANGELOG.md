# Changelog

All notable changes to NingX-EnggTeam. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow [SemVer](https://semver.org/).

**Made by Nitin Sharma.**

---

## [1.2.0] — 2026-12-26

### Added

- **Desktop installer really installs now.** `desktop/electron/core/wire.ts` copies all 32 `skills/*/` directories into every detected harness's skill directory, writes a managed keyword-rule block (`<!-- ningx-enggteam:begin/end -->`) into each harness's global instruction file, verifies the copied `SKILL.md` files, and records the wiring manifest in `state.json`. Claude Code's `claude plugin ...` commands are now a best-effort second path, never the install.
  - Harness targets: Claude Code `~/.claude/skills/` + `~/.claude/CLAUDE.md`; Codex `~/.agents/skills/` + `~/.codex/AGENTS.md`; OpenCode `~/.config/opencode/skills/` + `~/.config/opencode/AGENTS.md`; Cursor `~/.cursor/skills/` + `~/.cursor/rules/ningx-enggteam.mdc`; Copilot / VS Code `~/.copilot/skills/` + `~/.agents/skills/` + `~/.copilot/copilot-instructions.md`; Antigravity `~/.gemini/config/skills/` + `~/.agents/skills/` + `~/.gemini/AGENTS.md`; Windsurf `~/.agents/skills/` + `~/.codeium/windsurf/memories/global_rules.md` (compact block, under the 6,000-char limit).
  - Update re-copies skills and re-writes blocks; Uninstall strips the managed blocks (deleting files it created) and deletes the 32 NingX skill dirs, then removes the source tree and state.
  - Failures now fail the operation and name the file; they are no longer swallowed by optional steps.
  - `harnesses.ts` detects `.copilot`, `.gemini`, `.codeium/windsurf`; `status()` reports per-harness `wired`, `skills`, `targets` computed from files on disk.
  - UI: harness cards show wired state and skill count, chips show `detected · wired`.
- **Keyword triggers v2 — broader, looser matching across all 32 skills.** `references/keyword-triggers.json` v2.0.0: 89 baseline keywords and 715 skill keywords (up from 87 / ~470). Every `SKILL.md` description regenerated with the expanded list.
  - `hooks/keyword-trigger.py`: separator-optional matching (`glass ui` = `glass-ui` = `glassui`, `60 fps` = `60-fps` = `60fps`), plural/derivative stem regexes (`paginate` ↔ `pagination`), compact no-space form, UI-type hit implies the web baseline, `MAX_SKILLS` raised 32 → 64.
  - `rules/keyword-triggers.md` and `references/keyword-triggers.md` regenerated; Hinglish prompts like `ek website banao glassmorphism me` now load `ui-14-glassmorphism` + baseline.

### Changed

- `desktop/README.md`, `docs/install.md`, `docs/harnesses.md`, `README.md` — desktop wiring table and verify steps updated to the real filesystem install.
- `AGENTS.md` §6.6 — documents loose matching and the desktop installer wiring.
- `desktop/package.json` 1.0.2; plugin/marketplace/VERSION 1.2.0.

### Verified

- `cd desktop && npm run typecheck` — clean on both tsconfigs.
- `npm run build` — main + renderer built (35 modules).
- `node scripts/smoke.js` against a throwaway HOME with `claude` stripped from PATH: **SMOKE PASSED**, 0 failures, 7 harnesses detected and wired, 32 skills copied into all 6 skill dirs, 7 rule files written, update/reinstall/uninstall all clean.
- All 32 `skills/*/SKILL.md` frontmatters parse as YAML with `MANDATORY KEYWORD TRIGGER`.
- `hooks/keyword-trigger.py` tested on 15 prompts including Hinglish, single words (`glassmorphism`, `bento`), `60fps smooth scroll chahiye`, `shader background wala hero`.

---

## [1.1.0] — 2026-12-26

### Added

- **`skills/sixty-fps-web-motion/`** — locked 60 FPS web motion and performance skill. Compositor-only motion (`transform` + `opacity`), bidirectional `IntersectionObserver` scroll engine, no layout thrashing, backdrop-filter discipline, kinetic typography, `prefers-reduced-motion` path. Ships `assets/motion-engine.css`, `assets/motion-engine.js`, four reference docs, five IDE adapter files, and `scripts/audit_60fps.py` — a static FPS auditor that flags layout transitions, scrolling backdrop blur, non-passive scroll listeners, and global `will-change`.
  - Trigger: `60fps`, `60 fps`, `60-fps`, `build in 60fps`, plus jank / layout-thrashing / animation-performance keywords. Mandatory — load, build to it, run the auditor before done.
- **Keyword triggers for every skill.** Every `skills/*/SKILL.md` description now ends with `MANDATORY KEYWORD TRIGGER - activate this skill immediately whenever the user prompt contains any of these keywords (case-insensitive) - <keywords>`, covering all 24 UI types and all 8 craft skills.
  - `references/keyword-triggers.json` — machine-readable keyword → skill map (baseline web words + 32 skills).
  - `references/keyword-triggers.md` — human map, matching rules, worked examples, per-harness wiring.
  - `rules/keyword-triggers.md` — always-loaded rule. A keyword match is a mandatory load before the first line of code.
  - `hooks/keyword-trigger.py` — `UserPromptSubmit` hook. Reads the prompt, matches keywords, injects the exact `SKILL.md` paths. Never blocks a session; always exits 0.
  - `hooks/session-brief.py` — now prints the keyword map at session start alongside the roster and the type index.
  - `hooks/hooks.json` — `UserPromptSubmit` block added.
  - `AGENTS.md` §6.6 — keyword trigger rule written into the constitution.

### Changed

- `README.md`, `USE.md`, `docs/install.md`, `docs/harnesses.md`, `rules/README.md` — counts updated (24 UI types + 8 craft skills, 9 always-loaded rule files) and keyword triggers documented.
- `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` — version 1.1.0, descriptions and keywords updated.
- `VERSION` — 1.1.0.

### Verified

- `python3 hooks/session-brief.py` prints the roster, the 24-type index, and the keyword map.
- `echo '{"prompt":"make a website for me in glassmorphism UI"}' | python3 hooks/keyword-trigger.py` → `ui-14-glassmorphism` + web baseline.
- `echo '{"prompt":"build me a 60fps landing page"}' | python3 hooks/keyword-trigger.py` → `sixty-fps-web-motion`.
- Every `skills/*/SKILL.md` frontmatter parses as YAML and carries `MANDATORY KEYWORD TRIGGER`.
- `python3 skills/sixty-fps-web-motion/scripts/audit_60fps.py` runs and reports violations on test fixtures.

---

## [1.0.2] — 2026-11-27

### Added

- **`desktop/` — a cross-platform installer app.** Electron + React 19 + TypeScript + Vite. One Aqua window, frameless with custom gel traffic lights, so the chrome is identical on Windows, macOS, and Linux rather than delegated to each OS widget layer.
  - Four operations: **Install**, **Update**, **Reinstall**, **Uninstall**.
  - Install clones `codeandearnyt/NingX-EnggTeam` into `~/.ningx-desktop/source` at depth 1, registers the marketplace, and runs `claude plugin install ningx-enggteam@ningx`.
  - Update runs `git fetch` + `git reset --hard origin/main`, then `claude plugin marketplace update ningx` and `claude plugin update ningx-enggteam@ningx`.
  - Uninstall reverses all of it and deletes the source tree and state file.
  - Harness detection for Claude Code, Codex, OpenCode, Cursor, Copilot, Antigravity, and Windsurf. A missing harness is a warning, not a failure.
  - `electron-builder.yml` targets NSIS, DMG, AppImage, and deb, publishing to this repo's releases.
  - `scripts/smoke.js` runs all four operations against a throwaway `HOME` and asserts the filesystem at each step.
- **`.github/workflows/desktop.yml`** — matrix build on `windows-latest`, `macos-latest`, and `ubuntu-latest`. Push a `desktop-v*` tag to publish a release.

### Changed

- Root `README.md` gained a Desktop app section under Install.
- **Window controls are now platform-correct.** macOS uses `titleBarStyle: "hiddenInset"` and the OS draws the real traffic lights — the renderer draws none and reserves 84 px for them. Windows and Linux stay `frame: false` with the three gel dots, since neither has a native dot affordance. The surface (titlebar gradient, body, buttons) stays identical on all three; only the controls differ.
- `preload.ts` exposes `platform`. The browser mock accepts `?platform=darwin` so both chromes can be reviewed without a Mac.

### Verified

- `npm run typecheck` — clean on both tsconfigs.
- `npm run build` — main 4.0 KB, renderer 232.9 KB JS / 9.4 KB CSS.
- `node scripts/smoke.js` — `SMOKE PASSED`: clone, state file, version, 40-char commit, 24 UI skills, update, reinstall, uninstall, clean removal.
- `NingX Installer.exe --selftest` — bridge is an object, 8 buttons render, `border-radius: 999px` proves the stylesheet applied, 7 harnesses detected.
- `npm run dist:win` — `NingX Installer-1.0.0-setup.exe`, 78.3 MB.

---

## [1.0.1] — 2026-11-27

### Fixed

- `plugin.json` no longer declares `agents` / `skills` / `commands` as directory paths. `claude plugin install` rejected the manifest with `agents.0: Invalid string: must end with ".md"`. The root layout is auto-discovered, so the arrays were redundant as well as wrong.
- `commands/README.md` moved to `docs/commands.md` — a README inside `commands/` was being loaded as a slash command.
- `marketplace.json` dropped `metadata.author`; the field is unknown to the loader and produced a validation warning.

### Added

- **Hook profiles.** `ui-guard.py` now reads `CLAUDE_PLUGIN_OPTION_HOOKS_ENABLED` and `CLAUDE_PLUGIN_OPTION_HOOK_PROFILE`, which Claude Code exports from the `userConfig` block. The two options were previously declared but ignored.
  - `minimal` — the eight non-negotiables that have a mechanical check.
  - `standard` *(default)* — the previous full set.
  - `strict` — adds `STYLE-01`, a `border-radius` scale check.
- `assets/icon.png` — 1024 px grid mark. `.claude-plugin/plugin.json` sets `icon`.
- `repository` and `homepage` in `plugin.json`.

### Verified

- `claude plugin validate .` — passes with zero errors and zero warnings.
- `claude plugin install ningx-enggteam@ningx` — installs, 38 skills, 12 agents, 2 hooks.
- Guard behaviour across all three profiles, plus `hooks_enabled=false`.

---

## [1.0.0] — 2026-11-27

### Added

- `AGENTS.md` — the constitution: team table, 24-type table, design law, work loop, enforcement layers, ten non-negotiables.
- `DESIGN-LAW.md` — all 24 UI types with reference site, structural signature, what to steal, what breaks it, and the skill that teaches it. Selection guide and mixing matrix.
- `agents/` — 12 senior roles.
- `skills/` — 24 UI-type skills, each with a runnable HTML scaffold, plus 7 craft skills.
- `rules/` — 8 always-loaded rule files.
- `hooks/` — `ui-guard.py` (PreToolUse) and `session-brief.py` (SessionStart).
- `commands/` — 7 workflows.
- `references/` — the type index and the checklists.
- `docs/` — install, harnesses, FAQ.
- `USE.md` — the usage manual.
- `LICENSE` — NingX-EnggTeam License v1.0 (Attribution & No-Rebranding).

---

[NingX-EnggTeam License v1.0 (Attribution & No-Rebranding)](LICENSE)
