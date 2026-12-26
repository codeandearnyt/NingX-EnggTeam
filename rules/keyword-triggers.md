---
name: keyword-triggers
alwaysApply: true
description: Keyword-to-skill routing. Any keyword in the user prompt loads the matching SKILL.md before the first line of code. Applies to every prompt that builds or changes a web project.
---

# Keyword Trigger Rules

The prompt's own words pick the skill. No guessing, no "related" skill, no waiting to be asked.

## R1 — A keyword match is a mandatory load

Before the first line of code, scan the user's prompt against the tables below. If a keyword matches, **load that `SKILL.md` in the same turn**. Not optional. Not deferred to "later if needed".

The machine-readable source is `references/keyword-triggers.json`. Claude Code also injects the matching paths on every prompt through `hooks/keyword-trigger.py`.

## R2 — Web words load the baseline

Any of these in the prompt means it is a web build:

`website`, `web site`, `web app`, `webapp`, `landing page`, `web page`, `frontend`, `ui`, `ux`, `dashboard`, `portfolio`, `pricing page`, `web design`, `marketing site`, `saas page`, `homepage`, `hero section`, `make a website`, `build a site`

Load: `skills/responsive-layout/SKILL.md`, `skills/accessibility-wcag/SKILL.md`, `skills/web-performance/SKILL.md`, `skills/anti-slop-review/SKILL.md`.

The page still names a UI type from `DESIGN-LAW.md`. If no style keyword matched, run `/pick-ui-type` or name one and say why in one sentence.

## R3 — A style keyword loads that exact UI type

| Keywords (any match) | Load |
|---|---|
| terminal ui, terminal style, cli ui, text-only, ycombinator, news list, changelog page | `skills/ui-01-terminal-cli/SKILL.md` |
| wireframe, low-fidelity, lo-fi, ux spec, ia proposal | `skills/ui-02-wireframe/SKILL.md` |
| brutalist html, brutalist, browser defaults, zero css, plain html | `skills/ui-03-brutalist-html/SKILL.md` |
| pure flat, flat design, flat ui, no gradients, no shadows | `skills/ui-04-pure-flat/SKILL.md` |
| swiss grid, swiss style, swiss, minimalist, minimal ui, aesop style | `skills/ui-05-swiss-grid/SKILL.md` |
| editorial, typographic, magazine, newspaper layout, long-form, publication | `skills/ui-06-editorial-typographic/SKILL.md` |
| line art, hand drawn, hand-drawn, doodle, illustration ui, notion style | `skills/ui-07-line-art-handdrawn/SKILL.md` |
| neobrutalism, neo-brutalism, neubrutalism, hard shadow, offset shadow, thick borders | `skills/ui-08-neobrutalism/SKILL.md` |
| masonry, card grid, card-based, pinterest style, image feed, inspiration board | `skills/ui-09-card-masonry/SKILL.md` |
| bento, bento grid, bento box, asymmetric grid, linear style | `skills/ui-10-bento-grid/SKILL.md` |
| material design, material ui, material 3, elevated cards, elevation scale | `skills/ui-11-material-elevated/SKILL.md` |
| layered dark, dark mode, dark ui, dark theme, dark dashboard, vercel style | `skills/ui-12-layered-dark/SKILL.md` |
| aurora, aurora gradient, mesh gradient, gradient mesh, glow gradient, stripe style | `skills/ui-13-aurora-mesh-gradient/SKILL.md` |
| glassmorphism, glassmorphic, glass ui, frosted glass, glass card, backdrop blur, translucent ui, liquid glass, apple glass | `skills/ui-14-glassmorphism/SKILL.md` |
| neumorphism, neumorphic, soft ui, extruded ui, soft shadows ui | `skills/ui-15-neumorphism/SKILL.md` |
| retro y2k, y2k, glossy chrome, chrome text, pixel type, 90s website, retro ui, retro | `skills/ui-16-retro-y2k/SKILL.md` |
| claymorphism, claymorphic, clay ui, inflated 3d, soft 3d, pastel 3d | `skills/ui-17-claymorphism/SKILL.md` |
| skeuomorphism, skeuomorphic, realistic textures, hardware ui, tactile ui | `skills/ui-18-skeuomorphism/SKILL.md` |
| isometric, isometric ui, 2.5d, faux 3d, iso grid | `skills/ui-19-isometric/SKILL.md` |
| parallax, parallax scrolling, layered scroll, depth scroll, firewatch style | `skills/ui-20-parallax/SKILL.md` |
| scrollytelling, scroll storytelling, kinetic typography, kinetic text, scroll narrative | `skills/ui-21-scrollytelling-kinetic/SKILL.md` |
| embedded 3d, 3d model, three.js, threejs, spline, glb, gltf, product configurator | `skills/ui-22-embedded-3d/SKILL.md` |
| webgl, shader, fragment shader, glsl, raymarch, grain shader, fluid shader, lusion style | `skills/ui-23-webgl-shader/SKILL.md` |
| webxr, spatial web, spatial ui, 3d interactive, full 3d, vr website, ar experience | `skills/ui-24-spatial-webxr/SKILL.md` |

## R4 — A craft keyword loads that craft skill

| Keywords (any match) | Load |
|---|---|
| design tokens, design token, token system, css variables, css custom properties, color tokens, theme tokens, design system | `skills/design-system-tokens/SKILL.md` |
| accessibility, a11y, wcag, screen reader, keyboard navigation, focus-visible, aria, alt text, contrast ratio | `skills/accessibility-wcag/SKILL.md` |
| web performance, performance, core web vitals, lcp, cls, inp, lighthouse, page speed, slow page, bundle size, render blocking | `skills/web-performance/SKILL.md` |
| responsive, responsive design, mobile layout, breakpoints, container queries, clamp(), fluid typography | `skills/responsive-layout/SKILL.md` |
| frontend architecture, project structure, folder structure, state management, component architecture, data fetching | `skills/frontend-architecture/SKILL.md` |
| backend, api design, rest api, endpoint, endpoints, database schema, migrations, pagination, authorization | `skills/backend-architecture/SKILL.md` |
| anti-slop, slop, design review, ui audit, design audit, review the page, audit the page | `skills/anti-slop-review/SKILL.md` |
| 60fps, 60 fps, 60-fps, build in 60fps, jank, janky scroll, layout thrashing, dropped frames, animation performance, scroll performance | `skills/sixty-fps-web-motion/SKILL.md` |

**60 FPS is absolute.** Any of `60fps`, `60 fps`, `60-fps`, `build in 60fps` loads `skills/sixty-fps-web-motion/SKILL.md` immediately. Before reporting done, run `python3 skills/sixty-fps-web-motion/scripts/audit_60fps.py <target>` and fix every `ERROR`.

## R5 — Multiple matches load multiple skills; the type cap still holds

A prompt may match several skills ("glassmorphism dashboard with 60fps animations" loads `ui-14-glassmorphism`, `sixty-fps-web-motion`, and the baseline). Load each match. At most **two** UI types per page — if three style keywords appear, pick the two the brief actually needs and say why.

## R6 — No keyword, no silent guess

If the prompt builds web UI and no style keyword matches, the build still needs a named UI type. Name one with a reason, or run `/pick-ui-type`. Never build an untyped page.
