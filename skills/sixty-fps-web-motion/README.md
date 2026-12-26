# Sixty FPS Web Motion - Universal AI Coding Skill

A complete, drop-in skill pack for **every AI IDE and coding agent** that guarantees websites, landing pages, portfolios, dashboards, and web apps run at a locked **60 FPS+ (minimum 50 FPS floor, 120Hz ready)** with buttery-smooth GPU-composited bidirectional animations and zero layout thrashing.

## Instant Trigger Keyword

Just include **`60fps`** (or **`build in 60fps`**) anywhere in your prompt to activate this skill immediately in any AI coding agent or IDE.

## Package Structure

```text
sixty-fps-web-motion/
├── SKILL.md                             # Main skill specification (Agent Skills standard)
├── README.md                            # This installation guide
├── references/
│   ├── rendering-pipeline.md            # 16.6ms frame budget, GPU compositing, containment
│   ├── scroll-and-motion-engine.md      # Bidirectional IntersectionObserver & kinetic type
│   ├── frameworks-and-canvas.md         # React, Next.js, Vue, Svelte, Tailwind, Canvas/Three.js
│   └── audit-checklist.md               # Pre-ship 60 FPS verification & DevTools guide
├── assets/
│   ├── motion-engine.css                # Drop-in GPU-composited CSS motion system
│   ├── motion-engine.js                 # Drop-in zero-dependency 60 FPS motion + FPS HUD
│   └── ide-adapters/
│       ├── cursor-rule.md              # For Cursor (.cursor/rules/)
│       ├── CLAUDE.md                    # For Claude Code (project root or ~/.claude/)
│       ├── windsurfrules.md             # For Windsurf (.windsurfrules)
│       ├── copilot-instructions.md      # For GitHub Copilot (.github/)
│       └── AGENTS.md                    # For Codex, Cline, Roo Code, OpenCode, Antigravity
└── scripts/
    └── audit_60fps.py                   # Automated static FPS bottleneck scanner
```

## How to Install in Any IDE or AI Agent

### 1. Cursor
Copy `assets/ide-adapters/cursor-rule.md` into your project:
```bash
mkdir -p .cursor/rules
cp assets/ide-adapters/cursor-rule.md .cursor/rules/sixty-fps-web-motion.mdc
```
You can also copy the entire `sixty-fps-web-motion/` folder into `.cursor/skills/sixty-fps-web-motion/`.

### 2. Claude Code
Copy the entire folder into your Claude skills directory (global or project-local):
```bash
mkdir -p ~/.claude/skills
cp -r sixty-fps-web-motion ~/.claude/skills/sixty-fps-web-motion
```
Or append `assets/ide-adapters/CLAUDE.md` to your project's `CLAUDE.md`.

### 3. Windsurf (Codeium)
Copy `assets/ide-adapters/windsurfrules.md` to `.windsurfrules` in your project root, or place the full skill folder under `.windsurf/skills/sixty-fps-web-motion/`.

### 4. GitHub Copilot (VS Code)
Copy `assets/ide-adapters/copilot-instructions.md` into `.github/copilot-instructions.md` in your repository.

### 5. OpenAI Codex / Cline / Roo Code / OpenCode / Antigravity / Gemini CLI
Copy `assets/ide-adapters/AGENTS.md` into your project root as `AGENTS.md`, and/or copy the entire `sixty-fps-web-motion/` folder into your agent's `skills/` directory (e.g. `.agents/skills/sixty-fps-web-motion/` or `~/.gemini/skills/sixty-fps-web-motion/`).

### 6. Gemini App (Skills Manager)
Upload this ZIP file directly in the Gemini Skills Manager UI, or use it directly once saved.

## Running the Automated 60 FPS Auditor

Scan any HTML, CSS, JS, JSX, TSX, Vue, or Svelte file or entire project folder:

```bash
python3 scripts/audit_60fps.py ./src
```

Exit code `0` means zero critical FPS killers were detected. Exit code `1` lists the exact file, line number, and fix for every bottleneck found.
