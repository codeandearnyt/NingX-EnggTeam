/**
 * smoke.js — exercise the four operations against a throwaway HOME.
 * 使い捨て HOME で四つの操作を検証する。
 *
 * Point USERPROFILE (Windows) and HOME (macOS/Linux) at an empty directory and
 * run `node scripts/smoke.js`. The script strips the `claude` CLI from PATH,
 * seeds one config dir per harness, then proves that install really copies all
 * 32 skills into every harness skill directory, writes the managed instruction
 * blocks, updates, reinstalls and removes every trace on uninstall.
 *
 *   node scripts/smoke.js
 *
 * Made by Nitin Sharma.
 */

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

// Keep the optional Claude Code plugin CLI out of the test: the filesystem
// wiring is what this smoke run proves, not the plugin CLI.
function stripClaudeFromPath() {
  for (const key of Object.keys(process.env)) {
    if (!/^path$/i.test(key)) continue;
    const entries = (process.env[key] || "")
      .split(path.delimiter)
      .filter((entry) => entry && !/\.local[\\/]bin$/i.test(entry));
    process.env[key] = entries.join(path.delimiter);
  }
}
stripClaudeFromPath();

// Clone the local checkout when one exists so the smoke test proves the
// installer against the current tree, not against GitHub's last push.
const localRepo = path.resolve(__dirname, "..", "..");
if (fs.existsSync(path.join(localRepo, ".git")) && !process.env.NINGX_REPO_URL) {
  process.env.NINGX_REPO_URL = localRepo;
}

const installer = require("../dist-electron/core/installer.js");

const lines = [];
const log = (line) => {
  lines.push(`[${line.level}] ${line.text}`);
  process.stdout.write(`  [${line.level}] ${line.text}\n`);
};

let failures = 0;
function check(label, condition) {
  const mark = condition ? "PASS" : "FAIL";
  process.stdout.write(`${mark}  ${label}\n`);
  if (!condition) {
    failures += 1;
    process.exitCode = 1;
  }
}

function read(file) {
  return fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
}

function hasBlock(file) {
  return read(file).includes("<!-- ningx-enggteam:begin");
}

(async () => {
  const home = os.homedir();
  const root = path.join(home, ".ningx-desktop");
  const source = path.join(root, "source");

  process.stdout.write(`HOME ${home}\n\n`);

  // Seed one config directory per harness so detection is deterministic in a
  // throwaway HOME.
  const harnessDirs = [
    ".claude",
    ".codex",
    ".config/opencode",
    ".cursor",
    ".copilot",
    ".gemini",
    ".codeium/windsurf/memories",
  ];
  for (const dir of harnessDirs) {
    fs.mkdirSync(path.join(home, dir), { recursive: true });
  }

  const expectedSkillDirs = [
    [".claude", path.join(home, ".claude", "skills")],
    [".agents", path.join(home, ".agents", "skills")],
    [".config/opencode", path.join(home, ".config", "opencode", "skills")],
    [".cursor", path.join(home, ".cursor", "skills")],
    [".copilot", path.join(home, ".copilot", "skills")],
    [".gemini/config", path.join(home, ".gemini", "config", "skills")],
  ];

  const expectedRuleFiles = [
    path.join(home, ".claude", "CLAUDE.md"),
    path.join(home, ".codex", "AGENTS.md"),
    path.join(home, ".config", "opencode", "AGENTS.md"),
    path.join(home, ".cursor", "rules", "ningx-enggteam.mdc"),
    path.join(home, ".copilot", "copilot-instructions.md"),
    path.join(home, ".gemini", "AGENTS.md"),
    path.join(home, ".codeium", "windsurf", "memories", "global_rules.md"),
  ];

  const sentinel = "ui-14-glassmorphism";

  process.stdout.write("status (before)\n");
  const before = await installer.status("smoke");
  check("not installed", before.installed === false);
  check("git found", before.gitFound === true);
  check("harness list is populated", before.harnesses.length === 7);
  check("nothing wired yet", before.harnesses.every((h) => h.wired === false && h.skills === 0));

  process.stdout.write("\ninstall\n");
  const install = await installer.run("install", log);
  check("install returned ok", install.ok === true);
  check("source cloned", fs.existsSync(path.join(source, ".git")));
  check("state written", fs.existsSync(path.join(root, "state.json")));
  check("32 skills in source", fs.readdirSync(path.join(source, "skills")).filter((n) => fs.existsSync(path.join(source, "skills", n, "SKILL.md"))).length === 32);
  check("24 ui skills present",
    fs.readdirSync(path.join(source, "skills")).filter((n) => n.startsWith("ui-")).length === 24);

  for (const [label, dir] of expectedSkillDirs) {
    check(`${label} skills copied (${sentinel})`, fs.existsSync(path.join(dir, sentinel, "SKILL.md")));
    check(`${label} skills complete (32)`,
      fs.existsSync(dir) && fs.readdirSync(dir).filter((n) => fs.existsSync(path.join(dir, n, "SKILL.md"))).length === 32);
  }
  for (const file of expectedRuleFiles) {
    check(`rule block written: ${path.relative(home, file)}`, hasBlock(file));
    check(`rule block has keyword map: ${path.relative(home, file)}`, read(file).includes("Keyword") || read(file).includes("keyword") || read(file).includes("glassmorphism"));
  }

  const state = JSON.parse(read(path.join(root, "state.json")) || "{}");
  check("state records wiring manifest", Boolean(state.wiring && state.wiring.skills && state.wiring.skills.length === 32));
  check("state records 7 wired harnesses", Boolean(state.wiring && state.wiring.harnesses && state.wiring.harnesses.length === 7));

  const after = await installer.status("smoke");
  check("status reports installed", after.installed === true);
  check("version read from VERSION", typeof after.version === "string" && after.version.length > 0);
  check("commit recorded", typeof after.commit === "string" && after.commit.length === 40);
  check("status reports all 7 harnesses wired", after.harnesses.filter((h) => h.wired).length === 7);
  check("status reports 32 skills per harness", after.harnesses.filter((h) => h.wired && h.skills === 32).length === 7);

  process.stdout.write("\nupdate\n");
  const update = await installer.run("update", log);
  check("update returned ok", update.ok === true);
  check("still installed after update", (await installer.status("smoke")).installed === true);
  check("skills still wired after update", fs.existsSync(path.join(home, ".claude", "skills", sentinel, "SKILL.md")));
  check("rule block still present after update", hasBlock(expectedRuleFiles[0]));

  process.stdout.write("\nreinstall\n");
  const reinstall = await installer.run("reinstall", log);
  check("reinstall returned ok", reinstall.ok === true);
  check("source back after reinstall", fs.existsSync(path.join(source, "AGENTS.md")));
  check("skills wired after reinstall", fs.existsSync(path.join(home, ".agents", "skills", sentinel, "SKILL.md")));

  process.stdout.write("\nuninstall\n");
  const uninstall = await installer.run("uninstall", log);
  check("uninstall returned ok", uninstall.ok === true);
  check("source removed", !fs.existsSync(source));
  check("state removed", !fs.existsSync(path.join(root, "state.json")));
  check("status reports not installed", (await installer.status("smoke")).installed === false);
  for (const [label, dir] of expectedSkillDirs) {
    check(`${label} skills removed`, !fs.existsSync(path.join(dir, sentinel)));
  }
  for (const file of expectedRuleFiles) {
    check(`rule block removed: ${path.relative(home, file)}`, !hasBlock(file));
  }
  check("cursor rule file removed", !fs.existsSync(path.join(home, ".cursor", "rules", "ningx-enggteam.mdc")));
  check("status reports 0 wired after uninstall", (await installer.status("smoke")).harnesses.every((h) => !h.wired));

  process.stdout.write(`\nlog lines captured: ${lines.length}\n`);
  process.stdout.write(failures ? "\nSMOKE FAILED\n" : "\nSMOKE PASSED\n");
})().catch((error) => {
  process.stderr.write(`SMOKE CRASHED: ${error && error.stack ? error.stack : String(error)}\n`);
  process.exit(1);
});
