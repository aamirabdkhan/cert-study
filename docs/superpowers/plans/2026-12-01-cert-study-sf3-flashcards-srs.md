# Cert-Study SF3 — Flashcard UI + SM-2 (local-first) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Build the flashcard review screen (mockup 3) with a flip animation and keyboard nav, backed by an SM-2 spaced-repetition scheduler whose state lives in `localStorage` (local-first, no backend yet). Due counts feed the Board and Study Run.

**Architecture:** A pure SM-2 scheduler (`src/lib/srs/schedule.ts`) and a storage-agnostic store interface (`src/lib/srs/store.ts`) with a `localStorage` backend. A React island (`src/components/study/FlashcardReview.tsx`) renders the deck for a `(module, section)` and drives review. Due counts are computed client-side from stored state and injected into the SF2 Board/Run placeholder slots.

**Tech Stack:** Astro 5 + React 18.3.1 island, Node ≥22, tsx + node:test.

**Spec:** `docs/superpowers/specs/2026-12-01-cert-study-study-flow-redesign-design.md`

## Global Constraints

- Scheduler is pure (no Date.now inside; caller passes `now`) and fully unit-tested.
- State is local-first: the site works with no account; `localStorage` reads/writes wrapped in try/catch, correct render if storage is empty/blocked.
- Keyboard: `space` flip, `1`–`4` rate (Again/Hard/Good/Easy), `u` undo last, `e` open note. All have on-screen equivalents.
- Flip animation: CSS 3D (`rotateY`/`preserve-3d`/`backface-visibility`), ~300ms; `@media (prefers-reduced-motion: reduce)` → instant/crossfade.
- No new runtime dependency; SM-2 is ~40 lines.

## Review Focus

1. Rating "Again" on a card must re-queue it within the session and shorten its interval; "Easy" lengthens it — a full session that rates every card must terminate (no infinite re-queue loop). Pin in the session task.
2. First-ever review of a card (no stored state) must schedule correctly from defaults, not crash on missing state. Pin in the scheduler task.
3. `localStorage` disabled/throwing (private mode) must not break review — it falls back to in-memory for the session. Pin in the store task.
4. Due count shown on the Board equals the number of cards with `due <= now` across the cert. Pin in the due-count task.
5. Card edited in the vault (new `cardId`) appears as new/unseen; its old SRS row is simply unreferenced (no crash). Pin in the store task.

---

## Task 1: SM-2 scheduler (pure)

**Files:** Create `src/lib/srs/schedule.ts`, `src/lib/srs/schedule.test.ts`.

**Interfaces:**
- Produces: `interface SrsState { ease: number; intervalDays: number; due: number; reps: number; lapses: number; lastReviewed: number }`
- Produces: `type Rating = 'again' | 'hard' | 'good' | 'easy'`
- Produces: `function initialState(now: number): SrsState`
- Produces: `function review(state: SrsState | undefined, rating: Rating, now: number): SrsState` (Anki-default SM-2: start ease 2.5; again → lapse, interval→learning, ease−0.2 floor 1.3; hard → interval×1.2, ease−0.15; good → interval×ease; easy → interval×ease×1.3, ease+0.15; first good/easy use 1d/4d learning steps).

- [ ] Step 1: Write `schedule.test.ts`: fresh card `review(undefined,'good',T)` → interval ~1d, due≈T+1d, reps 1; `'again'` → interval learning (<1d), lapses 1, ease drops but floors at 1.3; successive `'good'`s grow interval by ease; `'easy'` grows faster than `'good'`.
- [ ] Step 2: Run → FAIL.
- [ ] Step 3: Implement SM-2.
- [ ] Step 4: Run → PASS.
- [ ] Step 5: Commit `feat(sf3): SM-2 scheduler`.

## Task 2: SRS store (local-first, injectable backend)

**Files:** Create `src/lib/srs/store.ts`, `src/lib/srs/store.test.ts`.

**Interfaces:**
- Produces: `interface SrsBackend { getAll(): Record<string, SrsState>; set(cardId: string, s: SrsState): void }`
- Produces: `function localStorageBackend(): SrsBackend` (namespaced key `cert-srs:v1`; try/catch → in-memory Map fallback).
- Produces: `function dueCount(all: Record<string, SrsState>, cardIds: string[], now: number): number`.

- [ ] Step 1: Write `store.test.ts` with a fake backend: set/getAll round-trips; `dueCount` counts cards with `due<=now` intersected with a cardId list; an unknown cardId in state is ignored by `dueCount(...)` over a given list; a throwing storage stub falls back without error.
- [ ] Step 2: Run → FAIL.
- [ ] Step 3: Implement (localStorage read/write JSON in try/catch; in-memory fallback; `dueCount`).
- [ ] Step 4: Run → PASS.
- [ ] Step 5: Commit `feat(sf3): local-first SRS store + due counts`.

## Task 3: Flashcard review island (mockup 3 + flip)

**Files:** Create `src/components/study/FlashcardReview.tsx`, `src/styles/flashcard.css`; wire into `src/pages/certs/[cert]/[module]/[section]/flashcards.astro` (replace SF2 placeholder), passing the section deck JSON + `(cert,module,section)`.

**Interfaces:** Consumes Card[] (from `_study.json`), `schedule.review`, `localStorageBackend`.

- [ ] Step 1: Write `src/components/study/review-core.test.ts` for the pure session reducer `nextCard(queue, rating, now)` extracted from the island: builds a due queue, applies `review`, re-queues 'again' cards, ends when queue empty; a session rating every card terminates.
- [ ] Step 2: Run → FAIL.
- [ ] Step 3: Implement the reducer + the island UI: counter, filter chips (shown only if cards carry tags), card with front/back + 3D flip, Again/Hard/Good/Easy with next-interval hints from `schedule.review(state,rating,now).intervalDays`, keyboard handlers, undo, "edit in vault" link. Persist each rating via the store.
- [ ] Step 4: Run the reducer test → PASS. Dev: open a real section's flashcards; verify flip animates, ratings advance, reload resumes due state; check `prefers-reduced-motion` path.
- [ ] Step 5: Screenshot the review screen (front + flipped) desktop + mobile.
- [ ] Step 6: Commit `feat(sf3): flashcard review island with flip + SM-2`.

## Task 4: Due counts on Board + Study Run

**Files:** Modify `src/components/study/ModuleBoard.astro`, `StudyRun.astro` to mount a tiny client script (or small island) that fills the reserved due-count slots from the store; add `src/test/sf3-due.test.ts` for the wiring helper.

- [ ] Step 1: Write a test for a `dueCountsByModule(index, all, now)` helper → per-module and per-section due totals.
- [ ] Step 2: Run → FAIL.
- [ ] Step 3: Implement the helper; mount a client snippet on Board/Run that reads the store and writes counts into the reserved slots (progressive — zero if storage empty).
- [ ] Step 4: Run → PASS; dev: rate some cards, reload Board, confirm due counts appear.
- [ ] Step 5: Commit `feat(sf3): surface SRS due counts on board + study run`.
