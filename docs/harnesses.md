# Harness Support

What loads where, and what you have to wire yourself.

## Support matrix

| Harness | `AGENTS.md` | `skills/` | `rules/` | `agents/` | `commands/` | Hooks |
|---|---|---|---|---|---|---|
| **Claude Code** | auto | auto | auto | auto | auto | auto via `hooks.json` |
| **Codex** | auto | global Agent Skills | via `AGENTS.md` | — | — | — |
| **OpenCode** | auto | global skills dir | via `instructions` | — | — | — |
| **Cursor** | via `.cursor/rules` | global skills dir | `.mdc` rule | — | — | — |
| **Copilot** | `copilot-instructions.md` | global skills dir | instructions file | — | — | — |
| **Windsurf** | auto or `.windsurfrules` | global Agent Skills | `global_rules.md` | — | — | — |
| **Antigravity** | auto | global skills dir | via `AGENTS.md` | — | — | — |
| **Qoder** | auto | manual path | manual path | — | — | — |
| **Anything else** | paste into system prompt | paste the skill | paste the rule | paste the role | — | run by hand |

"Auto" means the harness reads the file from the repo root without configuration. The **NingX Installer** (`desktop/`) wires the global paths below on Install / Update and reverses them on Uninstall.

| Harness | Skill directories | Instruction target |
|---|---|---|
| Claude Code | `~/.claude/skills/` | `~/.claude/CLAUDE.md` (+ optional plugin CLI) |
| Codex | `~/.agents/skills/` | `~/.codex/AGENTS.md` |
| OpenCode | `~/.config/opencode/skills/` | `~/.config/opencode/AGENTS.md` |
| Cursor | `~/.cursor/skills/` | `~/.cursor/rules/ningx-enggteam.mdc` |
| Copilot / VS Code | `~/.copilot/skills/`, `~/.agents/skills/` | `~/.copilot/copilot-instructions.md` |
| Antigravity | `~/.gemini/config/skills/`, `~/.agents/skills/` | `~/.gemini/AGENTS.md` |
| Windsurf | `~/.agents/skills/` | `~/.codeium/windsurf/memories/global_rules.md` |

## Claude Code — full support

Everything loads. This is the only harness with the hook wired automatically.

```
/plugin marketplace add /path/to/NingX-EnggTeam
/plugin install ningx-enggteam@ningx
```

Then the commands exist:

```
/pick-ui-type pricing page for a dev tool
/build-page pricing page, three tiers, annual toggle
/audit-page src/pages/Pricing.tsx
/ship-check pricing
```

## Codex

Codex reads `AGENTS.md` at the repo root and discovers global Agent Skills in `~/.agents/skills/` — the desktop installer copies all 32 there and writes the keyword block into `~/.codex/AGENTS.md`.

Without the app, two options:

**Per-project copy** — simplest, but the copy drifts:

```bash
cp /path/to/NingX-EnggTeam/AGENTS.md ./AGENTS.md
```

**Reference in the prompt** — no copy, no drift:

```
Read /path/to/NingX-EnggTeam/AGENTS.md first.
Then read /path/to/NingX-EnggTeam/skills/ui-10-bento-grid/SKILL.md.
Build the landing page to that standard.
```

## OpenCode

OpenCode reads `~/.config/opencode/AGENTS.md` and global skills in `~/.config/opencode/skills/` — both written by the desktop installer.

`opencode.jsonc` also takes an `instructions` array. Point it at the constitution and the rules:

```jsonc
{
  "instructions": [
    "/path/to/NingX-EnggTeam/AGENTS.md",
    "/path/to/NingX-EnggTeam/DESIGN-LAW.md",
    "/path/to/NingX-EnggTeam/rules/design-quality.md",
    "/path/to/NingX-EnggTeam/rules/anti-slop.md",
    "/path/to/NingX-EnggTeam/rules/accessibility.md"
  ]
}
```

Load all rules only if you want the full weight. Three or four is usually enough; the rest are pulled on demand by the skills and the keyword map in `rules/keyword-triggers.md`.

## Cursor

The desktop installer writes `~/.cursor/skills/` and an always-apply rule at `~/.cursor/rules/ningx-enggteam.mdc`.

For per-project rules, Cursor wants `.cursor/rules/*.mdc` with frontmatter. Convert:

```bash
mkdir -p .cursor/rules
for f in /path/to/NingX-EnggTeam/rules/*.md; do
  [ "$(basename "$f")" = "README.md" ] && continue
  name=$(basename "$f" .md)
  { printf -- '---\ndescription: %s\nalwaysApply: true\n---\n\n' "$name"; cat "$f"; } \
    > ".cursor/rules/$name.mdc"
done
```

Also drop `AGENTS.md` in the project root — newer Cursor builds read it.

## Copilot / VS Code

The desktop installer writes `~/.copilot/copilot-instructions.md`, `~/.copilot/skills/`, and `~/.agents/skills/`.

For a single project:

```bash
mkdir -p .github
cp /path/to/NingX-EnggTeam/AGENTS.md .github/copilot-instructions.md
```

For file-scoped instructions, `.github/instructions/*.instructions.md` with a `applyTo` glob works the same way as Cursor's rules.

## Antigravity

The desktop installer writes `~/.gemini/AGENTS.md`, `~/.gemini/config/skills/`, and `~/.agents/skills/`.

It also reads `AGENTS.md` from the workspace root. Copy it in and point the agent at a skill path when a page needs a specific type.

## Windsurf

The desktop installer writes a compact keyword block into `~/.codeium/windsurf/memories/global_rules.md` (kept under Windsurf's 6,000-character limit) and copies skills into `~/.agents/skills/`.

## The universal fallback

Any harness that accepts a system prompt:

1. Paste `AGENTS.md`.
2. When a page needs a type, paste `skills/ui-NN-*/SKILL.md`.
3. When a component is being written, paste `rules/design-quality.md` and `rules/accessibility.md`.
4. Run `hooks/ui-guard.py` yourself, or skip it and rely on the review commands.

The rules do not depend on the harness. They are text.

## What does not transfer

| Thing | Why |
|---|---|
| Automatic hooks | Only Claude Code fires `PreToolUse` / `UserPromptSubmit` |
| `/command` slash commands | Only Claude Code and OpenCode resolve these |
| Subagent spawning | Only Claude Code and OpenCode have a mechanism |

Skill discovery is no longer on this list: the desktop installer copies every `SKILL.md` (with its keyword-triggered description) into each harness's global skills directory, and the keyword rule block makes the load mandatory in every session.

Everything else — the constitution, the 24 types, the craft skills, the rules, the checklists — is portable text.
