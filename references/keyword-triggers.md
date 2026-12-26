# Keyword Triggers

**NingX-EnggTeam** · Made by Nitin Sharma

The prompt picks the skill. Any keyword in the user's message — a word, a plural, a derivative, a Hinglish phrase — loads the matching `SKILL.md` before the first line of code, in any harness, with or without hooks.

## Why this exists

Skill files are only useful if they get loaded. Relying on a model to remember 32 skills and notice the right one fails quietly. So every skill carries its trigger keywords in three places the agent cannot miss:

1. **The `description` frontmatter** of every `skills/*/SKILL.md` — ends with `MANDATORY KEYWORD TRIGGER - ... - <keywords>`. Harnesses with automatic skill discovery (Claude Code, Codex, Cursor, OpenCode, Antigravity, agent-skills loaders) match the prompt against this list.
2. **`rules/keyword-triggers.md`** — an always-loaded rule file with the full keyword → skill table. Harnesses without skill discovery still get the full map because they load `AGENTS.md` and `rules/`.
3. **`references/keyword-triggers.json`** — the machine map (`v2.0.0`, 89 baseline keywords + 715 skill keywords across 32 skills). The hooks and the rules file are generated from it.

## The automatic layers

| Layer | Where | What it does |
|---|---|---|
| Always-loaded rule | `rules/keyword-triggers.md` | Keyword → skill path tables in every session |
| Session start | `hooks/session-brief.py` | Prints the keyword map before the first turn (Claude Code) |
| Per prompt | `hooks/keyword-trigger.py` | Reads the prompt, matches keywords, injects the exact `SKILL.md` paths (Claude Code `UserPromptSubmit`) |
| Desktop installer | `desktop/` app | Copies all 32 skills into `~/.claude/skills`, `~/.agents/skills`, `~/.config/opencode/skills`, `~/.cursor/skills`, `~/.copilot/skills`, `~/.gemini/config/skills` and writes the keyword rules into `CLAUDE.md`, `.codex/AGENTS.md`, opencode `AGENTS.md`, `.cursor/rules/ningx-enggteam.mdc`, copilot-instructions, `.gemini/AGENTS.md`, and windsurf `global_rules.md` |

## Matching rules

- **Case-insensitive**, any language or script around the keywords (`ek website banao glassmorphism me` works).
- **Word-boundary safe** for short tokens — `ui` matches "the ui" but never "build"; `api` never matches "capital"; `app` never matches "happy".
- **Separator tolerant** — `60 fps`, `60-fps`, `60fps` are the same keyword; `glass ui`, `glass-ui`, `glassui` match each other.
- **Plural + derivative tolerant** — `glassmorphism` also catches `glassmorphic`; `neumorphism` catches `neumorphic`; `skeuomorphism` catches `skeuomorphic`; `minimalist` catches `minimalism`; `pagination` catches `paginated`; `wireframe` catches `wireframes`.
- **A UI-type match implies the web baseline** — `glassmorphism` alone loads `ui-14-glassmorphism` plus the baseline craft skills.
- **Every match loads.** No cap: three matched skills means three `SKILL.md` files loaded in the same turn. The two-UI-type-per-page budget still holds; three style keywords mean pick the two the brief needs and say why.
- **No match, no guess** — a web build with no style keyword still names a UI type (`/pick-ui-type`).

## Worked examples

| Prompt | Skills loaded |
|---|---|
| `make a website for me in glassmorphism UI` | `ui-14-glassmorphism` + web baseline |
| `ek website banao glassmorphism me` | `ui-14-glassmorphism` + web baseline |
| `glass ui card` | `ui-14-glassmorphism` + web baseline |
| `neumorphic calculator` | `ui-15-neumorphism` + web baseline |
| `make a bento landing page` | `ui-10-bento-grid` + web baseline |
| `shader background wala hero` | `ui-23-webgl-shader` + web baseline |
| `build me a 60fps landing page` | `sixty-fps-web-motion` + web baseline |
| `is site pe laggy animation hai fix karo` | `sixty-fps-web-motion` + web baseline |
| `dark mode design tokens` | `ui-12-layered-dark`, `design-system-tokens` + web baseline |
| `mera portfolio site ka accessibility check karo` | `accessibility-wcag` + web baseline |
| `fix the accessibility and LCP on my page` | `accessibility-wcag`, `web-performance` + web baseline |
| `build a REST API with pagination` | `backend-architecture` |

## The full keyword map

### Web baseline

`website`, `websites`, `web site`, `web sites`, `site`, `sites`, `web`, `webpage`, `webpages`, `web page`, `web pages`, `web app`, `web apps`, `webapp`, `webapps`, `web application`, `web applications`, `landing page`, `landing pages`, `landing`, `homepage`, `home page`, `home pages`, `front page`, `frontend`, `front-end`, `front end`, `client side`, `client-side`, `ui`, `ux`, `ui/ux`, `user interface`, `web design`, `webdesign`, `web dev`, `web development`, `dashboard`, `dashboards`, `admin panel`, `admin dashboard`, `control panel`, `portfolio`, `portfolios`, `portfolio site`, `personal website`, `personal site`, `pricing page`, `pricing`, `marketing site`, `marketing page`, `product page`, `saas`, `saas page`, `saas site`, `hero section`, `hero`, `one pager`, `one-pager`, `coming soon page`, `waitlist page`, `blog page`, `docs site`, `documentation site`, `ecommerce site`, `e-commerce site`, `business website`, `company website`, `startup website`, `storefront`, `make a website`, `make me a website`, `build a website`, `build me a website`, `build a site`, `make a site`, `website banao`, `website bana`, `site banao`, `site bana`, `landing page banao`, `ui banao`, `design banao`, `web ui`, `web interface`, `screen`, `pages`, `app`, `apps`

Loads: `skills/responsive-layout/SKILL.md`, `skills/accessibility-wcag/SKILL.md`, `skills/web-performance/SKILL.md`, `skills/anti-slop-review/SKILL.md`, `skills/design-system-tokens/SKILL.md`.

### UI types

**`ui-01-terminal-cli`** — `skills/ui-01-terminal-cli/SKILL.md`

Keywords: `terminal ui`, `terminal style`, `terminal-cli`, `cli ui`, `cli style`, `text-only`, `text only`, `ycombinator`, `hacker news style`, `news list`, `changelog page`, `docs index`, `monospace list`, `raw html list`, `terminal website`, `cli website`, `hackernews style`, `console look`, `command line look`, `hacker style`, `developer docs look`, `man page look`

**`ui-02-wireframe`** — `skills/ui-02-wireframe/SKILL.md`

Keywords: `wireframe`, `wireframes`, `low-fidelity`, `low fidelity`, `lo-fi`, `lofi`, `ux spec`, `ia proposal`, `stakeholder mockup`, `wireframe ui`, `wireframe website`, `wireframing`, `grey boxes`, `gray boxes`, `placeholder layout`, `rough layout`, `balsamiq style`

**`ui-03-brutalist-html`** — `skills/ui-03-brutalist-html/SKILL.md`

Keywords: `brutalist html`, `brutalist website`, `brutalist web`, `brutalist`, `browser defaults`, `browser default`, `zero css`, `unstyled html`, `plain html`, `html only`, `berkshire hathaway style`, `brutalism`, `no css`, `html-only`, `striped html`, `old school html`, `1995 website`

**`ui-04-pure-flat`** — `skills/ui-04-pure-flat/SKILL.md`

Keywords: `pure flat`, `flat design`, `flat ui`, `flat website`, `no gradients`, `no shadows`, `flat colors`, `mailchimp style`, `flat color`, `no gradient`, `flat colours`, `flat colour`, `flat illustration`, `solid colors`, `2d flat`, `minimal shadow`

**`ui-05-swiss-grid`** — `skills/ui-05-swiss-grid/SKILL.md`

Keywords: `swiss grid`, `swiss-grid`, `swiss style`, `swiss design`, `swiss`, `minimalist`, `minimalist ui`, `minimal ui`, `minimal website`, `aesop style`, `international typographic`, `minimalism`, `minimal design`, `grid based`, `grid-based`, `editorial grid`, `clean minimal`

**`ui-06-editorial-typographic`** — `skills/ui-06-editorial-typographic/SKILL.md`

Keywords: `editorial`, `editorial ui`, `editorial design`, `editorial website`, `typographic`, `typographic ui`, `magazine`, `magazine layout`, `newspaper layout`, `long-form`, `longform`, `news site`, `publication`, `bloomberg style`, `typography`, `typography led`, `magazine website`, `newspaper style`, `long form`, `news website`, `article layout`, `blog layout`, `story layout`, `serif editorial`

**`ui-07-line-art-handdrawn`** — `skills/ui-07-line-art-handdrawn/SKILL.md`

Keywords: `line art`, `line-art`, `lineart`, `hand drawn`, `hand-drawn`, `handdrawn`, `doodle`, `doodle ui`, `illustrated ui`, `illustration ui`, `sketch style`, `notion style`, `notion-like`, `doodle art`, `sketchy`, `sketch`, `notion`, `handwritten`, `hand writing`, `scribble`, `whiteboard style`, `playful illustration`, `outline illustration`

**`ui-08-neobrutalism`** — `skills/ui-08-neobrutalism/SKILL.md`

Keywords: `neobrutalism`, `neobrutalist`, `neo-brutalism`, `neo brutalism`, `neo-brutalist`, `neubrutalism`, `hard shadow`, `hard shadows`, `offset shadow`, `offset shadows`, `thick borders`, `gumroad style`, `neobrutalism ui`, `neo brutal`, `thick border`, `thick black border`, `brutalist cards`, `bold borders`, `sticker style`, `raw bold`

**`ui-09-card-masonry`** — `skills/ui-09-card-masonry/SKILL.md`

Keywords: `masonry`, `masonry grid`, `masonry layout`, `card masonry`, `card grid`, `card-based`, `card based`, `pinterest style`, `pinterest-like`, `image feed`, `inspiration board`, `masonry feed`, `cards layout`, `card feed`, `pinterest`, `image grid`, `gallery grid`, `moodboard`, `mood board`, `photo grid`, `gallery wall`

**`ui-10-bento-grid`** — `skills/ui-10-bento-grid/SKILL.md`

Keywords: `bento`, `bento grid`, `bento-box`, `bento box`, `bento layout`, `bento ui`, `bento cards`, `asymmetric grid`, `feature grid`, `linear style`, `apple bento`, `bento website`, `bento landing`, `feature tiles`, `feature cards grid`, `tile grid`, `tiles layout`, `modular grid`, `dashboard grid`, `widget grid`

**`ui-11-material-elevated`** — `skills/ui-11-material-elevated/SKILL.md`

Keywords: `material design`, `material ui`, `material 3`, `material you`, `material-style`, `elevated cards`, `elevated 2d`, `elevation scale`, `google design`, `m3 design`, `material`, `m3`, `elevation`, `google material`, `android style`, `ripple effect`, `fab`, `floating action button`, `card elevation`, `shadow depth`

**`ui-12-layered-dark`** — `skills/ui-12-layered-dark/SKILL.md`

Keywords: `layered dark`, `dark mode`, `dark ui`, `dark theme`, `dark website`, `dark dashboard`, `dark landing`, `dark saas`, `dark console`, `vercel style`, `vercel`, `black ui`, `midnight ui`, `night mode`, `dark landing page`, `dark site`, `dark design`, `dark interface`

**`ui-13-aurora-mesh-gradient`** — `skills/ui-13-aurora-mesh-gradient/SKILL.md`

Keywords: `aurora`, `aurora gradient`, `aurora background`, `aurora ui`, `mesh gradient`, `mesh-gradient`, `gradient mesh`, `gradient background`, `mesh background`, `mesh ui`, `soft gradient`, `glow gradient`, `stripe style`, `blurred gradient`, `colorful gradient`, `vibrant gradient`, `stripe-like`, `gradient hero`, `ambient gradient`, `glow`, `glowing orbs`, `blob background`

**`ui-14-glassmorphism`** — `skills/ui-14-glassmorphism/SKILL.md`

Keywords: `glassmorphism`, `glassmorphic`, `glassmorphism ui`, `glassmorphism website`, `glass morphism`, `glass ui`, `glass-ui`, `glass card`, `glass cards`, `glass panel`, `glass effect`, `frosted glass`, `frosted glass ui`, `backdrop blur`, `translucent ui`, `liquid glass`, `apple glass`, `glassmorph`, `frosted`, `backdrop-blur`, `translucent`, `glass look`, `glass style`, `glass design`, `glass website`, `glass landing`, `glass navbar`

**`ui-15-neumorphism`** — `skills/ui-15-neumorphism/SKILL.md`

Keywords: `neumorphism`, `neumorphic`, `neomorphic`, `neumorphism ui`, `soft ui`, `soft-ui`, `soft ui design`, `extruded ui`, `soft shadows ui`, `neumorphism.io`, `neomorph`, `soft shadows`, `pressed in`, `debossed`, `embossed ui`, `clay buttons`, `soft plastic ui`

**`ui-16-retro-y2k`** — `skills/ui-16-retro-y2k/SKILL.md`

Keywords: `retro y2k`, `y2k`, `y2k aesthetic`, `y2k ui`, `glossy chrome`, `chrome text`, `pixel type`, `90s web`, `90s website`, `2000s website`, `poolsuite style`, `retro ui`, `retro website`, `glossy ui`, `retro`, `chrome`, `pixel font`, `2000s`, `vaporwave`, `frutiger aero`, `aqua style`, `old internet`, `geocities`, `winamp`, `early web`, `web 1.0`, `web1.0`, `glossy buttons`, `bevel`, `beveled`

**`ui-17-claymorphism`** — `skills/ui-17-claymorphism/SKILL.md`

Keywords: `claymorphism`, `claymorphic`, `claymorphism ui`, `clay ui`, `clay 3d`, `clay style`, `inflated 3d`, `soft 3d`, `pastel 3d`, `pitch style`, `claymorph`, `clay design`, `clay`, `puffy`, `squishy`, `rounded 3d`, `cute 3d`, `clay icons`, `blobby`

**`ui-18-skeuomorphism`** — `skills/ui-18-skeuomorphism/SKILL.md`

Keywords: `skeuomorphism`, `skeuomorphic`, `skeuomorphism ui`, `skeuomorphic ui`, `realistic textures`, `leather texture`, `hardware ui`, `teenage engineering style`, `tactile ui`, `physical material ui`, `skeuomorph`, `realistic`, `photorealistic ui`, `knobs and dials`, `dial`, `knob`, `metallic`, `brushed metal`, `stitched leather`, `paper texture`, `analog`, `vinyl`

**`ui-19-isometric`** — `skills/ui-19-isometric/SKILL.md`

Keywords: `isometric`, `isometric ui`, `isometric website`, `isometric illustration`, `isometric design`, `isometric landing`, `2.5d`, `faux 3d`, `iso grid`, `isometric art`, `2.5d ui`, `iso art`, `iso illustration`, `isometric hero`, `diorama`, `3d illustration`

**`ui-20-parallax`** — `skills/ui-20-parallax/SKILL.md`

Keywords: `parallax`, `parallax scrolling`, `parallax website`, `parallax scroll`, `parallax ui`, `scroll parallax`, `layered scroll`, `depth scroll`, `firewatch style`, `scrolling layers`, `multi layer scroll`, `multi-layer scroll`, `depth effect`, `scroll depth`, `mountain parallax`

**`ui-21-scrollytelling-kinetic`** — `skills/ui-21-scrollytelling-kinetic/SKILL.md`

Keywords: `scrollytelling`, `scroll storytelling`, `scrolly`, `kinetic typography`, `kinetic text`, `kinetic type`, `scroll narrative`, `scroll-driven story`, `scroll driven story`, `pudding style`, `data story`, `kinetic`, `scroll animation story`, `animated story`, `text reveal`, `word reveal`, `text animation`, `moving text`, `animated headline`

**`ui-22-embedded-3d`** — `skills/ui-22-embedded-3d/SKILL.md`

Keywords: `embedded 3d`, `3d model`, `3d models`, `3d hero`, `3d product`, `three.js`, `threejs`, `three js`, `spline`, `spline.design`, `glb`, `gltf`, `product configurator`, `model viewer`, `react three fiber`, `r3f`, `3d viewer`, `3d object`, `interactive 3d`, `3d website`, `3d product viewer`, `web 3d`, `3d scene`

**`ui-23-webgl-shader`** — `skills/ui-23-webgl-shader/SKILL.md`

Keywords: `webgl`, `webgl shader`, `shader`, `shaders`, `fragment shader`, `glsl`, `raymarch`, `raymarching`, `displacement shader`, `fluid shader`, `grain shader`, `lusion style`, `creative webgl`, `shader website`, `shader background`, `vertex shader`, `noise shader`, `canvas shader`, `three.js shader`, `pixel shader`, `particles`, `particle background`, `gpu`, `fragment`

**`ui-24-spatial-webxr`** — `skills/ui-24-spatial-webxr/SKILL.md`

Keywords: `webxr`, `web xr`, `spatial web`, `spatial ui`, `3d interactive`, `full 3d`, `navigable scene`, `vr website`, `vr experience`, `ar experience`, `bruno simon style`, `immersive 3d website`, `immersive website`, `vr`, `ar`, `web vr`, `3d world`, `3d room`, `walkable 3d`, `metaverse`, `spatial design`, `xr`

### Craft skills

**`design-system-tokens`** — `skills/design-system-tokens/SKILL.md`

Keywords: `design tokens`, `design token`, `token system`, `token layer`, `semantic tokens`, `css variables`, `css custom properties`, `color tokens`, `spacing scale`, `theme tokens`, `design system`, `dark mode tokens`, `tokens`, `css vars`, `colour tokens`, `component tokens`, `style guide`, `theme system`, `theming`, `css architecture`

**`accessibility-wcag`** — `skills/accessibility-wcag/SKILL.md`

Keywords: `accessibility`, `a11y`, `wcag`, `wcag 2.2`, `screen reader`, `screen readers`, `keyboard navigation`, `keyboard accessible`, `focus visible`, `focus-visible`, `aria`, `alt text`, `contrast ratio`, `color contrast`, `accessible design`, `wcag 2.1`, `keyboard access`, `aria label`, `colour contrast`, `accessible`, `accessible website`, `wcag aa`, `wcag aaa`, `tab order`, `sr-only`, `reduced motion`, `prefers-reduced-motion`, `keyboard only`, `voiceover`, `screenreader`

**`web-performance`** — `skills/web-performance/SKILL.md`

Keywords: `web performance`, `performance`, `core web vitals`, `web vitals`, `lcp`, `cls`, `inp`, `lighthouse`, `page speed`, `pagespeed`, `site speed`, `loading speed`, `slow page`, `slow website`, `bundle size`, `render blocking`, `font loading`, `cwv`, `tbt`, `ttfb`, `slow site`, `optimize website`, `optimise website`, `speed up website`, `page load`, `page speed score`, `seo performance`, `js bundle`, `image optimization`

**`responsive-layout`** — `skills/responsive-layout/SKILL.md`

Keywords: `responsive`, `responsive design`, `responsive layout`, `mobile layout`, `mobile friendly`, `mobile responsive`, `fits on mobile`, `breakpoints`, `container queries`, `container query`, `clamp()`, `fluid typography`, `adaptive layout`, `media queries`, `responsive website`, `breakpoint`, `media query`, `tablet layout`, `desktop mobile`, `adjusts to screen`, `works on mobile`, `mobile view`, `grid layout`, `layout system`

**`frontend-architecture`** — `skills/frontend-architecture/SKILL.md`

Keywords: `frontend architecture`, `front-end architecture`, `project structure`, `folder structure`, `file structure`, `app structure`, `state management`, `component architecture`, `code splitting`, `data fetching`, `frontend structure`, `component library`, `react architecture`, `next.js structure`, `vue structure`, `monorepo`, `routing structure`, `hooks pattern`, `clean architecture frontend`

**`backend-architecture`** — `skills/backend-architecture/SKILL.md`

Keywords: `backend`, `back-end`, `backend architecture`, `api design`, `rest api`, `endpoint`, `endpoints`, `database schema`, `migrations`, `pagination`, `authorization`, `request validation`, `server architecture`, `api auth`, `backend api`, `rest endpoint`, `api endpoint`, `database design`, `schema design`, `migration`, `validation`, `server side`, `server-side`, `crud`, `webhook`, `authentication`, `auth flow`, `jwt`, `session handling`, `rate limit`, `caching`, `sql`, `postgres`, `supabase`, `prisma`, `orm`

**`anti-slop-review`** — `skills/anti-slop-review/SKILL.md`

Keywords: `anti-slop`, `anti slop`, `slop`, `design review`, `ui audit`, `design audit`, `quality audit`, `generic ai design`, `ai slop`, `review the page`, `audit the page`, `audit page`, `critique the design`, `antislop`, `critique the page`, `page review`, `design critique`, `ui review`, `website review`, `quality check`, `audit website`, `review my website`, `review my ui`, `is this good`

**`sixty-fps-web-motion`** — `skills/sixty-fps-web-motion/SKILL.md`

Keywords: `60fps`, `60 fps`, `60-fps`, `60fps website`, `build in 60fps`, `jank`, `janky`, `janky scroll`, `layout thrashing`, `dropped frames`, `frame drops`, `frame drop`, `animation performance`, `scroll performance`, `smooth animation`, `smooth animations`, `buttery smooth animation`, `gpu compositing`, `sixty fps`, `fps`, `janky animation`, `layout thrash`, `frame rate`, `frame pacing`, `smooth scroll`, `smooth scrolling`, `buttery smooth`, `gpu acceleration`, `laggy animation`, `laggy scroll`, `choppy scroll`, `choppy animation`, `stutter`, `stuttering`, `lag`, `performance animation`, `motion performance`, `60 hz`, `120hz`, `120 hz`, `will-change`, `compositor`

## How each harness gets it

| Harness | Mechanism |
|---|---|
| **Claude Code** | Plugin: `UserPromptSubmit` hook injects the matched paths every prompt; `SessionStart` prints the map; skills auto-discover from the keyworded descriptions. Desktop app also copies skills to `~/.claude/skills/` and writes `~/.claude/CLAUDE.md`. |
| **Codex** | `~/.codex/AGENTS.md` + `~/.agents/skills/<name>/SKILL.md` (global Agent Skills dir). |
| **OpenCode** | `~/.config/opencode/AGENTS.md` + `~/.config/opencode/skills/<name>/SKILL.md` (also reads `~/.claude/skills`, `~/.agents/skills`). |
| **Cursor** | `~/.cursor/rules/ningx-*.mdc` + `~/.cursor/skills/<name>/SKILL.md`. |
| **Copilot / VS Code** | `~/.copilot/copilot-instructions.md` + `~/.copilot/skills/<name>/SKILL.md` + `~/.agents/skills/`. |
| **Antigravity** | `~/.gemini/AGENTS.md` + `~/.gemini/config/skills/<name>/SKILL.md` + `~/.agents/skills/`. |
| **Windsurf** | `~/.codeium/windsurf/memories/global_rules.md` (keyword pointer, under the 6,000-char limit). |
| **Anything else** | Paste `rules/keyword-triggers.md` into the system prompt. It is plain markdown. |

The desktop installer (`NingX Installer`) performs all of the above on Install / Update and removes it on Uninstall.

## Testing the trigger by hand

```bash
echo '{"prompt":"make a website for me in glassmorphism UI"}' \
  | python3 hooks/keyword-trigger.py

echo '{"prompt":"60fps smooth scroll chahiye"}' \
  | python3 hooks/keyword-trigger.py
```

No output means no keyword matched. Exit code is always `0` — a hook bug never breaks a session.

## Adding a new skill

1. Add its entry to `references/keyword-triggers.json` (`name`, `path`, `layer`, `keywords`).
2. End its `SKILL.md` description with `MANDATORY KEYWORD TRIGGER - activate this skill immediately whenever the user prompt contains any of these keywords, their plurals, or derivative forms (case-insensitive) - <keywords>`.
3. Regenerate `rules/keyword-triggers.md` and this file from the JSON (or add the rows by hand).
4. No hook edit needed — both hooks read the JSON.

