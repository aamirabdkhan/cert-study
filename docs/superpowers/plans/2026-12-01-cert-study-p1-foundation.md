# Cert-Study App — P1 Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A working, deployable, mobile-first Astro site that renders the vault's notes faithfully (code, images, tables, callouts, wikilinks + backlinks, math), with the "Annotated Notebook" visual system, intent-based nav, and a CEH cert hub — the foundation every later phase builds on.

**Architecture:** Astro (content-collections for markdown) on Vercel. Pure, unit-tested logic modules (frontmatter schema, slug map, wikilink resolver, backlink index, callout/table transforms, hub-data builder) feed `.astro` components that render them. P1 reads **local seed content** copied from the vault; the live Obsidian→private-repo publish filter is P4.

**Tech Stack:** Astro 5.x, TypeScript, `@astrojs/vercel` adapter, `shiki` (code), `rehype-katex`+`remark-math` (math), `node:test` + `tsx` for unit tests. Node ≥ 20 (dev machine: 26).

**Spec:** `/home/blitzcipher/Projects/cert-study/docs/superpowers/specs/2026-12-01-cert-study-app-design.md`

## Global Constraints

- Platform: Astro on **Vercel**; Node ≥ 20. Deploy config is prod-sensitive — never touched without explicit approval (write `DEVELOPMENT & DEPLOYMENT.md` first; work on a branch).
- Visual system = "Annotated Notebook" (spec §6): color tokens on `:root`, redefined for dark; base ink `#131822` (dark) / warm paper (light); **one vermillion accent `#e2362f` reserved for live/critical state only** — never a red panel or a primary button fill.
- Type = three voices: editorial display, humanist sans body, mono (codes/timer/notation).
- Accessibility: WCAG AA contrast, ≥44px tap targets, visible focus, keyboard-operable, honor `prefers-reduced-motion`.
- Mobile-first; no horizontal page scroll at phone width; 16px side gutter.
- **Reusable content model:** a cert is a content folder `src/content/certs/<cert>/…` + a `cert.json` manifest. No cert name hardcoded in components.
- Safety invariant (applies P4, respected now): P1 seed content is explicitly-chosen public notes only; do not copy private/un-publishable notes into the repo.
- No AI-slop aesthetics (spec §4): no gradient blobs, glassmorphism, card soup, pill overload.

## Review Focus

- **Broken/renamed wikilinks** (`[[Does Not Exist]]`) — must render as a visible non-link, never crash the build. → Task 4 tests.
- **Custom callout types** (`[!fix]`, `[!habit]`, `[!health]`, …, not just standard ones) — unknown types must render as a generic callout, not raw text. → Task 5 tests.
- **Wide tables / long code lines on a phone** — must scroll within their block, not break page layout. → Task 5 tests + Task 7.
- **Self-referential or duplicate backlinks** — a note linking itself, or twice, must not appear as noise in its backlink panel. → Task 4 tests.
- **Note with missing/partial frontmatter** — must get sane defaults (title from filename/H1), not a build failure. → Task 3 tests.

---

### Task 1: Project scaffold, tooling & deployment doc

**Files:**
- Create: `package.json`, `astro.config.mjs`, `tsconfig.json`, `.gitignore`, `DEVELOPMENT & DEPLOYMENT.md`, `README.md`
- Create: `src/test/smoke.test.ts`

**Interfaces:**
- Produces: a buildable Astro project; `npm test` runs `node --test` over `**/*.test.ts` via `tsx`; `npm run build` produces `dist/`.

- [ ] **Step 1:** `npm create astro@5 . -- --template minimal --typescript strict --no-install --no-git`, then add deps: `astro`, `@astrojs/vercel`, `shiki`, `remark-math`, `rehype-katex`, `katex`; devDeps: `tsx`. Set `astro.config.mjs` `output: 'static'` + `adapter: vercel()`.
- [ ] **Step 2:** Write `DEVELOPMENT & DEPLOYMENT.md`: repo is new (`~/Projects/cert-study`), commit identity = `aamirabdkhan`, deploy = Vercel (project created in Task 9, never auto-touched), branch workflow (work on `p1-foundation`, never `main`), env vars live in Vercel only. (Per `redesign-deployment-guardrail` memory.)
- [ ] **Step 3: Write the failing test** `src/test/smoke.test.ts`:
```ts
import { test } from 'node:test'; import assert from 'node:assert';
test('tsx + node:test wired', () => { assert.equal(1 + 1, 2); });
```
- [ ] **Step 4:** Run `npm test` → PASS; run `npm run build` → exits 0, `dist/` created.
- [ ] **Step 5:** `git init`, add `.gitignore` (node_modules, dist, .vercel, .superpowers), commit `chore: scaffold astro + vercel + test runner`.

---

### Task 2: Design tokens & base layout ("Annotated Notebook")

**Files:**
- Create: `src/styles/tokens.css`, `src/styles/base.css`, `src/layouts/Base.astro`, `src/components/ThemeToggle.astro`
- Test: `src/test/tokens.test.ts`

**Interfaces:**
- Produces: CSS custom properties (`--ink`, `--paper`, `--fg`, `--mut`, `--line`, `--accent`, `--font-display|-sans|-mono`, spacing scale) available globally via `Base.astro`; a `data-theme` light/dark switch persisted in `localStorage` (try/catch).

- [ ] **Step 1: Write the failing test** `tokens.test.ts` — read `tokens.css` as text; assert `--accent:` is defined once, equals `#e2362f`, and that no rule sets `background:var(--accent)` (accent is punctuation, not a fill). Assert both `@media (prefers-color-scheme: dark)` and `:root[data-theme="dark"]` blocks exist.
- [ ] **Step 2:** Run → FAIL (file absent).
- [ ] **Step 3:** Author `tokens.css` (light default + dark overrides guarded by `:root:not([data-theme="light"])` under the media query and `:root[data-theme="dark"]`), three font stacks, spacing scale. `base.css`: typography, hairline rules, focus ring. `Base.astro` imports both, sets `<html lang>`, meta viewport, explicit `body` background. `ThemeToggle.astro`: button toggling `data-theme`, localStorage in try/catch.
- [ ] **Step 4:** Run → PASS; `npm run build` → PASS.
- [ ] **Step 5:** Commit `feat: annotated-notebook design tokens + base layout`.

---

### Task 3: Content collections & frontmatter schema

**Files:**
- Create: `src/content.config.ts`, `src/lib/notes.ts`, `src/content/certs/ceh/cert.json`, seed notes under `src/content/certs/ceh/`
- Test: `src/test/notes.test.ts`

**Interfaces:**
- Produces: `noteSchema` (zod) with optional `topic,tags,status,source,created,day` + derived `title`; `slugify(path: string): string`; `noteToRoute(entry): string`; `loadCert(id): CertManifest` where `CertManifest = { id, code, title, modules: {code,title,hours?}[], blueprint?: {domain,weight}[] }`.

- [ ] **Step 1:** Copy ~3 real public CEH notes + `cert.json` (code `312-50`, title, 20 modules) into `src/content/certs/ceh/` as seed.
- [ ] **Step 2: Write the failing test** `notes.test.ts`: (a) `noteSchema` parses a full frontmatter object; (b) a note **missing `title` and frontmatter** yields `title` derived from the first H1 then filename; (c) `slugify("CEH v13 — M01 Session 1 Quiz.md") === "ceh-v13-m01-session-1-quiz"`.
- [ ] **Step 3:** Run → FAIL.
- [ ] **Step 4:** Implement `noteSchema`, `slugify`, `noteToRoute`, `loadCert` in `notes.ts`; wire `content.config.ts` collection `certs` with a loader over the folder.
- [ ] **Step 5:** Run → PASS; commit `feat: content collections + note/cert schema`.

---

### Task 4: Wikilink resolver & backlink index

**Files:**
- Create: `src/lib/wikilinks.ts`
- Test: `src/test/wikilinks.test.ts`

**Interfaces:**
- Consumes: `slugify` (Task 3).
- Produces: `resolveWikilinks(markdown: string, index: Map<string,string>): string` (rewrites `[[Name]]`/`[[Name|alias]]` → `[alias](route)`; **unknown target → `<span class="broken-link">alias</span>`**); `buildBacklinkIndex(notes: {slug,markdown}[]): Map<string,string[]>` (slug → distinct linking slugs, **excluding self, deduped**).

- [ ] **Step 1: Write the failing test** `wikilinks.test.ts`:
  - `resolveWikilinks("see [[Module 01|intro]]", index)` → contains `](/certs/ceh/module-01)` and text `intro`.
  - `resolveWikilinks("[[Ghost Note]]", emptyIndex)` → contains `class="broken-link"` and `Ghost Note`, no `href`.
  - `buildBacklinkIndex` of A→B, C→B, B→B, C→B(twice) gives `B => ["a","c"]` (self excluded, deduped).
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement both. Regex for `\[\[([^\]|]+)(?:\|([^\]]+))?\]\]`; alias defaults to target; lookup via `slugify(target)`.
- [ ] **Step 4:** Run → PASS; commit `feat: wikilink resolution + backlink index`.

---

### Task 5: Markdown rendering pipeline (reading features)

**Files:**
- Modify: `astro.config.mjs` (markdown: shiki, remark-math, rehype-katex; register custom plugins)
- Create: `src/lib/remark-callouts.ts`, `src/lib/rehype-tables.ts`, `src/components/md/` (CodeBlock copy-button, Lightbox client script)
- Test: `src/test/markdown.test.ts`

**Interfaces:**
- Consumes: nothing from siblings (operates on mdast/hast).
- Produces: a configured markdown pipeline; `remarkCallouts` (transforms `> [!type] title` blockquotes → `<div class="callout callout-{type}">…`, **unknown type → `callout-generic`**); `rehypeResponsiveTables` (wraps every `<table>` in `<div class="table-scroll">`).

- [ ] **Step 1: Write the failing test** `markdown.test.ts` (run plugins over sample mdast/hast):
  - `> [!fix]\n> body` → html has `class="callout callout-fix"`.
  - `> [!totallymadeup]\n> x` → `class="callout callout-generic"` (unknown type still a callout).
  - a `<table>` node → wrapped in `<div class="table-scroll">`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement `remark-callouts.ts` + `rehype-tables.ts`; configure `astro.config.mjs` (shiki theme matched to tokens, math). Add `CodeBlock` copy-button behavior + an image `Lightbox` client script (CSS `img{max-width:100%}`, click-to-zoom; respects reduced-motion).
- [ ] **Step 4:** Run → PASS; build a seed note page and eyeball code/table/callout/math render in `npm run dev`.
- [ ] **Step 5:** Commit `feat: markdown reading features (code/callouts/tables/math/images)`.

---

### Task 6: IA, routes, cert hub & mobile nav

**Files:**
- Create: `src/pages/index.astro`, `src/pages/certs/index.astro`, `src/pages/certs/[cert]/index.astro`, `src/pages/library/index.astro`, `src/components/Nav.astro`, `src/components/CertHub.astro`
- Create: `src/lib/hub.ts`
- Test: `src/test/hub.test.ts`

**Interfaces:**
- Consumes: `loadCert` (T3), collections (T3).
- Produces: `buildHubData(cert: CertManifest, notes): { progress: {done:number,total:number,pct:number}, modules: {code,title,href,hasNotes}[], launch: {flashcards,quizzes,exam:{href,count}} }`.

- [ ] **Step 1: Write the failing test** `hub.test.ts`: given a manifest of 20 modules where 14 have notes, `buildHubData(...).progress` is `{done:14,total:20,pct:70}`; `modules[0].href` resolves to the module route; launch counts reflect provided decks/quizzes/exams.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement `buildHubData`; build `CertHub.astro` (progress bar, module list with mono codes, three launch rows separated by hairlines per mockup), `Nav.astro` (Certs/Library/About, mobile bottom-sheet pattern, search slot), the four route pages.
- [ ] **Step 4:** Run → PASS; `npm run dev` → hub matches the approved mockup at phone + desktop width.
- [ ] **Step 5:** Commit `feat: IA, cert hub, mobile nav`.

---

### Task 7: Note page + backlinks panel

**Files:**
- Create: `src/pages/certs/[cert]/[...slug].astro`, `src/components/Backlinks.astro`, `src/components/NoteMeta.astro`
- Test: `src/test/note-page.test.ts` (data builder only)

**Interfaces:**
- Consumes: resolver + backlink index (T4), markdown pipeline (T5), schema (T3).
- Produces: a note route rendering body + `NoteMeta` (topic/tags/mono codes) + `Backlinks` panel; `getStaticPaths` over all published notes.

- [ ] **Step 1: Write the failing test**: a `notePageProps(slug, allNotes)` helper returns the note entry, its resolved backlinks list (from T4 index), and 404-safe behavior for an unknown slug (returns `null`, page renders 404).
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement the helper + `[...slug].astro` (renders body through the pipeline, wikilinks pre-resolved, `Backlinks` hidden when empty), reading layout per tokens.
- [ ] **Step 4:** Run → PASS; dev-check a note with code+table+callout+wikilinks+backlinks on mobile (no horizontal scroll).
- [ ] **Step 5:** Commit `feat: note page + backlinks`.

---

### Task 8: SEO & social share cards

**Files:**
- Create: `src/lib/seo.ts`, `src/components/Seo.astro`, `src/pages/og/[...slug].png.ts` (OG image endpoint), add `@astrojs/sitemap`
- Test: `src/test/seo.test.ts`

**Interfaces:**
- Produces: `buildMeta({title,description,url,image}): MetaTags` (title, description, canonical, OpenGraph, Twitter card).

- [ ] **Step 1: Write the failing test** `seo.test.ts`: `buildMeta(...)` returns objects including `og:title`, `og:image`, `twitter:card=summary_large_image`, and a canonical URL; a note with no description falls back to a trimmed excerpt.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement `buildMeta` + `Seo.astro` (in `Base.astro` head); OG image endpoint renders the note title + cert code in the Annotated-Notebook style; add sitemap integration.
- [ ] **Step 4:** Run → PASS; build; verify an OG image renders and `<head>` carries tags.
- [ ] **Step 5:** Commit `feat: SEO + social share cards + sitemap`.

---

### Task 9: Vercel preview deploy

**Files:** Modify: `astro.config.mjs` (site URL), `DEVELOPMENT & DEPLOYMENT.md` (record project + URL)

- [ ] **Step 1:** With Aamir (prod-sensitive — explicit approval): create Vercel project linked to the repo, framework Astro, no secrets needed for P1.
- [ ] **Step 2:** Push `p1-foundation` branch → Vercel preview deploy.
- [ ] **Step 3:** Smoke-check the preview on a phone: hub, a note (code/table/callout/math/images/backlinks), theme toggle, nav, OG image, no console errors.
- [ ] **Step 4:** Record the preview URL in `DEVELOPMENT & DEPLOYMENT.md`; commit.

---

## Self-Review

- **Spec coverage:** §6 visual→T2; §7 IA/nav→T6; §8.5 reading features→T4,T5,T7; hub→T6; SEO/share→T8; Vercel→T1,T9; reusable content model→T3. Engines (§8 flashcard/MCQ/exam/recall/miss-log)→**P2/P3 plans** (out of P1 scope). Publish filter + Supabase + analytics (§9)→**P4 plan**. Covered or deferred explicitly.
- **Review Focus:** broken wikilinks→T4; custom callouts→T5; wide tables/code on mobile→T5/T7; self/dup backlinks→T4; missing frontmatter→T3. All owned.
- **Types:** `CertManifest`, `buildHubData` output, `resolveWikilinks`/`buildBacklinkIndex` signatures consistent across T3→T4→T6→T7.
- **Proportion:** signatures + test names, bodies only where an algorithm isn't determined. OK.
