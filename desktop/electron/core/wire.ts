/**
 * wire.ts — the real install. Copies every skill into each detected harness's
 * skill directory and writes the keyword trigger rules into its global
 * instruction file.
 * 実際のインストール。スキルをコピーし、ルールを書き込む。
 *
 * Nothing here depends on a CLI being on PATH: the files on disk are what make
 * a skill load. The Claude Code plugin commands still run when the CLI exists,
 * but they are a second path, never the only one.
 *
 * Made by Nitin Sharma.
 */

import { existsSync } from "node:fs";
import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import {
  detectHarnesses,
  harnessSpecs,
  instructionPath,
  MANAGED_BEGIN,
  MANAGED_END,
  skillDirPaths,
  type Harness,
  type HarnessId,
} from "./harnesses";

export interface HarnessWiring {
  id: HarnessId;
  label: string;
  skills: number;
  dirs: string[];
  files: string[];
}

export interface WireManifest {
  skills: string[];
  skillDirs: string[];
  instructionFiles: string[];
  createdFiles: string[];
  harnesses: HarnessWiring[];
}

type Logger = (line: { level: "info" | "ok" | "warn" | "error" | "cmd"; text: string }) => void;

const FALLBACK_CRAFT_SKILLS = [
  "accessibility-wcag",
  "anti-slop-review",
  "backend-architecture",
  "design-system-tokens",
  "frontend-architecture",
  "responsive-layout",
  "sixty-fps-web-motion",
  "web-performance",
];

const BLOCK_RE = new RegExp(
  `\\n?${escapeRegExp(MANAGED_BEGIN)}[\\s\\S]*?${escapeRegExp(MANAGED_END)}\\n?`,
  "g",
);

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// ------------------------------------------------------------------ keyword rule

interface KeywordMap {
  baseline?: { keywords?: string[]; skills?: string[] };
  skills?: Array<{ name: string; path: string; layer?: string; keywords?: string[] }>;
}

async function readKeywordMap(sourceDir: string): Promise<KeywordMap | null> {
  const file = path.join(sourceDir, "references", "keyword-triggers.json");
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(await readFile(file, "utf8")) as KeywordMap;
  } catch {
    return null;
  }
}

function skillKeywordLine(
  entry: { name: string; path: string; keywords?: string[] },
  maxKeywords: number,
): string {
  const all = entry.keywords ?? [];
  const shown = all.slice(0, maxKeywords).join(", ");
  const more = all.length > maxKeywords ? `, +${all.length - maxKeywords} more` : "";
  return `- ${entry.name} -> ${entry.path} — keywords: ${shown}${more}`;
}

function baselineLine(map: KeywordMap, maxKeywords: number): string {
  const all = map.baseline?.keywords ?? [];
  const shown = all.slice(0, maxKeywords).join(", ");
  const more = all.length > maxKeywords ? `, +${all.length - maxKeywords} more` : "";
  const loads = [
    "skills/responsive-layout/SKILL.md",
    "skills/accessibility-wcag/SKILL.md",
    "skills/web-performance/SKILL.md",
    "skills/anti-slop-review/SKILL.md",
    "skills/design-system-tokens/SKILL.md",
  ].join(", ");
  return `Web baseline keywords: ${shown}${more} -> load ${loads}. Every ui-* hit also implies the baseline.`;
}

function renderRule(
  sourceDir: string,
  map: KeywordMap | null,
  opts: { maxKeywords: number; maxBaseline: number },
): string {
  const lines: string[] = [
    "## NingX-EnggTeam — keyword triggers (mandatory)",
    "",
    "Every skill lives in the installed skill directories and its SKILL.md description carries the full keyword list.",
    "Before the first line of code, match the user's prompt against this map: case-insensitive, plurals and derivatives count, separators are optional (glassmorphism = glassmorphic, glass-ui = glass ui = glassui, 60fps = 60 fps = 60-fps, pagination = paginated).",
    "A keyword hit loads that SKILL.md in the same turn. Not optional, not deferred. Multiple hits load multiple skills. At most two ui-* types per page.",
    "",
  ];

  if (map) {
    lines.push(baselineLine(map, opts.maxBaseline));
    lines.push("");
    const ui = (map.skills ?? []).filter((s) => s.layer !== "craft");
    const craft = (map.skills ?? []).filter((s) => s.layer === "craft");
    lines.push("UI types (any keyword -> load that SKILL.md):");
    for (const entry of ui) lines.push(skillKeywordLine(entry, opts.maxKeywords));
    lines.push("");
    lines.push("Craft skills (any keyword -> load that SKILL.md):");
    for (const entry of craft) lines.push(skillKeywordLine(entry, opts.maxKeywords));
  } else {
    lines.push(
      "Load matching SKILL.md files from the installed skill directories. Full keyword map: " +
        path.join(sourceDir, "rules", "keyword-triggers.md"),
    );
  }

  lines.push("");
  lines.push(
    "60 FPS is absolute: any 60fps / 60 fps / jank / choppy / smooth scroll keyword loads skills/sixty-fps-web-motion/SKILL.md and requires running python3 skills/sixty-fps-web-motion/scripts/audit_60fps.py <target> before reporting done.",
  );
  lines.push(
    `Full map: ${path.join(sourceDir, "rules", "keyword-triggers.md")} · machine map: ${path.join(sourceDir, "references", "keyword-triggers.json")} · constitution: ${path.join(sourceDir, "AGENTS.md")}`,
  );
  return lines.join("\n");
}

function managedBlock(rule: string): string {
  return `${MANAGED_BEGIN}\n${rule}\n${MANAGED_END}`;
}

// ------------------------------------------------------------ instruction files

async function upsertBlock(
  file: string,
  block: string,
): Promise<{ created: boolean }> {
  await mkdir(path.dirname(file), { recursive: true });
  const existed = existsSync(file);
  let current = "";
  if (existed) {
    try {
      current = await readFile(file, "utf8");
    } catch {
      current = "";
    }
  }
  const withoutOld = current.replace(BLOCK_RE, "").replace(/\s+$/, "");
  const next = withoutOld ? `${withoutOld}\n\n${block}\n` : `${block}\n`;
  await writeFile(file, next, "utf8");
  return { created: !existed };
}

async function stripBlock(
  file: string,
  opts: { deleteIfEmpty?: boolean; deleteIfFrontmatterOnly?: boolean } = {},
): Promise<boolean> {
  if (!existsSync(file)) return false;
  let current: string;
  try {
    current = await readFile(file, "utf8");
  } catch {
    return false;
  }
  if (!current.includes(MANAGED_BEGIN)) return false;
  const stripped = current.replace(BLOCK_RE, "").replace(/\s+$/, "");
  const remaining = stripped.replace(/^\uFEFF/, "").trim();

  const frontmatterOnly =
    /^---\r?\n[\s\S]*?\r?\n---$/.test(remaining) && remaining.length < 600;
  if (
    (remaining.length === 0 && opts.deleteIfEmpty) ||
    (frontmatterOnly && opts.deleteIfFrontmatterOnly)
  ) {
    await rm(file, { force: true });
    return true;
  }

  const next = remaining ? `${remaining}\n` : "";
  await writeFile(file, next, "utf8");
  return true;
}

function mdcFrontmatter(): string {
  return [
    "---",
    "description: NingX-EnggTeam senior web engineering team — keyword-triggered skills, 24 UI types, 60fps motion",
    "globs:",
    "alwaysApply: true",
    "---",
    "",
  ].join("\n");
}

// -------------------------------------------------------------------- skills

export async function listSkillNames(sourceDir: string): Promise<string[]> {
  const root = path.join(sourceDir, "skills");
  if (!existsSync(root)) return [];
  const entries = await readdir(root, { withFileTypes: true });
  const names: string[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    if (existsSync(path.join(root, entry.name, "SKILL.md"))) names.push(entry.name);
  }
  return names.sort();
}

async function copySkillsToDir(
  sourceDir: string,
  targetDir: string,
  skillNames: string[],
): Promise<void> {
  await mkdir(targetDir, { recursive: true });
  for (const name of skillNames) {
    const from = path.join(sourceDir, "skills", name);
    const to = path.join(targetDir, name);
    await rm(to, { recursive: true, force: true });
    await cp(from, to, { recursive: true });
    if (!existsSync(path.join(to, "SKILL.md"))) {
      throw new Error(`skill copy failed: ${path.join(to, "SKILL.md")} missing`);
    }
  }
}

// -------------------------------------------------------------------- install

export async function installWiring(
  log: Logger,
  sourceDir: string,
  harnesses?: Harness[],
): Promise<WireManifest> {
  const detected = (harnesses ?? (await detectHarnesses())).filter((h) => h.detected);
  const skillNames = await listSkillNames(sourceDir);
  if (skillNames.length === 0) {
    throw new Error(`no skills found in ${path.join(sourceDir, "skills")}`);
  }

  const manifest: WireManifest = {
    skills: skillNames,
    skillDirs: [],
    instructionFiles: [],
    createdFiles: [],
    harnesses: [],
  };

  if (detected.length === 0) {
    log({
      level: "warn",
      text: "No harness detected on this machine — nothing was wired. Install Claude Code, Codex, Cursor, Copilot, OpenCode, Antigravity or Windsurf and press Update.",
    });
    return manifest;
  }

  const map = await readKeywordMap(sourceDir);
  const compactRule = renderRule(sourceDir, map, { maxKeywords: 10, maxBaseline: 45 });
  const windsurfRule = renderRule(sourceDir, map, { maxKeywords: 4, maxBaseline: 20 });

  // Every unique skill directory across the detected harnesses, copied once.
  const dirsToCopy = new Set<string>();
  for (const harness of detected) {
    for (const dir of skillDirPaths(harness.id, os.homedir())) dirsToCopy.add(dir);
  }

  for (const dir of dirsToCopy) {
    log({ level: "info", text: `Installing ${skillNames.length} skills into ${dir}` });
    await copySkillsToDir(sourceDir, dir, skillNames);
    manifest.skillDirs.push(dir);
    log({ level: "ok", text: `Installed ${skillNames.length} skills -> ${dir}` });
  }

  for (const harness of detected) {
    const spec = harnessSpecs().find((s) => s.id === harness.id);
    const dirs = skillDirPaths(harness.id, os.homedir());
    const files: string[] = [];

    for (const target of spec?.instructions ?? []) {
      const file = instructionPath(target, os.homedir());
      const isWindsurfRules = file.endsWith(path.join("memories", "global_rules.md"));

      if (target.kind === "mdc") {
        if (!existsSync(file)) {
          await mkdir(path.dirname(file), { recursive: true });
          await writeFile(file, mdcFrontmatter(), "utf8");
          manifest.createdFiles.push(file);
        }
        const { created } = await upsertBlock(file, managedBlock(compactRule));
        if (created && !manifest.createdFiles.includes(file)) manifest.createdFiles.push(file);
      } else {
        let rule = compactRule;
        if (isWindsurfRules) {
          rule = windsurfRule;
          const existing = existsSync(file) ? await readFile(file, "utf8") : "";
          const withoutOld = existing.replace(BLOCK_RE, "");
          const projected = `${withoutOld}\n\n${managedBlock(rule)}\n`.length;
          if (projected > 6000) {
            log({
              level: "warn",
              text: `Windsurf global_rules.md would be ${projected} chars (limit 6000) — trimming to the compact map.`,
            });
            rule = renderRule(sourceDir, map, { maxKeywords: 3, maxBaseline: 14 });
          }
        }
        const { created } = await upsertBlock(file, managedBlock(rule));
        if (created) manifest.createdFiles.push(file);
        if (isWindsurfRules) {
          const size = (await stat(file)).size;
          if (size > 6000) {
            log({
              level: "warn",
              text: `Windsurf global_rules.md is ${size} chars — over Windsurf's 6000-char limit. Trim existing rules to keep all of it.`,
            });
          }
        }
      }

      files.push(file);
      if (!manifest.instructionFiles.includes(file)) manifest.instructionFiles.push(file);
    }

    manifest.harnesses.push({
      id: harness.id,
      label: harness.label,
      skills: skillNames.length,
      dirs,
      files,
    });
    log({
      level: "ok",
      text: `Wired ${harness.label}: ${skillNames.length} skills + ${files.length} instruction file(s)`,
    });
  }

  return manifest;
}

// ------------------------------------------------------------------ uninstall

export async function removeWiring(
  log: Logger,
  manifest?: WireManifest | null,
): Promise<void> {
  const home = os.homedir();
  const skillNames =
    manifest?.skills && manifest.skills.length > 0
      ? manifest.skills
      : undefined;

  const allSkillDirs = new Set<string>([...(manifest?.skillDirs ?? [])]);
  for (const spec of harnessSpecs()) {
    for (const dir of skillDirPaths(spec.id, home)) allSkillDirs.add(dir);
  }

  for (const dir of allSkillDirs) {
    if (!existsSync(dir)) continue;
    let removed = 0;
    let entries: string[] = [];
    try {
      entries = (await readdir(dir, { withFileTypes: true }))
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name);
    } catch {
      continue;
    }
    for (const name of entries) {
      const isOurs = skillNames
        ? skillNames.includes(name)
        : /^ui-\d\d-/.test(name) || FALLBACK_CRAFT_SKILLS.includes(name);
      if (!isOurs) continue;
      await rm(path.join(dir, name), { recursive: true, force: true });
      removed += 1;
    }
    if (removed > 0) log({ level: "info", text: `Removed ${removed} skills from ${dir}` });
  }

  const files = new Set<string>([...(manifest?.instructionFiles ?? [])]);
  for (const spec of harnessSpecs()) {
    for (const target of spec.instructions) files.add(instructionPath(target, home));
  }

  const created = new Set(manifest?.createdFiles ?? []);
  for (const file of files) {
    if (!existsSync(file)) continue;
    const isOwnedRuleFile = file.endsWith("ningx-enggteam.mdc") || file.endsWith("ningx-enggteam.instructions.md");
    const changed = await stripBlock(file, {
      deleteIfEmpty: created.has(file) || isOwnedRuleFile || path.basename(file) === "global_rules.md",
      deleteIfFrontmatterOnly: isOwnedRuleFile,
    });
    if (changed) log({ level: "info", text: `Removed NingX rules from ${file}` });
  }
}
