# Cert-Study SF1 — Content Pipeline (vault = source) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Parse flashcards (Obsidian `H# Anki.tsv`) and quizzes (`M## Session N Quiz.md`) and section structure out of the pulled vault at build, emit a single `_study.json` study index, and delete the hand-maintained repo cert data — so the vault is the only source of studyable content.

**Architecture:** Extend `scripts/vault-pull.ts`. New pure parsers under `src/lib/study/` turn pulled vault files into normalized decks/quizzes/section index. The build writes `src/content/vault/_study.json` next to `_site.json`. The existing `buildQuizIndex` MCQ parser is reused as-is. No UI changes this phase — the current cert hub keeps rendering (it will be replaced in SF2); this phase only produces the new index and removes the stale sources it no longer needs.

**Tech Stack:** Astro 5, Node ≥22, tsx + node:test.

**Spec:** `docs/superpowers/specs/2026-12-01-cert-study-study-flow-redesign-design.md`

## Global Constraints

- Vault = single source. No studyable content committed to the repo after this phase.
- Published-gating unchanged: a module's decks/quizzes are included only if its note is manifest-published (reuse `resolvePublishState`).
- `cardId` is stable across builds: `sha256(module + '\u0000' + section + '\u0000' + front)` truncated to 16 hex chars. Never random.
- Parsers are pure and unit-tested; no network, no fs inside the lib (fs lives in `vault-pull.ts`).
- Fixture-first: tests run against `src/test/fixtures/vault`, no token, no network.

## Review Focus

1. A card whose `front` text is edited in Obsidian gets a NEW `cardId` (acceptable: treated as a new card) — but reordering cards or re-running the build with unchanged text must keep ids identical. Test both in the cardId task.
2. An Anki TSV line with only one column (no tab), a blank line, or a trailing tab must be skipped, not emitted as a half card. Pinned in the deck-parse task.
3. A module folder that is present in the vault but NOT manifest-published must contribute zero decks/quizzes to `_study.json`. Pinned in the index task.
4. A malformed/absent quiz or deck file must not break the build — the module just has an empty deck/quiz for that section. Pinned in the index task.
5. Section identity: sections derive from the note's `## Hour N` headings; a deck file `H3 Anki.tsv` must map to the Hour-3 section even if headings are out of order. Pinned in the section-map task.

---

## Task 1: Deck parser (Anki TSV → cards)

**Files:** Create `src/lib/study/deck.ts`, `src/lib/study/deck.test.ts`.

**Interfaces:**
- Produces: `interface Card { cardId: string; module: string; section: string; front: string; back: string }`
- Produces: `function parseAnkiTsv(tsv: string, module: string, section: string): Card[]`
- Produces: `function cardId(module: string, section: string, front: string): string` (sha256 hex, 16 chars, via `node:crypto`)

- [ ] Step 1: Write `deck.test.ts`: (a) `parseAnkiTsv("q1\ta1\nq2\ta2", "m01", "h1")` → 2 cards with correct front/back; (b) lines with no tab, blank lines, and a trailing-tab line are skipped; (c) extra columns after the second are ignored; (d) `cardId` is identical for the same `(module,section,front)` across two calls and differs when `front` differs.
- [ ] Step 2: Run `npm test -- src/lib/study/deck.test.ts` → FAIL (module missing).
- [ ] Step 3: Implement `parseAnkiTsv` (split lines, split first two tab fields, trim, require both non-empty) and `cardId`.
- [ ] Step 4: Run the test → PASS.
- [ ] Step 5: Commit `feat(sf1): Anki TSV deck parser with stable cardId`.

## Task 2: Section map (note headings + deck/quiz files → sections)

**Files:** Create `src/lib/study/sections.ts`, `src/lib/study/sections.test.ts`.

**Interfaces:**
- Consumes: Card (Task 1).
- Produces: `interface StudySection { id: string; index: number; title: string }` where `id` = `h${n}`.
- Produces: `function sectionsFromNote(markdown: string): StudySection[]` — parse `## Hour N: Title` (also tolerate `## Hour N — Title` / emoji prefixes) into ordered sections.
- Produces: `function sectionIdForDeckFile(filename: string): string | null` — `"H3 Anki.tsv"` → `"h3"`, non-matching → null.

- [ ] Step 1: Write `sections.test.ts`: headings with emoji/prefix and `:`/`—` separators parse to `{id:'h1',index:1,title:'Security Fundamentals'}` etc.; `sectionIdForDeckFile("H3 Anki.tsv")==="h3"`; `sectionIdForDeckFile("notes.md")===null`; out-of-order deck files still map to their hour.
- [ ] Step 2: Run the test → FAIL.
- [ ] Step 3: Implement both functions (regex on `^##\s*(?:[^\w]*)Hour\s+(\d+)\s*[:—-]\s*(.+)$` for sections; `^H(\d+)\b` for deck files).
- [ ] Step 4: Run the test → PASS.
- [ ] Step 5: Commit `feat(sf1): vault section map from note headings + deck filenames`.

## Task 3: Study index builder (pure)

**Files:** Create `src/lib/study/index-build.ts`, `src/lib/study/index-build.test.ts`.

**Interfaces:**
- Consumes: Card, StudySection; the existing quiz index shape from `src/lib/quiz.ts` (reuse `buildQuizIndex` output per section).
- Produces types:
  ```
  interface StudyModule { id: string; code: string; title: string; day: number;
    noteRoute: string; sections: StudySectionEntry[];
    exam?: { slug: string }; recall?: { slug: string }; misses?: boolean }
  interface StudySectionEntry { id: string; title: string;
    deck: { count: number; cardIds: string[] }; quiz: { count: number; slug?: string } }
  interface StudyIndex { version: 1; cert: string; modules: StudyModule[] }
  ```
- Produces: `function buildStudyIndex(input: BuildInput): StudyIndex` where `BuildInput` carries, per published module, its note markdown + route, its parsed cards, its quiz-count-per-section, and module meta (code/title/day). Pure — caller supplies already-read data.

- [ ] Step 1: Write `index-build.test.ts`: given one module with 2 sections, 3+2 cards, a quiz with 5 Qs on h1 → index has the module with section h1 `{deck.count:3, quiz.count:5}` and h2 `{deck.count:2, quiz.count:0}`; a module flagged unpublished contributes nothing; a section with no deck gets `{count:0,cardIds:[]}`.
- [ ] Step 2: Run the test → FAIL.
- [ ] Step 3: Implement `buildStudyIndex` (group cards by section, attach quiz counts, order sections by index, drop unpublished modules).
- [ ] Step 4: Run the test → PASS.
- [ ] Step 5: Commit `feat(sf1): pure study-index builder`.

## Task 4: Wire into vault-pull + fixtures + delete repo data

**Files:** Modify `scripts/vault-pull.ts`, `scripts/vault-pull.test.ts`; add fixture `M01 Flashcards/H1 Anki.tsv` + a `Session 1 Quiz.md` + an `(Hourly)` note with `## Hour 1`/`## Hour 2` under `src/test/fixtures/vault`; DELETE `src/content/certs/ceh/decks/`, `src/content/certs/ceh/quizzes/`, `src/content/certs/ceh/modules/*quiz*`, and the repo module notes now sourced from the vault; adjust `src/lib/flashcards.ts`/`quizzes.ts` globs or mark them superseded (SF2 removes their callers).

**Interfaces:**
- Consumes: Tasks 1–3 + `buildQuizIndex`.
- Produces: `src/content/vault/_study.json` (a `StudyIndex`), written alongside `_site.json`.

- [ ] Step 1: Add fixtures (a published module folder with an Hourly note, one `H1 Anki.tsv` of 2 cards, one Session 1 Quiz with 2 MCQs) and mark the module published in the fixture manifest.
- [ ] Step 2: Write/extend `vault-pull.test.ts`: after `pullVault`, `src/content/vault/_study.json` exists, parses, has the fixture module with h1 deck.count=2 and quiz.count=2; an unpublished fixture module is absent.
- [ ] Step 3: Run → FAIL (no `_study.json` yet).
- [ ] Step 4: In `pullVault`, after notes are written, read each published module's Anki TSVs + quiz notes, call the SF1 libs + `buildQuizIndex`, and write `_study.json`. Delete the stale repo cert data listed above.
- [ ] Step 5: Run `npm test` full → PASS; `npm run build` → Complete, `_study.json` emitted. (Old hub still renders from its own loaders until SF2; if a deleted file breaks a current import, re-point that loader at `_study.json` or stub it — ledger the ruling.)
- [ ] Step 6: Commit `feat(sf1): emit _study.json from vault; drop repo cert data`.
