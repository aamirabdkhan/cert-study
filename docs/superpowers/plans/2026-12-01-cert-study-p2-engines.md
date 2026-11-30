# Cert-Study App — P2 Engines Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (inline) or subagent-driven-development. Steps use `- [ ]`.

**Goal:** In-browser **flashcard** and **MCQ quiz** engines, mobile-first, reading each cert's decks/quizzes from content, wired into the cert hub.

**Architecture:** Port the parsing logic from `~/Projects/vault-site/lib/flashcard.mjs` + `lib/mcq.mjs` into pure TS loaders (unit-tested with node:test), rendered by Astro components with small client scripts (flip/keyboard/swipe; answer/score). Decks + quizzes are content: flashcards from per-module TSV→JSON decks, quizzes from the existing `ANSWER KEY`-table quiz notes.

**Tech Stack:** Astro 5, TS, node:test. No new deps.

**Spec:** `docs/superpowers/specs/2026-12-01-cert-study-app-design.md` (§8 engines).

## Global Constraints
- Annotated Notebook tokens (reuse); accent reserved for live/critical; mobile-first ≥44px targets; keyboard-operable; `prefers-reduced-motion`.
- Reusable: no cert hardcoding; a deck/quiz is content under `src/content/certs/<cert>/`.
- Results local-only (localStorage, try/catch) — no tracking.

## Review Focus
- A card/quiz with 0 items must render an empty-state, not crash.
- A quiz question with a blank/missing answer key must be skipped or flagged, not scored wrong silently.
- Flashcard keyboard shortcuts must not hijack keys while the viewer is typing in a field.
- Deck/quiz slugs with spaces or `—` must route correctly (reuse `slugify`).
- Very long card fronts/backs and code in cards must wrap, not overflow (reuse reading CSS).

---

### Task 1: Flashcard deck loader
**Files:** Create `src/lib/flashcards.ts`; Test `src/test/flashcards.test.ts`.
**Produces:** `parseTsvDeck(tsv: string): Card[]` where `Card = {front:string, back:string}` (one per non-empty `front\tback` line, trims, skips blank/malformed); `loadDecks(certId): Record<moduleCode, Card[]>` via `import.meta.glob` of `src/content/certs/<cert>/decks/*.tsv` (loader module, Vite-only — mirror `certs.ts`).
- [ ] TDD: `parseTsvDeck('q1\ta1\n\nq2\ta2\n')` → 2 cards; a line with no tab is skipped. RED→GREEN→commit.

### Task 2: Flashcard engine component + route
**Files:** Create `src/components/Flashcards.astro` + `src/pages/certs/[cert]/flashcards/[deck].astro` + index `/flashcards`.
**Consumes:** Task 1.
- Card UI: front → flip (Space/click) → back; next/prev (←/→ or N/B); keyboard disabled while focus is in an input; swipe on touch; progress `n/total` in mono; empty-state when deck empty.
- [ ] Manual + a data-builder test for deck selection; verify mobile in preview; commit.

### Task 3: MCQ quiz loader
**Files:** Create `src/lib/mcq.ts`; Test `src/test/mcq.test.ts`.
**Produces:** `parseQuizNote(markdown: string): Quiz` — parse the `**N. question**` blocks + `- [ ]` options + the `### ANSWER KEY` table → `Question[] = {n, stem, options[], answer, keyConcept}`; a question whose answer-key cell is blank gets `answer: null` (flagged, not mis-scored).
- [ ] TDD: parse a small note with 2 MCQs + an answer-key table → correct answers mapped; a blank answer-cell → `answer: null`. RED→GREEN→commit.

### Task 4: MCQ quiz component + route
**Files:** Create `src/components/Quiz.astro` + `src/pages/certs/[cert]/quizzes/[quiz].astro` + index `/quizzes`.
**Consumes:** Task 3.
- Render question + options; select → immediate or end-of-set feedback (show correct + keyConcept); score at end; skip `answer: null` from scoring with a note; results kept in localStorage (last attempt), try/catch.
- [ ] Data-builder test (scoring: N correct of M, blanks excluded); preview check; commit.

### Task 5: Wire hub + content ingest
**Files:** Modify `src/lib/hub.ts` + `CertHub.astro`; add a build step/README to convert vault TSVs + quiz notes into `src/content/certs/ceh/decks/*.tsv` + `quizzes/*.md` seeds.
- Real launch counts (flashcards = total cards, quizzes = quiz count) + links to the new routes.
- [ ] Update `buildHubData` counts test; commit.

## Self-Review
Covers §8 flashcards + MCQ. Exam runner + recall drill + miss-log review = P3. Admin/publish/analytics = P4. Review Focus items mapped to Tasks 1–4.
