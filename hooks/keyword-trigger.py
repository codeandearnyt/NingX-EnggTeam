#!/usr/bin/env python3
"""
NingX-EnggTeam keyword trigger — UserPromptSubmit hook.

Made by Nitin Sharma.

Reads the user's prompt, matches it against references/keyword-triggers.json,
and injects the exact SKILL.md paths the prompt named. The model does not have
to remember the catalogue: the prompt's own words select the skills.

Claude Code passes a JSON payload on stdin with a "prompt" field. Plain text on
stdin is accepted too. No network, no writes, exits 0 always — a hook bug must
never break a session.
"""

from __future__ import annotations

import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
TRIGGERS_PATH = os.path.join(HERE, "..", "references", "keyword-triggers.json")

MAX_SKILLS = 8
MAX_KEYWORDS_SHOWN = 5


def load_map():
    with open(TRIGGERS_PATH, "r", encoding="utf-8") as fh:
        return json.load(fh)


def read_prompt() -> str:
    raw = sys.stdin.read()
    if not raw.strip():
        return ""
    try:
        payload = json.loads(raw)
    except ValueError:
        return raw
    if isinstance(payload, dict):
        for key in ("prompt", "user_prompt", "message", "text"):
            value = payload.get(key)
            if isinstance(value, str):
                return value
        return ""
    return ""


def keyword_regex(keyword: str):
    keyword = keyword.strip().lower()
    parts = re.split(r"[\s_-]+", keyword)
    body = r"[\s_-]+".join(re.escape(p) for p in parts if p)
    if not body:
        return None
    if re.match(r"[a-z0-9]", keyword):
        body = r"\b" + body
    if re.search(r"[a-z0-9]$", keyword):
        body = body + r"\b"
    return re.compile(body, re.IGNORECASE)


def matched_keywords(prompt: str, keywords):
    hits = []
    for kw in keywords:
        pattern = keyword_regex(kw)
        if pattern is None:
            continue
        if pattern.search(prompt) and kw not in hits:
            hits.append(kw)
    return hits


def main() -> int:
    prompt = read_prompt()
    if not prompt.strip():
        return 0

    data = load_map()
    skill_hits = []
    for entry in data.get("skills", []):
        hits = matched_keywords(prompt, entry.get("keywords", []))
        if hits:
            skill_hits.append((entry, hits))

    baseline = data.get("baseline", {})
    baseline_hits = matched_keywords(prompt, baseline.get("keywords", []))

    if not skill_hits and not baseline_hits:
        return 0

    shown = skill_hits[:MAX_SKILLS]
    overflow = len(skill_hits) - len(shown)

    lines = [
        "",
        "NINGX KEYWORD TRIGGER — the prompt names these skills. Load each SKILL.md before writing code.",
    ]
    for entry, hits in shown:
        shown_hits = ", ".join(hits[:MAX_KEYWORDS_SHOWN])
        more = "" if len(hits) <= MAX_KEYWORDS_SHOWN else ", ..."
        layer = entry.get("layer", "skill")
        lines.append(
            f"  - {entry['name']} ({layer}) -> {entry['path']}  [matched: {shown_hits}{more}]"
        )
    if overflow > 0:
        lines.append(f"  - ...and {overflow} more match(es); full map: references/keyword-triggers.json")

    if baseline_hits:
        shown_hits = ", ".join(baseline_hits[:MAX_KEYWORDS_SHOWN])
        more = "" if len(baseline_hits) <= MAX_KEYWORDS_SHOWN else ", ..."
        paths = ", ".join(baseline.get("skills", []))
        lines.append(
            f"  - {baseline.get('label', 'Web baseline')} -> load {paths}  [matched: {shown_hits}{more}]"
        )
        has_ui_type = any(e.get("layer") == "ui-type" for e, _ in skill_hits)
        if not has_ui_type:
            lines.append(
                "  - No ui-* type keyword matched. Name a UI type from references/ui-types.md (or /pick-ui-type) before building."
            )
    if any(e.get("layer") == "ui-type" for e, _ in skill_hits):
        lines.append("  - Write the ui-type comment at the top of the page. Two types maximum.")
    lines.append("")

    sys.stdout.write("\n".join(lines))
    sys.stdout.flush()
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:  # never break the session
        sys.stderr.write(f"keyword-trigger: {exc}\n")
        sys.exit(0)
