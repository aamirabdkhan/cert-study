# cert-study — setup & publishing

cert-study is a static Astro site on Vercel. Its **notes come from Aamir's private
Obsidian vault** (`obsidiansync`), filtered at build time by a publish manifest; its
**cert study tools** (flashcards, quizzes, timed exams, recall, miss-log) are
repo-based and always available. A password-protected `/admin` controls what ships.

There is **no database** — publishing state lives in two files inside the vault:
`.publish/manifest.json` (what's public) and `.publish/site.json` (the section layout).

## How publishing works

1. Open `/admin` on the live site and sign in with the dashboard password.
2. **Publish tab** — the whole vault as a folder tree. Toggle any note or folder
   public/private (folders cascade; toggle a child off to carve it out). Default is
   **private** — nothing ships unless you turn it on.
3. **Sections tab** — create named sections ("Cert Writeups", "Study Notes"), assign
   vault folders/notes into them, and order sections/items with the ↑/↓ controls.
4. **Publish changes** writes `manifest.json` + `site.json` back to the vault and fires
   a Vercel rebuild. **Rebuild** re-triggers a build without manifest changes (use it
   after editing an already-published note's content in Obsidian).

A note appears on the site only if it is **published** (manifest) **and** placed in a
section — published-but-unplaced notes fall into a default "Notes" section.

## Environment variables (Vercel → Settings → Environment Variables)

All server-side; never commit real values. See `.env.example` for names.

| Name | Purpose |
|---|---|
| `VAULT_TOKEN` | GitHub PAT with **read+write** on the vault repo (reads the tree, writes the manifest/site files). |
| `DASHBOARD_PASSWORD` | The `/admin` login password. |
| `SESSION_SECRET` | Random secret signing the admin session cookie. |
| `DEPLOY_HOOK_URL` | Vercel deploy hook (Settings → Git → Deploy Hooks) fired on publish/rebuild. |
| `VAULT_REPO` | Optional; defaults to `lindowsync/obsidiansync`. |
| `VAULT_BRANCH` | Optional; defaults to `main`. |
| `PUBLIC_SUPABASE_URL` | Optional public URL for SRS sync. |
| `PUBLIC_SUPABASE_ANON_KEY` | Optional publishable Supabase anon key for SRS sync. |
| `PUBLIC_GOOGLE_CLIENT_ID` | Optional publishable Google OAuth client ID. |

With **no** `VAULT_TOKEN`, local `npm run build`/`npm run dev` use a bundled fixture
vault (and `MOCK_VAULT=1` serves a fixture tree in the admin) — so development needs no
secret and no network.

## Local development

```bash
npm install
npm run dev           # fixture vault; set MOCK_VAULT=1 SESSION_SECRET=… DASHBOARD_PASSWORD=… to exercise /admin
npm test              # unit tests (no network, no secret)
npm run build         # pulls the vault (or fixture) then builds
```

## Notes

- Private material (courseware, others' notes) never ships: the manifest defaults to OFF
  and system folders (`.obsidian`, `.trash`, …) are hard-blocked; links to unpublished
  notes are neutralized so private titles don't leak.
- Supabase has been removed — publishing no longer depends on any database.

## Optional SRS sync with Google

No account is needed to study: without the two Supabase values, cards stay only in
browser local storage and no Supabase client is used.

1. In Google Cloud Console, create an OAuth **Web application** client. Add local
   development and production redirect URLs, including `http://localhost:4321` and
   `https://cert-study-plum.vercel.app`.
2. In the Vision Supabase project, open **Authentication → Providers → Google** and
   enable it. Copy Google client ID and secret there; do not put the secret in this repo.
3. In Vercel, set `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`, and
   `PUBLIC_GOOGLE_CLIENT_ID`. These are publishable browser values. Never set a
   Supabase service-role key in this site.
4. Run [`docs/sql/cert_srs.sql`](sql/cert_srs.sql) in the **Vision** project SQL editor.
   It enables RLS so each authenticated user can only read/write rows with their own
   `auth.uid()`.
