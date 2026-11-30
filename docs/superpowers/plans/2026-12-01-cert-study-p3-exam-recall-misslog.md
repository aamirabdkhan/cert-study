# Cert-Study App — P3: Exam Runner + Recall Drill + Miss-log Review

> Executed autonomously by codex per task; controller (driver) runs `npm test` + `npm run build` and commits on green. TDD: failing test first.

**Spec:** `docs/superpowers/specs/2026-12-01-cert-study-app-design.md` (§8). Reuse P1 tokens/components, `slugify`, `certs.ts` glob pattern, reading CSS. Results local-only (localStorage, try/catch). No backend.

**Global constraints:** Annotated Notebook tokens; accent reserved for live/critical (exam timer, live dot, flagged); mobile-first ≥44px; keyboard-operable; `prefers-reduced-motion`; no cert hardcoding.

**Review focus:** empty/missing exam → empty-state not crash; timer keeps running across question nav; resume restores answers+remaining time; questions with `answer:null` excluded from scoring; nav grid reflects answered/flagged/current.

### Task 1: Exam loader
Files: `src/lib/exams.ts` (+ `certs.ts`-style `import.meta.glob` over `src/content/certs/*/exams/*.json`), test `src/test/exams.test.ts`.
Produces: `ExamDef = {id,title,dayLabel,count,questions:Question[]}`; `loadExams(certId):ExamDef[]`; `loadExam(certId,examId):ExamDef|null`; `scoreExam(answers:Record<string,string>, exam):{correct,total,pct,perModule:Record<string,{correct,total}>}` — excludes questions whose `answer` is null/empty.
TDD: scoreExam on a 3-Q exam (2 right, 1 with null answer) → {correct:?, total excludes the null}. RED→GREEN.

### Task 2: Exam runner (signature screen)
Files: `src/components/ExamRunner.astro` + client script; routes `src/pages/certs/[cert]/exam/index.astro` (list) + `[exam].astro`.
Behavior: 4-hour `localStorage`-persisted countdown (mono, red live-dot); `Q n/total`; flag-for-review; 1–N navigator grid (answered/flagged/current states); prev/next; pause/resume (answers + deadline persisted per exam, try/catch); submit → `scoreExam` → score + per-module breakdown + review wrong answers with explanations. Chromeless focus layout per the approved mockup.
Verify: build + preview; a small data-builder test for runner state (answered map, remaining-time calc). Commit.

### Task 3: Recall drill
Files: `src/lib/recall.ts` (parse recall-sheet notes → prompts), `src/components/RecallDrill.astro`, route `/certs/[cert]/recall`.
Source: recall notes under the cert content (seed from vault `… Recall Topics.md`). Parse numbered prompts; UI = show prompt → user thinks → reveal (uses the note's `<details>` or a reveal toggle). Empty-state if none.
TDD: `parseRecallSheet(md)` → list of {n,prompt,answer?}. RED→GREEN. Commit.

### Task 4: Miss-log review
Files: `src/lib/misslog.ts` (parse Miss-Log note lines → cards), `src/components/MissReview.astro`, route `/certs/[cert]/misses`.
Source: Miss-Log note (seed from vault). Each miss line → a review card (front=prompt/question, back=correct fact + trap type). Reuse the flashcard UI pattern from P2 if present. Empty-state if none.
TDD: `parseMissLog(md)` → cards[]. RED→GREEN. Commit.

### Task 5: Wire hub
Hub launch tiles ("Practice Exam", plus Recall / Miss-log entries) link to the real routes with real counts. Update `buildHubData` + test.
