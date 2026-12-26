#!/usr/bin/env python3
"""
Static 60 FPS Performance Auditor for Web Projects.
Scans HTML, CSS, JS, JSX, TSX, Vue, and Svelte files for common frame-drop
antipatterns (layout thrashing, paint-heavy transitions, scrolling backdrop
blur, non-passive scroll listeners, global will-change).

Usage:
    python3 scripts/audit_60fps.py <path-to-file-or-directory>
"""

import os
import re
import sys

EXTENSIONS = {".html", ".htm", ".css", ".scss", ".js", ".mjs", ".ts", ".jsx", ".tsx", ".vue", ".svelte"}
SKIP_DIRS = {"node_modules", ".git", "dist", "build", ".next", ".nuxt", "__pycache__", ".venv", "venv"}

# (severity, rule_id, regex, message)
RULES = [
    (
        "ERROR",
        "GLOBAL_WILL_CHANGE",
        re.compile(r"\*\s*\{[^}]*will-change\s*:", re.IGNORECASE | re.DOTALL),
        "Avoid global `* { will-change: ... }`; it explodes GPU VRAM usage. Apply will-change only to actively animating elements.",
    ),
    (
        "ERROR",
        "LAYOUT_TRANSITION",
        re.compile(r"transition(?:-property)?\s*:[^;\n]*\b(top|left|right|bottom|width|height|margin|padding|font-size)\b", re.IGNORECASE),
        "Animating layout properties triggers Layout+Paint every frame. Replace with `transform` (`translate3d`, `scale`) and `opacity`.",
    ),
    (
        "WARNING",
        "TRANSITION_ALL",
        re.compile(r"(transition\s*:\s*all\b|\btransition-all\b)", re.IGNORECASE),
        "`transition: all` / `transition-all` inspects every property. Narrow to `transition: transform, opacity`.",
    ),
    (
        "ERROR",
        "BLUR_TRANSITION",
        re.compile(r"transition(?:-property)?\s*:[^;\n]*\bfilter\b", re.IGNORECASE),
        "Animating `filter: blur()` on scroll/hover forces expensive per-frame rasterization. Use `opacity` + `translate3d` + `scale`.",
    ),
    (
        "ERROR",
        "CLIP_PATH_TRANSITION",
        re.compile(r"transition(?:-property)?\s*:[^;\n]*\bclip-path\b", re.IGNORECASE),
        "Animating `clip-path` triggers main-thread repaint. Use an `overflow: hidden` wrapper with GPU `translate3d` instead.",
    ),
    (
        "WARNING",
        "NON_PASSIVE_SCROLL",
        re.compile(r"addEventListener\(\s*['\"]scroll['\"]\s*,", re.IGNORECASE),
        "Scroll listener missing `{ passive: true }`. Pass `{ passive: true }` and throttle work with `requestAnimationFrame`.",
    ),
    (
        "ERROR",
        "SCROLL_REFLOW",
        re.compile(r"addEventListener\(\s*['\"]scroll['\"][^;{}]*\{[^}]{0,600}(getBoundingClientRect|offsetTop|offsetHeight|getComputedStyle)", re.IGNORECASE | re.DOTALL),
        "Per-element layout read inside a scroll listener causes layout thrashing. Replace with `IntersectionObserver`.",
    ),
    (
        "WARNING",
        "EXCESSIVE_BACKDROP_FILTER",
        re.compile(r"backdrop-filter\s*:\s*blur\(", re.IGNORECASE),
        "Verify `backdrop-filter: blur(...)` is used ONLY on fixed navbar/modal overlays, never on scrolling cards or tiles.",
    ),
]


def collect_files(target):
    if os.path.isfile(target):
        return [target]
    found = []
    for root, dirs, files in os.walk(target):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for fname in sorted(files):
            if os.path.splitext(fname)[1].lower() in EXTENSIONS:
                found.append(os.path.join(root, fname))
    return found


def strip_comments_preserve_lines(text):
    def repl(m):
        return "".join("\n" if c == "\n" else " " for c in m.group(0))
    text = re.sub(r"/\*[\s\S]*?\*/", repl, text)
    text = re.sub(r"<!--[\s\S]*?-->", repl, text)
    return text


def audit_file(path):
    findings = []
    try:
        with open(path, "r", encoding="utf-8", errors="ignore") as f:
            raw = f.read()
    except OSError as exc:
        return [("ERROR", "READ_FAIL", path, 0, str(exc))]

    cleaned = strip_comments_preserve_lines(raw)

    for severity, rule_id, pattern, msg in RULES:
        for match in pattern.finditer(cleaned):
            if rule_id == "NON_PASSIVE_SCROLL":
                window = cleaned[match.start(): match.start() + 650]
                if re.search(r"passive\s*:\s*true", window):
                    continue
            if rule_id == "EXCESSIVE_BACKDROP_FILTER":
                line_start = cleaned.rfind("\n", 0, match.start()) + 1
                ctx = cleaned[max(0, line_start - 140): match.end() + 40].lower()
                if any(k in ctx for k in ("nav", "header", "modal", "dialog", "backdrop", "drawer", "sheet", "topbar")):
                    continue
            line_no = cleaned.count("\n", 0, match.start()) + 1
            findings.append((severity, rule_id, path, line_no, msg))

    return findings


def main():
    if len(sys.argv) < 2:
        print("Usage: python3 scripts/audit_60fps.py <file-or-directory>")
        sys.exit(2)

    target = sys.argv[1]
    if not os.path.exists(target):
        print(f"Path not found: {target}")
        sys.exit(2)

    files = collect_files(target)
    if not files:
        print(f"No supported frontend files found under: {target}")
        sys.exit(0)

    errors = 0
    warnings = 0
    for path in files:
        for severity, rule_id, fpath, line_no, msg in audit_file(path):
            print(f"{severity:7s} {rule_id:25s} {fpath}:{line_no} - {msg}")
            if severity == "ERROR":
                errors += 1
            else:
                warnings += 1

    print(f"\nScanned {len(files)} file(s): {errors} error(s), {warnings} warning(s).")
    sys.exit(1 if errors > 0 else 0)


if __name__ == "__main__":
    main()
