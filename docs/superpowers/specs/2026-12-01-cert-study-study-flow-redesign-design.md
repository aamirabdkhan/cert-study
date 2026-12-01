# Cert-Study — Study-Flow Redesign Design

**Status:** APPROVED (pending final read) · **Date:** 2026-12-01
**Supersedes the ad-hoc cert hub.** Builds on the vault-publishing pipeline (manifest/sections/password-admin) already live on `main`.

## Intent & why

Today cert-study has two disconnected worlds: a **repo cert hub** (`/certs/ceh` — hand-maintained flashcard/quiz/exam/recall/miss-log data) and the **vault notes** (`/vault/...`, the real Obsidian notes with diagrams). They drift (stale M01 note, 15 vs 97 cards) and the study tools are detached from the notes they belong to.

The redesign makes the **Obsidian vault the single source of truth** for everything studyable, and reorganizes the site around a **per-module → per-section study flow**: a learner opens a module, and for each hour/section reads the notes (with diagrams) then does *that section's* flashcards and quiz, tracked as a checklist they don't leave until done. Flashcards become a real **Anki-style spaced-repetition** system with a polished review UI and **cross-device sync via Google login**.

Audience: Aamir (studies on phone + laptop) and his juniors (handed the link; can make their own accounts).

## Goals

1. **Single source = vault.** Notes, flashcards, and quizzes are parsed from the Obsidian files at build. No hand-kept repo copies. Deleting the stale `/certs/.../decks`, `/quizzes`, `/modules` duplicates is in scope.
2. **Per-module / per-section IA** matching the 3 approved mockups:
   - **Module Board** (cert home) — all modules as rows, per-task progress + SRS cards-due.
   - **Study Run** (module page) — the module's sections stacked; each section shows its notes link + inline Flashcards/Quiz, plus a "today's run" checklist (read → flashcards → quizzes → recall → miss-log → exam).
   - **Flashcard review** — Quartz-inspired card with a **flip animation**, filters, counter, keyboard nav, and Anki rating buttons.
3. **Anki-parity flashcards.** Cards are the Obsidian `M## Flashcards/H# Anki.tsv` decks (tab-separated front/back), grouped per section (hour). Same decks the user reviews in Anki.
4. **Spaced repetition with sync.** A real scheduler (Again/Hard/Good/Easy → interval/ease/due). State is **local-first** (works offline, no login) and **syncs across devices when the user signs in with Google**. Each user has their own schedule; juniors get their own on their own accounts.
5. **Preserve every existing capability.** Flashcards, quizzes, timed practice exams (4-hour/125Q), recall drills, miss-log, the password publish-admin, manifest/section publishing, diagram rendering, wikilinks — all keep working; they are re-placed, not removed.

## Non-goals

- No change to the publish-admin / manifest / sections publishing model (stays vault + password).
- No change to the diagram (Mermaid) pipeline beyond consuming it in the new pages.
- Not building an Anki *import/export* round-trip; we read the TSV decks, we do not write back to Anki.
- No social features, no leaderboards.

## Anti-goals (would make this a failure even if it "works")

- Reintroducing a second copy of any study content that can drift from the vault.
- A login wall: the site must be fully usable (read, flashcards, quizzes) **without** an account; login only adds sync.
- Leaking private vault material: only manifest-published notes/decks ship (default-OFF, hard-blocks, link-neutralization all still apply).
- A heavy flashcard UI that's slow on a phone.

## Constraints

- **Static Astro + Vercel**, Node ≥22, tsx + node:test. Build pulls the vault (GitHub tarball via `VAULT_TOKEN`) then builds; fixture fallback with no token.
- **cert-study repo is PUBLIC.** Only publishable keys in client code (Supabase anon key, Google OAuth client id are publishable by design). No service-role key in the repo.
- **Sync backend = the existing "Vision" Supabase project** (reused; no new project — respects the 2-project free limit). A single additive table + RLS; it must not touch Vision's own tables.
- **Auth = Supabase Auth with Google provider** (not magic-link). Requires a Google Cloud OAuth client; redirect URLs for localhost + `cert-study-plum.vercel.app`.
- Courseware PDFs remain vault-local (gitignored); never part of the build.
- Branch-only; never merge to `main` without Aamir. Feature work on `study-flow` branch.

## Approaches considered

**A. Keep two sources, sync them with a script.** Rejected — drift is the root problem; a sync script is one more thing to run and forget (it already rotted into "15 vs 97 cards").

**B. Vault as source, repo content deleted, pages rebuilt around per-section flow (chosen).** One pipeline parses notes + decks + quizzes from the pulled vault; the cert hub's hand-data is deleted. Matches the approved mockups and the "don't leave till done" study model.

**C. Vault as source but keep the flat cert hub UI.** Rejected — fixes drift but not the UX ask (per-section tasks, the study run, the day checklist).

**Sync approach:** local-first SRS in `localStorage`, mirrored to Supabase per authenticated user. On sign-in, merge local ⊕ remote (most-recent `updated_at` per card wins) and thereafter write-through. Chosen over "remote-only" so the site works offline and account-free; chosen over "localStorage-only" because the user explicitly wants cross-device sync.

## Architecture

### 1. Content pipeline (build-time, vault = source)

Extend the existing `scripts/vault-pull.ts`. For each published module folder in the vault (`.../Day - NN/`):

- **Notes** — already pulled (the `(Hourly)` note, with diagrams). The module's sections = the `## Hour N` headings within it.
- **Flashcards** — parse `M## Flashcards/H# Anki.tsv` (tab-separated `front<TAB>back`, extra columns ignored). Each file is one **section deck**; emit a normalized JSON deck per `(module, section)` with a stable `cardId` = hash(module, section, front). Published-gating follows the note's publish state.
- **Quizzes** — parse the per-session quiz notes (`M## Session N Quiz.md`) into question/choice/answer JSON per section. (Format audit is a Phase-1 task; the parser mirrors the existing repo quiz schema.)
- Emit a per-cert **study index** (`_study.json`): modules → sections → `{ noteRoute, deck: {count, cardIds}, quiz: {count}, exam, recall, misses }`, consumed by the Board and Study Run pages. Replaces the hand-built hub data.

`transformNote` stays identity for prose; the only new transforms are TSV→deck and quiz→JSON.

### 2. Information architecture / routes

- `/certs/[cert]` — **Module Board** (mockup 2). Rows from `_study.json`; per-module task progress + `cards due` (from SRS state). States: done / in-progress / start / locked (optional sequential gate — configurable, default unlocked).
- `/certs/[cert]/[module]` — **Study Run** (mockup 1). Sections stacked; each section: note excerpt/link (opens the full note with diagrams), inline **Flashcards** and **Quiz** entry with counts + done/due state; a "today's run" checklist rail; module-level Recall, Miss-log, Final Exam at the foot.
- `/certs/[cert]/[module]/[section]/flashcards` — **Flashcard review** (mockup 3) for that section's deck. A module-level "review all due" entry aggregates sections.
- Existing exam runner, recall, miss-log pages are kept and linked from the Study Run (re-placed, not rebuilt). The full note stays at its `/vault/...` route; the Study Run links to it.
- Nav simplifies to: Board (home) · the current module · Review (due cards) · About.

### 3. Flashcard + spaced-repetition engine

- **Deck model:** `{ cardId, module, section, front, back, tags? }`. Decks are static JSON from the pipeline.
- **UI (mockup 3):** counter (`4 / 12`), section label, filter chips (all / core / skim if tags exist), the card, reveal, and **Again / Hard / Good / Easy** with next-interval hints. Keyboard: `space` flip, `1–4` rate, `u` undo, `e` "edit in vault" (links to the note). **Flip animation:** CSS 3D flip (`rotateY`, `transform-style: preserve-3d`, `backface-visibility: hidden`), ~300ms, honoring `prefers-reduced-motion` (crossfade fallback). Respects the QUIET PRECISION system (hairline borders, mono micro-labels, single accent, graph-paper study-notes character in the frame).
- **Scheduler:** SM-2 (Anki-classic) to start — per card `{ ease, intervalDays, due, reps, lapses, lastReviewed }`. Again resets to learning; Easy jumps interval. (FSRS is a possible later upgrade; SM-2 keeps Phase-1 small and is "Anki-like" as asked.) Pure, unit-tested scheduler module (`src/lib/srs/schedule.ts`), independent of storage.
- **State store:** `src/lib/srs/store.ts` — local-first. Reads/writes `localStorage` (per card). When authenticated, mirrors to Supabase and merges on load.

### 4. Sync (Supabase, Vision project, Google auth)

- **Auth:** Supabase Auth, **Google** provider. A sign-in button (Board header + review screen). Anonymous usage is the default; sign-in is optional and only enables sync. On sign-in, `userId = auth.user.id`.
- **Table (additive, in the Vision project):** `cert_srs` — `(user_id uuid, card_id text, cert text, ease real, interval_days real, due timestamptz, reps int, lapses int, last_reviewed timestamptz, updated_at timestamptz, primary key (user_id, card_id))`. **RLS:** a row is readable/writable only by `auth.uid() = user_id`. No other Vision table is touched.
- **Client:** `@supabase/supabase-js` re-added (client-side, anon key + Google client id are public). Publish-admin stays separate and server-side — this client is SRS-only.
- **Merge:** on load (if signed in) fetch the user's rows, merge with local by newest `updated_at` per `card_id`, write the union back both ways; thereafter write-through on each rating (debounced) with offline queue.
- **Privacy:** only SRS scheduling numbers + card ids sync — never note content. Card ids are opaque hashes.

### 5. What stays exactly as-is

Publish-admin, manifest/section publishing + deploy hook, Mermaid rendering, wikilink resolution, the exam runner, recall, miss-log mechanics, vault pull/filter/neutralize. These are consumed by new pages, not reimplemented.

## Security & privacy

- Published-gating unchanged: unpublished modules' decks/quizzes/notes never ship.
- Supabase anon key + Google OAuth client id are publishable; **no** service-role key in the repo. RLS is the only thing standing between users' data — it must be enabled and tested (a user can read only their own rows).
- Google OAuth redirect URLs limited to localhost + the production domain.
- No PII beyond the Google account id Supabase Auth holds; we store no profile data, only SRS rows keyed by `user_id`.

## Phasing (each phase independently shippable to the branch)

- **SF1 — Content pipeline:** parse decks (Anki TSVs) + quizzes from the pulled vault; emit `_study.json`; delete the repo hand-data; keep the old hub rendering off the new index (no UI change yet). Gate test: 20 modules × sections resolve; M01 = 97-ish cards.
- **SF2 — IA + pages:** Module Board + Study Run + section flashcard route, wired to `_study.json`. Old flat hub routes redirect.
- **SF3 — Flashcard UI + SM-2 (local-first):** review screen with flip animation, keyboard, ratings; `localStorage` scheduler; "due" counts feed the Board/Run. No backend yet.
- **SF4 — Sync:** Supabase client + `cert_srs` table + RLS + Google auth; local⊕remote merge; sign-in UI. User actions: create the table/RLS in the Vision project, set up the Google OAuth client, add `PUBLIC_SUPABASE_URL` / `PUBLIC_SUPABASE_ANON_KEY` env.

## What's left to the builder

- Exact quiz-note parse schema (audit `M## Session N Quiz.md` in Phase SF1).
- Whether modules are sequentially locked on the Board (default: unlocked; make it a per-cert flag).
- `core/skim` card tagging only if the Anki TSVs carry a tag column; otherwise the filter is hidden.
- Debounce/offline-queue details for sync write-through.
- The SM-2 constants (starting ease, interval multipliers) — use Anki defaults.

## Open items for Aamir (do not block the design, needed before SF4 ships)

1. Create the Google Cloud OAuth client (web); hand over client id + the authorized redirect URLs to set in Supabase Auth → Providers → Google.
2. Confirm the Vision Supabase project's anon key + URL to use for cert-study (client-side, public).
3. Run the `cert_srs` table + RLS SQL (provided in SF4) in the Vision project.
