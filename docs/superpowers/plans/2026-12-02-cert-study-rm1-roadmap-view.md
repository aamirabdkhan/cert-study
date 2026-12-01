# Cert-Study RM1 — Roadmap View Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Parse the 31-day roadmap note at build into `_roadmap.json`, and make a Roadmap view the cert landing — 31 day-cards with today highlighted, each linking to its work plus the daily-loop checklist, with per-day done-state in localStorage. The module Board moves to `/certs/[cert]/board`, unchanged.

**Architecture:** A pure parser turns the roadmap note's schedule table into a `RoadmapIndex`; `scripts/vault-pull.ts` writes `_roadmap.json`. A new landing page renders day-cards; a small client island computes "today" from the viewer's date vs the note's start date and reads per-day checkmarks from localStorage.

**Tech Stack:** Astro 5 static + React island, Node ≥22, tsx + node:test.

**Spec:** `docs/superpowers/specs/2026-12-02-cert-study-roadmap-design.md`

## Global Constraints

- Vault = source: roadmap comes from the published note `Plan/CEH v13 — 45-Day Roadmap.md` (whose content is the 31-day sprint). Missing/unparseable → empty default, build never breaks.
- Parser is pure + unit-tested; fs stays in vault-pull.
- "Today" is client-side date math vs the note's `Start = … 01 Dec 2026`; clamp before day 1 / after day 31.
- Board behavior unchanged — only its route moves to `/board`.
- No new runtime dependency.

## Review Focus

1. Parse tolerates the note's exact table rows, bold markers (`**Practice Exam #1**`), and extracts `moduleId` from `M01 …`, `type` from the Type column. A row with a module focus but no table Type still classifies. Pin in the parser task.
2. "Today" math: day 1 = start date; a viewer on 2026-12-02 sees Day 2 active; before start → "not started"; after day 31 → "sprint complete"; timezone uses local date only (no UTC off-by-one). Pin in the today-island task.
3. A mock/practice/repair/sweep/buffer day renders its card without a module link and doesn't crash. Pin in the page task.
4. Board still reachable and correct at `/certs/[cert]/board`; old board deep links redirect. Pin in the route-move task.
5. localStorage blocked → checkmarks render unchecked, no throw. Pin in the progress task.

---

## Task 1: Roadmap parser (pure)

**Files:** Create `src/lib/study/roadmap.ts`, `src/lib/study/roadmap.test.ts`.

**Interfaces:**
- Produces: `type RoadmapType = 'teach'|'practice'|'mock'|'repair'|'sweep'|'buffer'`
- Produces: `interface RoadmapDay { day:number; date:string; focus:string; type:RoadmapType; moduleId?:string; examRef?:string }`
- Produces: `interface RoadmapIndex { version:1; startDate:string; days:RoadmapDay[] }`
- Produces: `function parseRoadmap(markdown:string): RoadmapIndex` — read the `Start = …` line for `startDate`; parse the `| Day | Date | Focus | Type |` table; classify `type` from the Type column (teach/practice/mock/repair/buffer/sweep); for teach rows set `moduleId` from the `M(\d+)` in Focus; for practice/mock set `examRef` (practice day N → `dayN` where exam content exists; mock → `mock1-a`/`mock1-b`/`mock2-a`/`mock2-b` by order).

- [ ] Step 1: Write `roadmap.test.ts` against a trimmed copy of the real table: 31 days parsed; Day 1 → `{type:'teach', moduleId:'m01'}`; Day 7 → `{type:'practice', examRef:'day7'}`; Day 25 → `{type:'mock', examRef:'mock1-a'}`; Day 24 → `{type:'buffer'}`; Day 27 → `{type:'repair'}`; Day 30 → `{type:'sweep'}`; startDate parsed.
- [ ] Step 2: Run → FAIL.
- [ ] Step 3: Implement `parseRoadmap`.
- [ ] Step 4: Run → PASS.
- [ ] Step 5: Commit `feat(rm1): roadmap note parser`.

## Task 2: Emit _roadmap.json from vault-pull

**Files:** Modify `scripts/vault-pull.ts`, `scripts/vault-pull.test.ts`; add a roadmap note to the fixture vault.

- [ ] Step 1: Add a fixture roadmap note (published) with a small schedule table + Start line.
- [ ] Step 2: Extend `vault-pull.test.ts`: after pull, `_roadmap.json` exists, parses, has the fixture days; absent note → empty default `{version:1,startDate:'',days:[]}`.
- [ ] Step 3: Run → FAIL.
- [ ] Step 4: In `pullVault`, locate the published roadmap note (match filename `*Roadmap*.md` under the cert Plan folder), parse via Task 1, write `_roadmap.json` beside `_study.json`. Guard missing/malformed → default.
- [ ] Step 5: Run `npm test` + `npm run build` → PASS, `_roadmap.json` emitted.
- [ ] Step 6: Commit `feat(rm1): emit _roadmap.json`.

## Task 3: Move Board to /board, Roadmap becomes landing

**Files:** Create `src/pages/certs/[cert]/board.astro` (the current board), replace `src/pages/certs/[cert]/index.astro` with the Roadmap page; add `src/lib/study/load.ts` `readRoadmap()`; update `src/components/Nav.astro` (Roadmap · Board · Review · About); redirect helper for old board deep links if any.

**Interfaces:** `readRoadmap(): RoadmapIndex`.

- [ ] Step 1: Move the board render into `/board`; verify it still builds + renders (dev) with correct `/certs/ceh/mNN` links.
- [ ] Step 2: Add `readRoadmap()` + test (missing file → default).
- [ ] Step 3: Commit `refactor(rm1): board to /board + readRoadmap loader`.

## Task 4: Roadmap page + today island + per-day checklist

**Files:** Replace `src/pages/certs/[cert]/index.astro` with the Roadmap; create `src/components/study/Roadmap.astro`, `src/components/study/RoadmapToday.tsx` (client island: marks today, toggles per-day task checkmarks), `src/lib/roadmap/progress.ts` (+test, localStorage per `(cert,day,taskId)` with in-memory fallback).

**Interfaces:** Consumes `readRoadmap`, `readStudyIndex` (to link module days to their Study Run + section tasks).

- [ ] Step 1: Write `progress.test.ts`: set/get per-day-task booleans; blocked storage falls back; `dayProgress(cert,day)` returns done/total.
- [ ] Step 2: Run → FAIL; implement; Run → PASS.
- [ ] Step 3: Build `Roadmap.astro`: 31 day-cards (date · focus · type badge); module days link to `/certs/[cert]/[moduleId]` + show the daily-loop checklist (read note → flashcards → recall → grade → audio) with checkboxes; practice/mock days link to the exam runner (`examRef`); repair/sweep/buffer show their task note. `RoadmapToday` island highlights today (date math vs startDate, clamped) and persists checkmarks; a sprint progress bar.
- [ ] Step 4: Dev: open `/certs/ceh`; verify 31 cards, today highlighted (set date to 2026-12-02 → Day 2 M02 active), module link works, checkbox persists on reload, mobile layout clean.
- [ ] Step 5: Screenshot desktop + mobile.
- [ ] Step 6: Commit `feat(rm1): roadmap landing with today + per-day checklist`.
