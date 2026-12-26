#!/usr/bin/env python3
"""
NingX-EnggTeam keyword trigger — UserPromptSubmit hook.

Made by Nitin Sharma.

Reads the user's prompt, matches it against references/keyword-triggers.json,
and injects the exact SKILL.md paths the prompt named. The model does not have
to remember the catalogue: the prompt's own words select the skills.

Matching is deliberately generous — exact phrases, separator-tolerant forms
(`glass-ui` == `glass ui` == `glassui`), plural and derivative forms
(`glassmorphism` -> `glassmorphic`, `neumorphism` -> `neumorphic`,
`pagination` -> `paginated`), and every keyword list in the map. One hit is
enough to load the skill; several hits load all of them.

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

MAX_SKILLS = 64
MAX_KEYWORDS_SHOWN = 6

# Derivative endings appended to a stem so `glassmorphism` also catches
# `glassmorphic`, `neumorphism` catches `neumorphic`, `minimalist` catches
# `minimalism`, `pagination` catches `paginated`, and so on.
DERIVATIONS = r"(?:s|es|e|ed|ing|ism|ist|istic|istics|ic|ical|ically|ity|ities|ization|izations|ly|y)?"
STRIP_SUFFIXES = ("ization", "izations", "istic", "istics", "ism", "ical", "ing", "ity", "ist", "ed", "es", "al", "ic", "ly", "y", "s")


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


def normalize(text: str) -> str:
    text = text.lower()
    text = re.sub(r"[-_/]+", " ", text)
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def phrase_pattern(keyword: str):
    """Regex for the keyword itself: separators optional between words."""
    parts = [p for p in keyword.split(" ") if p]
    if not parts:
        return None
    body = r"[\s]*".join(re.escape(p) for p in parts)
    if re.match(r"[a-z0-9]", parts[0]):
        body = r"(?<![a-z0-9])" + body
    if re.search(r"[a-z0-9]$", parts[-1]):
        body = body + r"(?![a-z0-9])"
    return re.compile(body, re.IGNORECASE)


def stem_pattern(keyword: str):
    """Stem match for a single word: glassmorphism -> glassmorph.*, etc."""
    if not re.fullmatch(r"[a-z0-9]+", keyword) or len(keyword) < 5:
        return None
    stem = keyword
    for suffix in STRIP_SUFFIXES:
        if keyword.endswith(suffix) and len(keyword) - len(suffix) >= 4:
            stem = keyword[: -len(suffix)]
            break
    if stem == keyword:
        # Consonant + plural / -ing / -ed forms only.
        return re.compile(r"(?<![a-z0-9])" + re.escape(stem) + DERIVATIONS + r"(?![a-z0-9])", re.IGNORECASE)
    return re.compile(r"(?<![a-z0-9])" + re.escape(stem) + DERIVATIONS + r"(?![a-z0-9])", re.IGNORECASE)


def compact_pattern(keyword: str):
    """No-space form: `glass ui` also matches `glassui`, `60 fps` matches `60fps`."""
    parts = [p for p in keyword.split(" ") if p]
    if len(parts) < 2:
        return None
    body = "".join(re.escape(p) for p in parts)
    return re.compile(r"(?<![a-z0-9])" + body + r"(?![a-z0-9])", re.IGNORECASE)


def build_patterns(keywords):
    patterns = []
    seen = set()
    for raw in keywords:
        kw = normalize(raw)
        if not kw or kw in seen:
            continue
        seen.add(kw)
        for pattern in (phrase_pattern(kw), stem_pattern(kw), compact_pattern(kw)):
            if pattern is not None:
                patterns.append((raw, pattern))
    return patterns


def matched_keywords(prompt: str, patterns):
    hits = []
    seen = set()
    for label, pattern in patterns:
        if label.lower() in seen:
            continue
        if pattern.search(prompt):
            seen.add(label.lower())
            hits.append(label)
    return hits


def main() -> int:
    prompt = normalize(read_prompt())
    if not prompt:
        return 0

    data = load_map()
    skill_hits = []
    for entry in data.get("skills", []):
        hits = matched_keywords(prompt, build_patterns(entry.get("keywords", [])))
        if hits:
            skill_hits.append((entry, hits))

    baseline = data.get("baseline", {})
    baseline_hits = matched_keywords(prompt, build_patterns(baseline.get("keywords", [])))

    has_ui_type = any(e.get("layer") == "ui-type" for e, _ in skill_hits)
    # A UI-type keyword means a web build even when no literal baseline word
    # was used ("make a glassmorphism page" still loads the baseline craft).
    if has_ui_type and not baseline_hits:
        baseline_hits = ["(implied by UI type)"]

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
        if not has_ui_type:
            lines.append(
                "  - No ui-* type keyword matched. Name a UI type from references/ui-types.md (or /pick-ui-type) before building."
            )
    if has_ui_type:
        lines.append("  - Write the ui-type comment at the top of the page. Two types maximum.")

    if any(e.get("name") == "sixty-fps-web-motion" for e, _ in skill_hits):
        lines.append(
            "  - 60 FPS rule is absolute: build to skills/sixty-fps-web-motion/SKILL.md and run "
            "python3 skills/sixty-fps-web-motion/scripts/audit_60fps.py <target> before reporting done."
        )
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
