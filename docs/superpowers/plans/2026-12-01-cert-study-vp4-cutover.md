# Cert-Study VP4 — Cutover (delete Supabase) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans.

**Goal:** Remove Supabase entirely, ungate the repo-based cert pages (cert study content is always published; the vault manifest/sections govern vault notes only), and replace the Supabase setup doc with the vault/password setup — so cert-study fully stands in for vault-site.

**Architecture:** Delete `src/lib/supabase.ts` + `src/lib/publish.ts` and the `@supabase/supabase-js` dependency. The 14 cert/library pages that imported the publish filter drop it (cert content renders unconditionally). A new `docs/SETUP.md` documents the VP1–VP3 env (vault token, password, session secret, deploy hook).

**Tech Stack:** Astro 5, Node ≥22, tsx+node:test.

**Spec:** `docs/superpowers/specs/2026-12-01-cert-study-vault-publishing-design.md`

## Global Constraints

- No Supabase references remain in source or deps after VP4.
- Cert pages must still build every route they built before (flashcards, quizzes, exams, recall, misses, notes, hub) — only the gating is removed.
- No secret or token in the repo; setup doc names env vars only.

## Review Focus

1. No `@supabase` import or `publishedSlugs`/`isPublished`/`isNotePublished` reference remains anywhere in src — pinned Task 1 (grep gate).
2. Every cert route still builds after the gate removal — pinned Task 1 (build).
3. `npm test` has no orphaned import of the deleted modules — pinned Task 1.

---

## Task 1: Remove the publish gate + Supabase

**Files:** Delete `src/lib/supabase.ts`, `src/lib/publish.ts`, `src/test/supabase.test.ts`, `src/test/publish.test.ts`; edit the 14 pages importing `lib/publish` to drop the filter; edit `src/test/admin.test.ts` if it imports publish; remove `@supabase/supabase-js` from `package.json`.

- [ ] Step 1: (gate test) add `src/test/no-supabase.test.ts` asserting, via `fs`, that no file under `src/` contains `@supabase` or `publishedSlugs`/`isNotePublished`.
- [ ] Step 2: Run `npm test -- src/test/no-supabase.test.ts` → FAIL (references still present).
- [ ] Step 3: Remove the filter from all 14 pages (drop `publishedSlugs()` call + `isPublished`/`isNotePublished` filters so content renders unconditionally); delete the four Supabase/publish files; drop the dependency.
- [ ] Step 4: Run the gate test → PASS; `npm test` full → PASS; `npm run build` → every cert route builds.
- [ ] Step 5: Commit `refactor(vp4): remove Supabase + publish gate`.

## Task 2: Setup doc + IA

**Files:** Delete `docs/P4-SETUP.md`; create `docs/SETUP.md` (vault publishing model: env vars `VAULT_TOKEN`, `DASHBOARD_PASSWORD`, `SESSION_SECRET`, `DEPLOY_HOOK_URL`, optional `VAULT_REPO`/`VAULT_BRANCH`; how publish/sections/rebuild work; `.publish/manifest.json` + `.publish/site.json`); update `src/pages/index.astro` copy if it references the old model.

- [ ] Step 1: Write `docs/SETUP.md`; remove `docs/P4-SETUP.md`; adjust homepage copy.
- [ ] Step 2: `npm run build` → Complete.
- [ ] Step 3: Commit `docs(vp4): vault setup guide; retire P4-SETUP`.
