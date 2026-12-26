---
name: keyword-triggers
alwaysApply: true
description: Keyword-to-skill routing. Any keyword in the user prompt loads the matching SKILL.md before the first line of code. Applies to every prompt that builds or changes a web project.
---

# Keyword Trigger Rules

The prompt's own words pick the skill. One hit is enough. No guessing, no "related" skill, no waiting to be asked.

## R1 — A keyword match is a mandatory load

Before the first line of code, scan the user's prompt against the tables below. If any keyword — or a plural or derivative of it (`glassmorphism` -> `glassmorphic`, `neumorphism` -> `neumorphic`, `pagination` -> `paginated`, `glass-ui` -> `glass ui` -> `glassui`) — appears, **load that `SKILL.md` in the same turn**. Not optional. Not deferred to "later if needed".

The machine-readable source is `references/keyword-triggers.json` (generated map, `v2.0.0`). Claude Code also injects the matching paths on every prompt through `hooks/keyword-trigger.py`.

## R2 — Web words load the baseline

Any of these in the prompt means it is a web build — and any `ui-*` match below also implies it:

`website` · `websites` · `web site` · `web sites` · `site` · `sites` · `web` · `webpage`

`webpages` · `web page` · `web pages` · `web app` · `web apps` · `webapp` · `webapps` · `web application`

`web applications` · `landing page` · `landing pages` · `landing` · `homepage` · `home page` · `home pages` · `front page`

`frontend` · `front-end` · `front end` · `client side` · `client-side` · `ui` · `ux` · `ui/ux`

`user interface` · `web design` · `webdesign` · `web dev` · `web development` · `dashboard` · `dashboards` · `admin panel`

`admin dashboard` · `control panel` · `portfolio` · `portfolios` · `portfolio site` · `personal website` · `personal site` · `pricing page`

`pricing` · `marketing site` · `marketing page` · `product page` · `saas` · `saas page` · `saas site` · `hero section`

`hero` · `one pager` · `one-pager` · `coming soon page` · `waitlist page` · `blog page` · `docs site` · `documentation site`

`ecommerce site` · `e-commerce site` · `business website` · `company website` · `startup website` · `storefront` · `make a website` · `make me a website`

`build a website` · `build me a website` · `build a site` · `make a site` · `website banao` · `website bana` · `site banao` · `site bana`

`landing page banao` · `ui banao` · `design banao` · `web ui` · `web interface` · `screen` · `pages` · `app`

`apps`

Load: `skills/responsive-layout/SKILL.md`, `skills/accessibility-wcag/SKILL.md`, `skills/web-performance/SKILL.md`, `skills/anti-slop-review/SKILL.md`, `skills/design-system-tokens/SKILL.md`.

The page still names a UI type from `DESIGN-LAW.md`. If no style keyword matched, run `/pick-ui-type` or name one and say why in one sentence.

## R3 — A style keyword loads that exact UI type

| Keywords (any match) | Load |
|---|---|
| terminal ui, terminal style, terminal-cli, cli ui, cli style, text-only, text only, ycombinator, hacker news style, news list, changelog page, docs index, monospace list, raw html list, terminal website, cli website, hackernews style, console look, command line look, hacker style, developer docs look, man page look | `skills/ui-01-terminal-cli/SKILL.md` |
| wireframe, wireframes, low-fidelity, low fidelity, lo-fi, lofi, ux spec, ia proposal, stakeholder mockup, wireframe ui, wireframe website, wireframing, grey boxes, gray boxes, placeholder layout, rough layout, balsamiq style | `skills/ui-02-wireframe/SKILL.md` |
| brutalist html, brutalist website, brutalist web, brutalist, browser defaults, browser default, zero css, unstyled html, plain html, html only, berkshire hathaway style, brutalism, no css, html-only, striped html, old school html, 1995 website | `skills/ui-03-brutalist-html/SKILL.md` |
| pure flat, flat design, flat ui, flat website, no gradients, no shadows, flat colors, mailchimp style, flat color, no gradient, flat colours, flat colour, flat illustration, solid colors, 2d flat, minimal shadow | `skills/ui-04-pure-flat/SKILL.md` |
| swiss grid, swiss-grid, swiss style, swiss design, swiss, minimalist, minimalist ui, minimal ui, minimal website, aesop style, international typographic, minimalism, minimal design, grid based, grid-based, editorial grid, clean minimal | `skills/ui-05-swiss-grid/SKILL.md` |
| editorial, editorial ui, editorial design, editorial website, typographic, typographic ui, magazine, magazine layout, newspaper layout, long-form, longform, news site, publication, bloomberg style, typography, typography led, magazine website, newspaper style, long form, news website, article layout, blog layout, story layout, serif editorial | `skills/ui-06-editorial-typographic/SKILL.md` |
| line art, line-art, lineart, hand drawn, hand-drawn, handdrawn, doodle, doodle ui, illustrated ui, illustration ui, sketch style, notion style, notion-like, doodle art, sketchy, sketch, notion, handwritten, hand writing, scribble, whiteboard style, playful illustration, outline illustration | `skills/ui-07-line-art-handdrawn/SKILL.md` |
| neobrutalism, neobrutalist, neo-brutalism, neo brutalism, neo-brutalist, neubrutalism, hard shadow, hard shadows, offset shadow, offset shadows, thick borders, gumroad style, neobrutalism ui, neo brutal, thick border, thick black border, brutalist cards, bold borders, sticker style, raw bold | `skills/ui-08-neobrutalism/SKILL.md` |
| masonry, masonry grid, masonry layout, card masonry, card grid, card-based, card based, pinterest style, pinterest-like, image feed, inspiration board, masonry feed, cards layout, card feed, pinterest, image grid, gallery grid, moodboard, mood board, photo grid, gallery wall | `skills/ui-09-card-masonry/SKILL.md` |
| bento, bento grid, bento-box, bento box, bento layout, bento ui, bento cards, asymmetric grid, feature grid, linear style, apple bento, bento website, bento landing, feature tiles, feature cards grid, tile grid, tiles layout, modular grid, dashboard grid, widget grid | `skills/ui-10-bento-grid/SKILL.md` |
| material design, material ui, material 3, material you, material-style, elevated cards, elevated 2d, elevation scale, google design, m3 design, material, m3, elevation, google material, android style, ripple effect, fab, floating action button, card elevation, shadow depth | `skills/ui-11-material-elevated/SKILL.md` |
| layered dark, dark mode, dark ui, dark theme, dark website, dark dashboard, dark landing, dark saas, dark console, vercel style, vercel, black ui, midnight ui, night mode, dark landing page, dark site, dark design, dark interface | `skills/ui-12-layered-dark/SKILL.md` |
| aurora, aurora gradient, aurora background, aurora ui, mesh gradient, mesh-gradient, gradient mesh, gradient background, mesh background, mesh ui, soft gradient, glow gradient, stripe style, blurred gradient, colorful gradient, vibrant gradient, stripe-like, gradient hero, ambient gradient, glow, glowing orbs, blob background | `skills/ui-13-aurora-mesh-gradient/SKILL.md` |
| glassmorphism, glassmorphic, glassmorphism ui, glassmorphism website, glass morphism, glass ui, glass-ui, glass card, glass cards, glass panel, glass effect, frosted glass, frosted glass ui, backdrop blur, translucent ui, liquid glass, apple glass, glassmorph, frosted, backdrop-blur, translucent, glass look, glass style, glass design, glass website, glass landing, glass navbar | `skills/ui-14-glassmorphism/SKILL.md` |
| neumorphism, neumorphic, neomorphic, neumorphism ui, soft ui, soft-ui, soft ui design, extruded ui, soft shadows ui, neumorphism.io, neomorph, soft shadows, pressed in, debossed, embossed ui, clay buttons, soft plastic ui | `skills/ui-15-neumorphism/SKILL.md` |
| retro y2k, y2k, y2k aesthetic, y2k ui, glossy chrome, chrome text, pixel type, 90s web, 90s website, 2000s website, poolsuite style, retro ui, retro website, glossy ui, retro, chrome, pixel font, 2000s, vaporwave, frutiger aero, aqua style, old internet, geocities, winamp, early web, web 1.0, web1.0, glossy buttons, bevel, beveled | `skills/ui-16-retro-y2k/SKILL.md` |
| claymorphism, claymorphic, claymorphism ui, clay ui, clay 3d, clay style, inflated 3d, soft 3d, pastel 3d, pitch style, claymorph, clay design, clay, puffy, squishy, rounded 3d, cute 3d, clay icons, blobby | `skills/ui-17-claymorphism/SKILL.md` |
| skeuomorphism, skeuomorphic, skeuomorphism ui, skeuomorphic ui, realistic textures, leather texture, hardware ui, teenage engineering style, tactile ui, physical material ui, skeuomorph, realistic, photorealistic ui, knobs and dials, dial, knob, metallic, brushed metal, stitched leather, paper texture, analog, vinyl | `skills/ui-18-skeuomorphism/SKILL.md` |
| isometric, isometric ui, isometric website, isometric illustration, isometric design, isometric landing, 2.5d, faux 3d, iso grid, isometric art, 2.5d ui, iso art, iso illustration, isometric hero, diorama, 3d illustration | `skills/ui-19-isometric/SKILL.md` |
| parallax, parallax scrolling, parallax website, parallax scroll, parallax ui, scroll parallax, layered scroll, depth scroll, firewatch style, scrolling layers, multi layer scroll, multi-layer scroll, depth effect, scroll depth, mountain parallax | `skills/ui-20-parallax/SKILL.md` |
| scrollytelling, scroll storytelling, scrolly, kinetic typography, kinetic text, kinetic type, scroll narrative, scroll-driven story, scroll driven story, pudding style, data story, kinetic, scroll animation story, animated story, text reveal, word reveal, text animation, moving text, animated headline | `skills/ui-21-scrollytelling-kinetic/SKILL.md` |
| embedded 3d, 3d model, 3d models, 3d hero, 3d product, three.js, threejs, three js, spline, spline.design, glb, gltf, product configurator, model viewer, react three fiber, r3f, 3d viewer, 3d object, interactive 3d, 3d website, 3d product viewer, web 3d, 3d scene | `skills/ui-22-embedded-3d/SKILL.md` |
| webgl, webgl shader, shader, shaders, fragment shader, glsl, raymarch, raymarching, displacement shader, fluid shader, grain shader, lusion style, creative webgl, shader website, shader background, vertex shader, noise shader, canvas shader, three.js shader, pixel shader, particles, particle background, gpu, fragment | `skills/ui-23-webgl-shader/SKILL.md` |
| webxr, web xr, spatial web, spatial ui, 3d interactive, full 3d, navigable scene, vr website, vr experience, ar experience, bruno simon style, immersive 3d website, immersive website, vr, ar, web vr, 3d world, 3d room, walkable 3d, metaverse, spatial design, xr | `skills/ui-24-spatial-webxr/SKILL.md` |

## R4 — A craft keyword loads that craft skill

| Keywords (any match) | Load |
|---|---|
| design tokens, design token, token system, token layer, semantic tokens, css variables, css custom properties, color tokens, spacing scale, theme tokens, design system, dark mode tokens, tokens, css vars, colour tokens, component tokens, style guide, theme system, theming, css architecture | `skills/design-system-tokens/SKILL.md` |
| accessibility, a11y, wcag, wcag 2.2, screen reader, screen readers, keyboard navigation, keyboard accessible, focus visible, focus-visible, aria, alt text, contrast ratio, color contrast, accessible design, wcag 2.1, keyboard access, aria label, colour contrast, accessible, accessible website, wcag aa, wcag aaa, tab order, sr-only, reduced motion, prefers-reduced-motion, keyboard only, voiceover, screenreader | `skills/accessibility-wcag/SKILL.md` |
| web performance, performance, core web vitals, web vitals, lcp, cls, inp, lighthouse, page speed, pagespeed, site speed, loading speed, slow page, slow website, bundle size, render blocking, font loading, cwv, tbt, ttfb, slow site, optimize website, optimise website, speed up website, page load, page speed score, seo performance, js bundle, image optimization | `skills/web-performance/SKILL.md` |
| responsive, responsive design, responsive layout, mobile layout, mobile friendly, mobile responsive, fits on mobile, breakpoints, container queries, container query, clamp(), fluid typography, adaptive layout, media queries, responsive website, breakpoint, media query, tablet layout, desktop mobile, adjusts to screen, works on mobile, mobile view, grid layout, layout system | `skills/responsive-layout/SKILL.md` |
| frontend architecture, front-end architecture, project structure, folder structure, file structure, app structure, state management, component architecture, code splitting, data fetching, frontend structure, component library, react architecture, next.js structure, vue structure, monorepo, routing structure, hooks pattern, clean architecture frontend | `skills/frontend-architecture/SKILL.md` |
| backend, back-end, backend architecture, api design, rest api, endpoint, endpoints, database schema, migrations, pagination, authorization, request validation, server architecture, api auth, backend api, rest endpoint, api endpoint, database design, schema design, migration, validation, server side, server-side, crud, webhook, authentication, auth flow, jwt, session handling, rate limit, caching, sql, postgres, supabase, prisma, orm | `skills/backend-architecture/SKILL.md` |
| anti-slop, anti slop, slop, design review, ui audit, design audit, quality audit, generic ai design, ai slop, review the page, audit the page, audit page, critique the design, antislop, critique the page, page review, design critique, ui review, website review, quality check, audit website, review my website, review my ui, is this good | `skills/anti-slop-review/SKILL.md` |
| 60fps, 60 fps, 60-fps, 60fps website, build in 60fps, jank, janky, janky scroll, layout thrashing, dropped frames, frame drops, frame drop, animation performance, scroll performance, smooth animation, smooth animations, buttery smooth animation, gpu compositing, sixty fps, fps, janky animation, layout thrash, frame rate, frame pacing, smooth scroll, smooth scrolling, buttery smooth, gpu acceleration, laggy animation, laggy scroll, choppy scroll, choppy animation, stutter, stuttering, lag, performance animation, motion performance, 60 hz, 120hz, 120 hz, will-change, compositor | `skills/sixty-fps-web-motion/SKILL.md` |

**60 FPS is absolute.** Any of `60fps`, `60 fps`, `60-fps`, `build in 60fps`, `smooth scroll`, `jank`, `janky`, `laggy animation`, `choppy scroll`, `dropped frames` loads `skills/sixty-fps-web-motion/SKILL.md` immediately. Before reporting done, run `python3 skills/sixty-fps-web-motion/scripts/audit_60fps.py <target>` and fix every `ERROR`.

## R5 — Multiple matches load multiple skills; the type cap still holds

A prompt may match several skills ("glassmorphism dashboard with 60fps animations" loads `ui-14-glassmorphism`, `sixty-fps-web-motion`, `web-performance` and the baseline). Load every match. At most **two** UI types per page — if three style keywords appear, pick the two the brief actually needs and say why.

## R6 — No keyword, no silent guess

If the prompt builds web UI and no style keyword matches, the build still needs a named UI type. Name one with a reason, or run `/pick-ui-type`. Never build an untyped page.

