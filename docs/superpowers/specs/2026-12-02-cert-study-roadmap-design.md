# Cert-Study — 31-Day Roadmap View + Mock Exams Design

**Status:** APPROVED (pending final read) · **Date:** 2026-12-02
**Builds on** the study-flow redesign (Board / Study Run / flashcards+SRS / sync) already live on `main`.

## Intent & why

The module Board is a by-topic lens. The user studies to a **calendar sprint**: `Plan/CEH v13 — 45-Day Roadmap.md` lays out a **31-day Year-End Sprint (Tue 01 Dec → Thu 31 Dec 2026)**. Today the Board mislabels module-index as "Day N", which reads as "20 modules in 20 days" — wrong, and it hides the exam/mock/repair/buffer days. The user wants to open the app and see **"today is Day N → here's exactly what to do today."**

Add a **Roadmap lens** over the same content (keep the Board), and **generate the 2 mock exams** the roadmap calls for (they're the only roadmap days with no content yet).

## Goals

1. **Parse the roadmap note at build** (vault = source). The schedule table (`| Day | Date | Focus | Type |`) becomes a roadmap index. Edit the note → roadmap updates. The 31 days break down as: 20 module days (`teach`), 3 practice exams (`practice`, days 7/14/21), 2 mocks split over 2 days each (`mock`, days 25–26 / 28–29), 1 repair (27), 1 sweep (30), 2 buffers (24/31).
2. **Roadmap view** = the cert landing. 31 day-cards: date · focus · type, with **today highlighted** (derive from the system date vs the note's start date). Each day links to its work:
   - module day → that module's Study Run + the day's **daily-loop checklist** (read note → flashcards → `/recall` → `/grade` miss-log → 5-min audio, taken from the note's "Daily loop").
   - practice-exam day → the existing exam runner (day7/14/21 exist).
   - mock day → the mock exam runner (content generated in this work).
   - repair / sweep / buffer → a task card pointing at miss-log / recall / trap-list, no fabricated content.
3. **Per-day done-state**, persisted per-viewer (localStorage, same mechanism as SRS) so tasks tick off and the sprint shows progress. Not synced in this phase (SRS sync is separate; roadmap checkmarks can join it later).
4. **Generate 2 mock exams**, 125Q each, **fresh questions not copied from the module session quizzes**, split A (Q1–62) / B (Q63–125), weighted by EC-Council Blueprint v5.0 (dense modules carry more). Wire them into the exam runner + the roadmap mock days.
5. **Keep the Board** unchanged — two lenses, one content set.

## Non-goals

- No change to flashcards/SRS/quizzes/publishing/sync.
- Not syncing roadmap checkmarks across devices this phase (local only).
- Not auto-generating practice exams (days 7/14/21 already have content).
- Not editing the roadmap note — it is read/parsed only (vault note edits follow the vault's own house rules and are out of scope here).

## Constraints

- Static Astro + Vercel; vault pulled at build (fixture fallback with no token).
- Roadmap source = the published roadmap note; parser tolerates the note's exact table + the module-code extraction (`M01` from "M01 Introduction…").
- "Today" is computed client-side from the viewer's date against the note's declared start date (`Start = Tue 01 Dec 2026`), so it stays correct without rebuilds. Before day 1 / after day 31 → clamp (show "not started" / "sprint complete").
- Mock exams are **repo content** under `src/content/certs/ceh/exams/` (consistent with the existing practice-exam JSONs — exams are the one surface kept repo-based, not vaultified). Same JSON schema the exam runner already reads.
- Mock questions must be original (not duplicates of `M## Session N Quiz.md` items); each carries the correct answer + a one-line rationale.

## Approaches considered

**A. Re-label the Board's "Day" and call it done.** Rejected — doesn't give the calendar lens, today's tasks, or the exam/mock/repair days.

**B. Roadmap as a separate parallel page, Board stays the landing.** Rejected — the user explicitly wants to open onto "today's plan."

**C. Roadmap view parsed from the note, as the cert landing, Board one click away; generate the missing mocks (chosen).** Matches both asks; vault stays the single source.

## Architecture

### 1. Roadmap pipeline (build-time)

- New parser `src/lib/study/roadmap.ts`: `parseRoadmap(markdown)` → `RoadmapIndex { version:1; startDate:string; days: RoadmapDay[] }` where `RoadmapDay { day:number; date:string; focus:string; type:'teach'|'practice'|'mock'|'repair'|'sweep'|'buffer'; moduleId?:string; examRef?:string }`. Module code → `moduleId` (`m01`); practice/mock → `examRef` (e.g. `day7`, `mock1-a`).
- `scripts/vault-pull.ts` reads the published roadmap note, parses it, and writes `_roadmap.json` beside `_study.json` (empty default if the note is absent/unparseable — never breaks the build).

### 2. Roadmap view (routes/IA)

- `/certs/[cert]` → **Roadmap** (new cert landing). Renders 31 day-cards from `_roadmap.json`; a small client island marks **today** (date math) and reads per-day done-state from localStorage.
- `/certs/[cert]/board` → the current Module Board (moved here; its internal links unchanged).
- Nav: **Roadmap · Board · Review · About**. Old `/certs/[cert]` board deep links still resolve (Roadmap is a superset entry; Board is one click).
- A day-card expands to the day's tasks: module days show the daily-loop checklist with links into the Study Run's section flashcards/quiz + recall/miss-log; exam/mock days link to the runner; repair/sweep/buffer show their checklist.

### 3. Mock exams

- codex/agy generate `mock1-a.json`, `mock1-b.json`, `mock2-a.json`, `mock2-b.json` (62/63/62/63 Q) under `src/content/certs/ceh/exams/`, schema-matching the existing exam JSONs, drawing on all 20 module notes for coverage, **original** items with answer + rationale, blueprint-weighted.
- The exam runner's `getStaticPaths` picks them up automatically (same loader). Roadmap mock days 25/26/28/29 link to them.

### 4. Per-day done-state

- `src/lib/roadmap/progress.ts`: localStorage-backed per-`(cert, day, taskId)` booleans, try/catch + in-memory fallback, same pattern as the SRS store. Drives the day-card checkmarks + a sprint progress bar.

## Security & privacy

- Roadmap note ships only if published (manifest-gated like any note); the parser runs on the pulled, gated content.
- No new secrets. Mock content is study material meant for the site (public repo is fine — same as the existing exams).

## Phasing

- **RM1 — Roadmap view:** parser + `_roadmap.json`, the Roadmap landing with Today highlight + day→work links + per-day checklist, Board moved to `/board`, nav updated. (Mock days link to a placeholder until RM2.) Independently shippable.
- **RM2 — Mock exams:** generate the 4 mock JSONs, verify they load in the runner, wire the roadmap mock days to them.

## What's left to the builder

- Exact daily-loop task list per `type` (module vs practice vs mock vs repair/sweep/buffer) — derive from the note's "Daily loop" section + the type.
- The "today" clamp behavior before day 1 / after day 31.
- Blueprint weighting table for mock question distribution (use the note's dense-module list + EC-Council v5.0 domains).
- Whether the practice-exam day cards show prior score (if the exam runner persists scores) — show if available, else omit.
