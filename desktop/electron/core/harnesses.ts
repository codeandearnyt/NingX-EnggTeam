/**
 * harnesses.ts — detect which AI coding harnesses are on this machine and
 * where the installer wires each one.
 * どのハーネスが入っているか、どこへ配線するかを検出する。
 *
 * Detection is deliberately shallow: does the CLI resolve on PATH, or does the
 * editor's config directory exist. Wiring is not shallow: every harness below
 * has a real skill directory and a real global instruction file, and `wired`
 * is computed from the files on disk — never from a state flag.
 *
 * Made by Nitin Sharma.
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { which } from "./exec";

export type HarnessId =
  | "claude-code"
  | "codex"
  | "opencode"
  | "cursor"
  | "copilot"
  | "antigravity"
  | "windsurf";

export interface Harness {
  id: HarnessId;
  label: string;
  /** True when the CLI resolves or the config directory exists. */
  detected: boolean;
  /** Absolute path to the CLI, when one was found. */
  bin: string | null;
  /** One line on how the plugin reaches this harness. */
  wiring: string;
  /** True when the app can install it without the user doing anything. */
  managed: boolean;
  /** True when NingX skills are actually on disk for this harness. */
  wired: boolean;
  /** Number of NingX skills found in this harness's skill directories. */
  skills: number;
  /** Absolute directories / files this harness is wired into. */
  targets: string[];
}

export type InstructionKind = "block" | "mdc";

export interface InstructionTarget {
  kind: InstructionKind;
  /** Path relative to the home directory unless `absolute` is set. */
  file: string;
  absolute?: boolean;
}

interface Spec {
  id: HarnessId;
  label: string;
  cli?: string;
  dirs?: string[];
  /** Skill directories, relative to the home directory. */
  skillDirs: string[];
  /** Global instruction files the wiring writes a managed block into. */
  instructions: InstructionTarget[];
  wiring: string;
}

const CRAFT_SKILL_NAMES = new Set([
  "accessibility-wcag",
  "anti-slop-review",
  "backend-architecture",
  "design-system-tokens",
  "frontend-architecture",
  "responsive-layout",
  "sixty-fps-web-motion",
  "web-performance",
]);

export function harnessSpecs(): Spec[] {
  return [
    {
      id: "claude-code",
      label: "Claude Code",
      cli: "claude",
      dirs: [".claude"],
      skillDirs: [".claude/skills"],
      instructions: [{ kind: "block", file: ".claude/CLAUDE.md" }],
      wiring: ".claude/skills + CLAUDE.md + plugin CLI",
    },
    {
      id: "codex",
      label: "Codex",
      cli: "codex",
      dirs: [".codex"],
      skillDirs: [".agents/skills"],
      instructions: [{ kind: "block", file: ".codex/AGENTS.md" }],
      wiring: ".agents/skills + .codex/AGENTS.md",
    },
    {
      id: "opencode",
      label: "OpenCode",
      cli: "opencode",
      dirs: [".config/opencode", ".opencode"],
      skillDirs: [".config/opencode/skills"],
      instructions: [{ kind: "block", file: ".config/opencode/AGENTS.md" }],
      wiring: ".config/opencode/skills + AGENTS.md",
    },
    {
      id: "cursor",
      label: "Cursor",
      cli: "cursor",
      dirs: [".cursor"],
      skillDirs: [".cursor/skills"],
      instructions: [{ kind: "mdc", file: ".cursor/rules/ningx-enggteam.mdc" }],
      wiring: ".cursor/skills + rules/ningx-enggteam.mdc",
    },
    {
      id: "copilot",
      label: "Copilot / VS Code",
      cli: "code",
      dirs: [".copilot", ".github"],
      skillDirs: [".copilot/skills", ".agents/skills"],
      instructions: [{ kind: "block", file: ".copilot/copilot-instructions.md" }],
      wiring: ".copilot/skills + copilot-instructions.md",
    },
    {
      id: "antigravity",
      label: "Antigravity",
      dirs: [".antigravity", ".antigravity-ide", ".gemini"],
      skillDirs: [".gemini/config/skills", ".agents/skills"],
      instructions: [{ kind: "block", file: ".gemini/AGENTS.md" }],
      wiring: ".gemini/config/skills + .gemini/AGENTS.md",
    },
    {
      id: "windsurf",
      label: "Windsurf",
      dirs: [".codeium/windsurf", ".windsurf"],
      skillDirs: [".agents/skills"],
      instructions: [
        { kind: "block", file: ".codeium/windsurf/memories/global_rules.md" },
      ],
      wiring: "global_rules.md + .agents/skills",
    },
  ];
}

export function instructionPath(target: InstructionTarget, home: string): string {
  return target.absolute ? target.file : path.join(home, target.file);
}

export function skillDirPaths(id: HarnessId, home: string): string[] {
  const spec = harnessSpecs().find((s) => s.id === id);
  return (spec?.skillDirs ?? []).map((dir) => path.join(home, dir));
}

/** Count NingX skills installed in a directory (ui-NN-* or a known craft skill). */
function countNingxSkills(skillDir: string): number {
  if (!existsSync(skillDir)) return 0;
  let names: string[];
  try {
    names = readdirSync(skillDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
  } catch {
    return 0;
  }
  let count = 0;
  for (const name of names) {
    if (!/^ui-\d\d-/.test(name) && !CRAFT_SKILL_NAMES.has(name)) continue;
    if (existsSync(path.join(skillDir, name, "SKILL.md"))) count += 1;
  }
  return count;
}

export interface WiringState {
  wired: boolean;
  skills: number;
  targets: string[];
}

export function detectWiring(id: HarnessId, home: string): WiringState {
  const dirs = skillDirPaths(id, home);
  const targets: string[] = [...dirs];
  let skills = 0;
  for (const dir of dirs) {
    const count = countNingxSkills(dir);
    if (count > skills) skills = count;
  }

  const spec = harnessSpecs().find((s) => s.id === id);
  let instructionsWritten = 0;
  for (const target of spec?.instructions ?? []) {
    const file = instructionPath(target, home);
    if (hasManagedBlock(file)) {
      instructionsWritten += 1;
      targets.push(file);
    }
  }

  // Wired means the skills are on disk in the harness's directories and at
  // least one managed instruction block points at them.
  const wired =
    dirs.length > 0 &&
    dirs.every((dir) => countNingxSkills(dir) > 0) &&
    instructionsWritten > 0;
  return { wired, skills, targets };
}

function hasManagedBlock(file: string): boolean {
  if (!existsSync(file)) return false;
  try {
    return readFileSync(file, "utf8").includes(MANAGED_BEGIN);
  } catch {
    return false;
  }
}

export const MANAGED_BEGIN = "<!-- ningx-enggteam:begin (managed by NingX Installer) -->";
export const MANAGED_END = "<!-- ningx-enggteam:end -->";

export async function detectHarnesses(): Promise<Harness[]> {
  const home = os.homedir();

  return Promise.all(
    harnessSpecs().map(async (spec): Promise<Harness> => {
      const bin = spec.cli ? await which(spec.cli) : null;
      const hasDir = (spec.dirs ?? []).some((dir) =>
        existsSync(path.join(home, dir)),
      );
      const wiring = detectWiring(spec.id, home);

      return {
        id: spec.id,
        label: spec.label,
        detected: Boolean(bin) || hasDir,
        bin,
        wiring: spec.wiring,
        managed: true,
        wired: wiring.wired,
        skills: wiring.skills,
        targets: wiring.targets,
      };
    }),
  );
}
