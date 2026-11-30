# Cert-Study App — Design Document

**Date:** 2026-12-01
**Status:** Draft for approval
**Owner:** Aamir (`linuxaamir@gmail.com`, GitHub `aamirabdkhan`)
**Supersedes:** the Quartz site at `aamirabdkhan.github.io/vault-site` (for the study-tool role)

---

## 1. Intent & why

A reusable, mobile-first **cert-study web app** that replaces the current Quartz vault site for the
study-tool role. It serves two audiences from one product:

- **Aamir** — studies on his phone; needs fast access to notes, flashcards, quizzes, and a realistic
  timed practice exam.
- **Juniors** — handed a link so they inherit the whole study system (notes + decks + exams) instead
  of rebuilding it from scratch; can test themselves and (optionally) track their scores.

Why now: the CEH v13 content is complete (20 modules, 1,926 flashcards, 1,316 quiz questions, 20
finals) but the current site is hard to navigate on mobile *and* desktop, and the publishing pipeline
(2 repos + a separate Vercel toggle dashboard + manual per-note toggling) is painful to manage. The
exam-prep sprint also needs a real timed exam runner that doesn't exist yet.

**Success looks like:** Aamir opens the app on his phone, taps into CEH, and is reviewing flashcards or
sitting a 4-hour mock in two taps; he can toggle what's public from his phone; a junior opens the same
link and gets a clean, self-explanatory study system; and dropping in a second cert later "just works."

## 2. Goals

- Mobile-first UX for reading notes, flashcards, MCQ quizzes, and a **timed 4-hour / 125-Q exam runner**.
- **Reusable across certs** — a cert is a content folder; new cert = new folder, no code changes.
- **Phone-usable admin** to control what is published, replacing the heavy toggle-dashboard pipeline.
- Preserve + strengthen the portfolio/reading role: **public and shareable** (Aamir plans to post
  notes on social media) — clean URLs, fast public pages, good SEO + social share cards (OG images).
- **Visitor analytics** so Aamir can see *who/how many* use the site (traffic, top pages, countries,
  devices) — NOT per-user accounts or score tracking.
- Carry over the existing flashcard + MCQ engine *logic* (don't lose working behavior).
- Visual identity per the locked **"Annotated Notebook"** direction (§6).

## 3. Non-goals

- Not rebuilding Quartz features that don't serve studying (graph view, automatic backlinks) unless
  they prove needed later.
- Not an authoring tool — notes are still written in **Obsidian**; the app consumes them.
- **No user accounts / no login for juniors / no exam-result database.** (Aamir explicitly does not
  want to track takers.) Exam results + in-progress state are **local-only** (the taker's own browser,
  for same-session review); they are not collected or synced.
- Not a public multi-tenant SaaS — but it IS public and shareable (social media); just no sign-in.
- Project A (generating the 625 practice-exam questions) is a **content workstream**, not app code;
  the app only consumes exam content. Tracked here as a dependency (§10), specced/executed separately.

## 4. Anti-goals (failure even if it technically works)

- A generic AI-SaaS dashboard look (gradient blobs, card soup, pill overload). Fails the design bar.
- Private/unpublished notes leaking into the public deployment. **Safety invariant, hard requirement.**
- An admin that only works on desktop.
- A CEH-hardcoded app that needs code edits to add another cert.
- Heavier to manage than today.

## 5. Approaches considered

1. **Stay on Quartz, fix it.** Reuse everything; add a dashboard homepage, cert hubs, mobile nav,
   extend `mcq.mjs` into an exam runner. *Rejected:* the note-tree model is the root of the nav pain;
   app-like UX fights Quartz's layout; the heavy pipeline stays.
2. **Rebuild as an Astro app (CHOSEN).** Purpose-built app reading the same markdown; notes render as
   readable pages, but cert dashboards + the three engines are first-class, mobile-first features.
   Fixes nav at the root, reusable by design, one repo, simpler publishing. Cost: rebuild the engines
   (logic ports from the existing `.mjs`).
3. **Hybrid (Quartz for notes + separate study-app).** *Rejected:* two sites = worse management, the
   opposite of the goal.

**Hosting/data sub-decision (chosen): Vercel + Supabase.** Same stack Aamir already runs (Waqt, Day
Log). Over pure static Pages because the phone-admin and junior score-tracking need auth + persistence.

## 6. Visual system — "The Annotated Notebook"

Philosophy: Quiet Precision (Seijaku/Yūgen) foundation + one character decision — the app feels like a
top student's meticulously organized, annotated study notebook. **Precision in the system, humanity in
the expression.**

- **70% calm foundation:** restraint, negative space, thin rules over cards, alignment & rhythm.
- **20% information/detail:** progress, counts, codes, states, per-domain breakdowns.
- **10% character:** technical notation *as* decoration (module codes `M06 · H1`, exam code `312-50`,
  mono timer, progress), a few hand-feel touches (a circled key term, a margin note, subtle dot-grid on
  select surfaces). Used sparingly. **No literal Spider-Man, no kanji/red-circle cosplay.**

**Tokens (define on `:root`, flip for light/dark):**
- Color = punctuation. Base ink `#131822` (dark, matches existing flashcard engine) / warm paper
  (light). Text ink/charcoal. **One vermillion-red accent (`~#e2362f`)**, *reserved* for the
  live/critical state: running exam timer, the live dot, a flagged question/miss. Never a red panel.
- Type = architecture, three voices: **editorial display** (cert/module titles), **humanist sans body**
  (long-form note reading, max legibility), **mono** (codes, timer, progress, keyboard hints, margin
  notes). Pick free faces (e.g., a grotesque/display + a readable sans + a mono); final faces chosen in
  the plan.
- Surfaces: hairline rules, generous spacing, optional dot-grid texture on headers/empty states.
- Motion: explains (enter/leave/save/timer), never decorative. Respect `prefers-reduced-motion`.
- Accessibility: AA contrast, ≥44px targets, visible focus, full keyboard for study modes.

Reference mockups: `.superpowers/brainstorm/1666947-1796065914/content/hub-exam.html` (approved).

## 7. Information architecture & navigation (the #1 pain)

Kill the folder-tree. Intent-based IA:

- **Top level:** `Certs` (each cert = a hub), `Library` (readable notes), `About` (portfolio).
- **Cert hub** = command center: progress (e.g., 14/20), module list, and three launch targets →
  **Flashcards · Quizzes · Practice Exam**.
- **Mobile:** vertical stack, thumb-reachable, one focused action per screen; persistent lightweight
  nav; search always available.
- **Study modes are full-screen focused destinations** (minimal chrome).

## 8. The three engines

Logic ports from existing `~/Projects/vault-site/lib/flashcard.mjs` and `lib/mcq.mjs` (parse notes with
tagged flashcards / `ANSWER KEY` tables) into framework-appropriate Astro/TS components.

1. **Flashcards** — focused card, flip, keyboard + swipe, CORE/SKIM awareness, per-deck. Saves juniors
   from setting up Anki.
2. **MCQ quizzes** — renders any note with an `ANSWER KEY` table (your Session quizzes + finals) as an
   interactive quiz; immediate or end-of-set feedback; per-question explanation.
3. **Practice Exam runner (new, signature screen)** — stitches 125 questions into one timed sitting:
   - Mono **4-hour countdown**; red live-dot.
   - `Q n / 125`, flag-for-review, **1–125 navigator grid**.
   - **Pause/resume** (in-progress attempt persisted in `localStorage`, per-device, not synced).
   - **Submit → score + per-domain (blueprint) breakdown + review wrong answers** — shown in-session;
     a short local history (last few attempts) may live in `localStorage`. Nothing leaves the browser.
   - Exam definitions are content (§10): 5 sets for CEH (Day 7, Day 14 ×2, Day 21 ×2).
4. **Recall drill** — turns `/recall` sheets (blank-page prompts) into an active-recall exercise:
   show prompt → user thinks/writes → reveal model answer. Matches Aamir's study method. Parses the
   existing recall notes; reveal via the notes' `<details>` convention.
5. **Miss-log review** — collects graded misses (from `/grade` output / Miss-Log notes) into a
   "weak areas" review deck; same card UI as flashcards, sourced from the miss-log instead of a deck.

## 8.5 Content rendering (reading features) — REQUIRED

The app must render notes as faithfully as Quartz did (vault-wide counts in parentheses):

- **Code blocks (282 notes):** syntax highlighting + copy button.
- **Images (475 PNGs):** responsive, lazy-loaded, tap-to-zoom lightbox (mobile-critical).
- **Tables (271):** mobile-friendly (horizontal scroll / stacking). MCQ answer-key tables included.
- **Callouts (75):** Obsidian `> [!note]` callout rendering. **Collapsibles (21):** `<details>`.
- **Wikilinks (314):** resolution to app routes; broken-link handling.
- **LaTeX math (15):** KaTeX.
- **Backlinks:** lightweight "what links here" on note pages (vault is heavily interlinked).
- **Canvas (1) + Excalidraw (3):** export to image at build; no canvas engine.

## 9. Architecture, content pipeline & data

- **App:** Astro on **Vercel** (SSR where useful; static where possible).
- **Content source of truth:** Obsidian vault → private repo (keep `obsidiansync`). Notes are markdown
  with the existing house frontmatter + flashcard/MCQ conventions.
- **Content model (reusable):** `content/certs/<cert>/…` — notes, derived decks, derived quizzes, and
  `exams/*.json|md` exam definitions; a per-cert `cert.json` manifest (title, code, modules, blueprint
  weights). Adding a cert = adding a folder.
- **Publishing (safety-first):** build-time filter. A single Supabase table holds the published slug
  list; **private notes never ship** unless toggled on. Admin toggles a row → a **Vercel deploy hook**
  rebuilds. (Simpler, phone-friendly successor to the current manifest-in-git + toggle-dashboard.)
- **Auth:** Supabase Auth (magic-link) **for Aamir only** — it gates the admin page. **No sign-in for
  visitors or juniors**; the site is open to read and to take quizzes/exams.
- **Data (Supabase):** just `published_content` (+ the admin allow-list of one). **No `exam_attempts`,
  no `profiles`, no user data.** Tracking is explicitly out of scope.
- **Visitor analytics:** Vercel Web Analytics (zero-config, privacy-friendly, already on Vercel) —
  gives Aamir visitors, top pages, countries, devices. No cookies/accounts. (Swap to Plausible/Umami
  later if more depth is wanted.)
- **Deploy/safety:** new repo `cert-study` (Vercel project); work on a branch; preview deploy is the
  review env; follow the `redesign-deployment-guardrail` memory (write `DEVELOPMENT & DEPLOYMENT.md`
  before touching deploy config). The old Quartz site stays live until this is ready.

## 10. Dependency — Project A: practice-exam question generation

Separate content workstream (own spec/plan). Generates **5 × 125 = 625 questions**, same syllabus
topics as studied, **fresh scenarios/wording** (not copied from the existing module quizzes):
- Day 7: M01–M06 · Day 14 Set 1: M07–M12, Set 2: M01–M12 · Day 21 Set 1: M13–M18, Set 2: M01–M18.
- Grounded in the module notes (via codex), deduped against existing quiz questions, blueprint-weighted,
  stored as exam-definition content the runner consumes. Can be practiced on the *current* Quartz site
  (existing MCQ engine) in the interim so Day 7 isn't blocked by the app build.

## 11. Phasing (proposed)

1. **P1 — App skeleton + content pipeline + visual system + reading features** (Astro on Vercel,
   tokens, nav, cert hub, note reading with §8.5 rendering: code/images/tables/callouts/wikilinks+
   backlinks/math, SEO + social share cards). 2. **P2 — Flashcard + MCQ engines** (port logic). 3. **P3
   — Exam runner + Recall drill + Miss-log review** (local results only). 4. **P4 — Phone admin +
   publish flow** (Aamir-only Supabase magic-link + published table + deploy hook) **+ Vercel
   Analytics.** 5. **P5 — Cutover** (point domain, retire Quartz study-role). Project A runs in
   parallel, feeding P3.

## 12. Left to the builder

- Final type faces + exact token values (within §6).
- Astro rendering choices (SSR vs SSG per route), component breakdown.
- Supabase schema details, RLS policies, deploy-hook wiring.
- Reuse specifics when porting `flashcard.mjs` / `mcq.mjs`.
- Exact mobile nav pattern (bottom bar vs sheet) — prototype in the plan.

## 13. Open questions for Aamir (if any surface in review)

Tracked after the builder-check pass.
