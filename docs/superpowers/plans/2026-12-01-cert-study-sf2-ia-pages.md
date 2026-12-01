# Cert-Study SF2 — IA & Pages (Board + Study Run) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Rebuild the cert IA around the approved mockups — a Module Board (cert home) and a Study Run (module page with per-section tasks + a day checklist) — driven entirely by `_study.json`. Old flat hub/flashcard/quiz routes redirect to the new structure.

**Architecture:** New Astro pages read `src/content/vault/_study.json` via a small loader. `/certs/[cert]` renders the Board (mockup 2); `/certs/[cert]/[module]` renders the Study Run (mockup 1). Section flashcard/quiz entries link to routes SF3 fills in (a placeholder review page this phase). Design per QUIET PRECISION (hairline rules, mono micro-labels, single accent). Progress/"due" counts render as 0/placeholder until SF3 adds SRS state; the markup reserves their slots.

**Tech Stack:** Astro 5, Node ≥22, tsx + node:test.

**Spec:** `docs/superpowers/specs/2026-12-01-cert-study-study-flow-redesign-design.md`

## Global Constraints

- All content comes from `_study.json` (SF1). No hand data, no `loadDecks`/`loadQuizzes` repo loaders (remove their callers).
- Every route the old hub served still resolves (redirect or re-home) — no dead links, no lost exam/recall/miss-log entries.
- Mobile-first: Board rows and Study Run sections must read cleanly at 375px.
- Preserve: the exam runner, recall, miss-log pages (link them from the Study Run; do not rebuild).

## Review Focus

1. A module with zero published sections (edge: published note, no decks/quizzes yet) still renders a Study Run without crashing. Pin in the Study Run task.
2. A deep link to an old route (`/certs/ceh/flashcards`, `/certs/ceh/m01-introduction`) must not 404 — redirect to the new equivalent. Pin in the redirect task.
3. Board at 375px: the per-task progress row must not overflow horizontally. Pin (read_page/resize check) in the Board task.
4. The Study Run's "today's run" checklist reflects real section/task existence (not hardcoded 4 hours) — a 3-section module shows 3. Pin in the Study Run task.

---

## Task 1: Study-index loader

**Files:** Create `src/lib/study/load.ts`, `src/lib/study/load.test.ts`.

**Interfaces:**
- Produces: `function readStudyIndex(): StudyIndex` (reads `src/content/vault/_study.json`; empty default `{version:1,cert:'',modules:[]}` if missing).
- Produces: `function moduleById(idx: StudyIndex, moduleId: string): StudyModule | undefined`.

- [ ] Step 1: Write `load.test.ts` against a fixture `_study.json`: `readStudyIndex()` returns modules; missing file → empty default; `moduleById` finds/returns undefined correctly.
- [ ] Step 2: Run → FAIL.
- [ ] Step 3: Implement with `fs` + `JSON.parse` in try/catch.
- [ ] Step 4: Run → PASS.
- [ ] Step 5: Commit `feat(sf2): study-index loader`.

## Task 2: Module Board page (mockup 2)

**Files:** Create `src/pages/certs/[cert]/index.astro` (replace current), `src/components/study/ModuleBoard.astro`; modify `src/components/Nav.astro` (Board/Review/About).

**Interfaces:** Consumes `readStudyIndex`, `moduleById`.

- [ ] Step 1: `getStaticPaths` from `_study.json` certs. Render rows: `NN`, title, per-task glyphs (read/cards/quiz/exam) with counts from the module's sections, right-side state (done/resume/start/locked). "cards due" uses a `0` placeholder slot with a stable id SF3 will populate client-side.
- [ ] Step 2: Build; open `/certs/ceh` in dev; `read_page` confirms 20 module rows with counts from `_study.json`.
- [ ] Step 3: `resize_window` mobile (375px); screenshot; confirm no horizontal overflow on the task row.
- [ ] Step 4: Commit `feat(sf2): module board cert home`.

## Task 3: Study Run page (mockup 1)

**Files:** Create `src/pages/certs/[cert]/[module]/index.astro`, `src/components/study/StudyRun.astro`.

**Interfaces:** Consumes `moduleById`; links sections to `/certs/[cert]/[module]/[section]/flashcards` and the quiz; module foot links to exam/recall/misses (existing routes).

- [ ] Step 1: `getStaticPaths` = every module in `_study.json`. Render the module header + progress slot, then one block per section: title, note link (to the `/vault/...` noteRoute), inline Flashcards (count) + Quiz (count) entries with done/due slots, and a "today's run" checklist built from the module's actual sections + module-level recall/misses/exam. Handle a module with 0 sections gracefully.
- [ ] Step 2: Build; open `/certs/ceh/m01-introduction` (or the real module id) in dev; `read_page` confirms sections render with correct counts; verify a fixture 0-section module renders without error.
- [ ] Step 3: Screenshot desktop + 375px.
- [ ] Step 4: Commit `feat(sf2): study run module page`.

## Task 4: Redirects + placeholder review route + remove old loaders

**Files:** Create `src/pages/certs/[cert]/[module]/[section]/flashcards.astro` (placeholder — "review coming in SF3", lists the deck card count); add redirects for old routes (`/certs/[cert]/flashcards`, `/certs/[cert]/quizzes`, old module-note slugs) via Astro redirects in `astro.config.mjs` or redirect pages; DELETE `src/lib/flashcards.ts`, `src/lib/quizzes.ts`, `src/components/CertHub.astro` and the old `[...slug]`/flashcards/quizzes cert pages they fed; keep exam/recall/misses pages.

**Interfaces:** Section flashcard route params `(cert, module, section)` resolve from `_study.json`.

- [ ] Step 1: Add a test `src/test/sf2-routes.test.ts` asserting (via `fs`) no `src/` file imports `lib/flashcards` or `lib/quizzes` after this task, and that a redirects map covers the old paths.
- [ ] Step 2: Run → FAIL.
- [ ] Step 3: Add the section flashcards placeholder page, the redirects, delete the old loaders/components/pages, re-point any remaining import.
- [ ] Step 4: Run the gate test → PASS; `npm test` full → PASS; `npm run build` → every cert/module/section route builds, old routes redirect.
- [ ] Step 5: Commit `refactor(sf2): redirect old hub routes; drop repo loaders`.
