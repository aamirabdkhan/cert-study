# Cert-Study SF4 — Sync (Supabase + Google auth) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Add optional cross-device sync of SRS state. A user signs in with Google (Supabase Auth); their schedule is stored in a per-user `cert_srs` table in the existing "Vision" Supabase project and merged with local state. The site stays fully usable without an account.

**Architecture:** Re-add `@supabase/supabase-js` as a client-only dependency (anon key + Google client id are publishable). A `SupabaseBackend` implements the `SrsBackend` interface from SF3, so the review/store code is unchanged. On sign-in, merge local ⊕ remote by newest `updated_at` per `cardId` and write-through thereafter (debounced, with an offline queue). RLS on `cert_srs` isolates each user's rows. This is SRS-only; the publish-admin stays password-based and server-side.

**Tech Stack:** Astro 5 + React island, `@supabase/supabase-js`, Node ≥22, tsx + node:test.

**Spec:** `docs/superpowers/specs/2026-12-01-cert-study-study-flow-redesign-design.md`

## Global Constraints

- No account required to study; sign-in only enables sync. All SF3 local-first behavior stays as the offline/anonymous path.
- Only publishable secrets in the repo/client: `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`, Google client id. No service-role key anywhere.
- RLS mandatory: a user can read/write only rows where `auth.uid() = user_id`. Ship the SQL; a test documents the policy intent.
- Merge rule: per `cardId`, the row with the newer `updated_at` wins; union of local and remote card ids.
- The sync layer must not touch any other table in the Vision project.

## Review Focus

1. Signed-out → the app behaves exactly as SF3 (localStorage only); no Supabase calls fire. Pin in the backend task.
2. Sign-in with existing local state AND existing remote state must converge to the per-card newest, losing neither device's recent reviews. Pin in the merge task.
3. A failed/offline write must queue and not drop the rating; the local state is still updated. Pin in the backend task.
4. RLS: a query for another user's rows returns nothing. Documented in the SQL task (verified by Aamir in the project; a test asserts the client always filters by the session user).

---

## Task 1: Merge logic (pure)

**Files:** Create `src/lib/srs/merge.ts`, `src/lib/srs/merge.test.ts`.

**Interfaces:**
- Consumes: `SrsState` (SF3).
- Produces: `function mergeStates(local: Record<string,SrsState>, remote: Record<string,SrsState>): Record<string,SrsState>` — union of keys; per key, newer `lastReviewed`/`updated_at` wins.

- [ ] Step 1: Write `merge.test.ts`: disjoint keys union; same key → newer timestamp wins both directions; equal timestamps → stable (remote) choice; empty local or empty remote returns the other.
- [ ] Step 2: Run → FAIL.
- [ ] Step 3: Implement.
- [ ] Step 4: Run → PASS.
- [ ] Step 5: Commit `feat(sf4): pure SRS merge`.

## Task 2: Supabase backend + auth client

**Files:** Create `src/lib/srs/supabase-backend.ts`, `src/lib/srs/supabase-backend.test.ts`, `src/lib/auth/supabase-client.ts`; add `@supabase/supabase-js` to `package.json`; add `PUBLIC_SUPABASE_URL`/`PUBLIC_SUPABASE_ANON_KEY` to `.env.example` + `docs/SETUP.md`.

**Interfaces:**
- Produces: `function supabaseBackend(client, userId): SrsBackend & { flush(): Promise<void> }` — `set` updates local + enqueues an upsert to `cert_srs`; `getAll` returns the last-fetched remote snapshot; an injected fake client is used in tests (no network).
- Produces: `function getSupabaseClient()` (null when env absent → signed-out path).

- [ ] Step 1: Write `supabase-backend.test.ts` with a fake client: `set` enqueues an upsert with `{user_id, card_id, ...}`; `flush` sends queued upserts; a throwing client keeps the item queued and still updates local; with no client/env, `getSupabaseClient()` is null and no calls fire.
- [ ] Step 2: Run → FAIL.
- [ ] Step 3: Implement the backend (debounced queue, offline-safe) and the client factory.
- [ ] Step 4: Run → PASS.
- [ ] Step 5: Commit `feat(sf4): supabase SRS backend + auth client`.

## Task 3: Sign-in UI + wire sync into review/store

**Files:** Create `src/components/auth/SignIn.tsx` (Google button via `supabase.auth.signInWithOAuth({provider:'google'})`, shows account/sign-out when authed); modify `FlashcardReview.tsx` + the Board/Run due-count mount to pick `supabaseBackend` when signed in (merging local⊕remote on load) else `localStorageBackend`.

- [ ] Step 1: Write `src/components/auth/sync-select.test.ts` for a pure `chooseBackend({client,userId,localBackend,remoteBackend})` → returns remote (merged) when signed in, local when not.
- [ ] Step 2: Run → FAIL.
- [ ] Step 3: Implement `chooseBackend` + the SignIn island + wiring; on auth state change, re-select backend and merge.
- [ ] Step 4: Run → PASS; dev (with env set): signed-out uses localStorage; signed-in path compiles and the merge runs (full OAuth round-trip verified by Aamir on the deploy).
- [ ] Step 5: Commit `feat(sf4): google sign-in + sync wiring`.

## Task 4: Table SQL + setup docs

**Files:** Create `docs/sql/cert_srs.sql`; update `docs/SETUP.md` (Google OAuth client steps, Supabase provider config, the three env vars, the table/RLS SQL).

- [ ] Step 1: Write `cert_srs.sql`: `create table cert_srs (user_id uuid references auth.users not null, card_id text not null, cert text, ease real, interval_days real, due timestamptz, reps int, lapses int, last_reviewed timestamptz, updated_at timestamptz default now(), primary key (user_id, card_id)); alter table cert_srs enable row level security; create policy "own rows" on cert_srs for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);`
- [ ] Step 2: Update `docs/SETUP.md` with the setup checklist (Google Cloud OAuth web client + redirect URLs for localhost and `cert-study-plum.vercel.app`; Supabase Auth → Google provider; the three PUBLIC_ env vars; run this SQL in the Vision project).
- [ ] Step 3: `npm run build` → Complete.
- [ ] Step 4: Commit `docs(sf4): cert_srs table SQL + sync setup guide`.

## Handoff (Aamir, before SF4 goes live)

1. Google Cloud → OAuth web client; add redirect URLs; copy client id/secret into Supabase Auth → Providers → Google.
2. Run `docs/sql/cert_srs.sql` in the Vision Supabase project.
3. Set `PUBLIC_SUPABASE_URL` + `PUBLIC_SUPABASE_ANON_KEY` in Vercel.
