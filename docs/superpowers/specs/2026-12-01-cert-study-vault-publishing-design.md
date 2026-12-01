# Cert-Study Vault Publishing — Design Doc

**Status:** Draft for approval
**Date:** 2026-12-01
**Supersedes (in part):** the Supabase publish model in `2026-12-01-cert-study-app-design.md` (§ admin/publish). All other parts of that doc (visual system, reading features, flashcard/quiz/exam engines) stand.

## Intent & why

cert-study replaces `vault-site` (Quartz) **fully** as Aamir's public site. The current cert-study admin (Supabase magic-link + a flat list of repo-imported slugs) is weaker than the vault-admin Aamir already built and loves. This redesign makes cert-study's notes come from Aamir's real Obsidian vault and gives it the vault-admin's publishing UX — a **whole-vault folder tree with per-note and per-folder public/private toggles and inheritance** — reskinned in cert-study's "Annotated Notebook" design and folded into cert-study's own `/admin` (one phone-usable app, one login).

The win: Aamir writes in Obsidian as usual; from his phone he flips notes/folders public, hits publish, and cert-study rebuilds showing exactly the selected notes — with cert-study's superior reading experience (heading hierarchy, code-wrap, callouts, wikilinks, backlinks, math) and its study engines (flashcards, quizzes, timed exams) alongside. His two juniors get one link.

## Goals

1. cert-study's **readable notes come from the Obsidian vault** (`lindowsync/obsidiansync`), filtered at build time by `.publish/manifest.json` (default **OFF** — nothing ships unless explicitly published).
2. `/admin` becomes a **password-protected, phone-first folder tree**: toggle any note or folder public/private, with inheritance (publish a folder → descendants follow; explicit vs inherited shown), minimal-diff manifest writes, hard-blocked system folders (`.obsidian`, `.trash`, …).
3. `/admin` also lets Aamir **shape the site's structure**: create/name his own **sections** (e.g. "Cert Writeups", "Study Notes"), assign vault folders/notes into each, and **hand-order** sections, folders, and individual notes by drag (with touch-friendly move controls). This drives the public site's nav + section pages.
4. **Publish** writes the manifest + structure back to the vault repo and triggers a cert-study rebuild; the public site then contains exactly the toggled notes, arranged exactly as curated.
5. cert-study's existing **design system and reading pipeline** render the vault notes (no visual regression — the vault markdown flows through cert-study's remark/rehype chain).
6. **Supabase is removed entirely** (client, `cert_study_published` table, magic-link, current flat admin, `publish.ts` filter).
7. Reuse Aamir's proven code: `resolve.mjs` (manifest semantics), `scan/links/mcq/flashcard` libs from vault-site, and the vault-admin `manifest.mjs` + tree UI.

## Non-goals

- Changing the flashcard / quiz / exam engines — they stay repo-based and **always published** (structured generated content, not vault notes; not in the tree).
- Per-user accounts or analytics beyond the existing Vercel Web Analytics.
- A second deployed app — the admin lives inside cert-study.
- Multi-admin / collaboration — single admin (Aamir), one shared password.

## Anti-goals (failure even if it "works")

- A private vault note (courseware, a friend's notes) ever shipping to the public site. Default-OFF + hard-blocks + manifest tests must guarantee this.
- GitHub tokens (`VAULT_TOKEN`, `SITE_TOKEN`) or the dashboard password reaching the browser. Tokens stay server-side; the browser sees only note/folder **paths** and published state.
- Losing cert-study's reading quality when notes move to the vault source.

## Constraints

- **Security:** The vault is private and contains private material. The browser receives paths + state only, never note bodies in the admin, never tokens. The manifest default is OFF; `resolvePublishState` governs every path; system folders are hard-blocked. A published note that links to an unpublished note has that link **neutralized** (ported from `links.mjs`), so private titles don't leak via link text.
- **Host:** cert-study is Astro (`output: 'static'`) on Vercel with `@astrojs/vercel`. The admin needs server endpoints → Astro API routes with `prerender = false` (serverless functions), same pattern already used by the current `/api/admin/*`.
- **No secrets in the repo.** `VAULT_TOKEN`, `SITE_TOKEN`, `DASHBOARD_PASSWORD`, `SESSION_SECRET` live only in Vercel env. `.env.example` documents names only.
- **Vault pull at build** must work in Vercel's build container (network + token available at build time).

## Approaches considered

- **A — Reuse the standalone vault-admin, repoint it at cert-study.** Fastest (zero new admin UI), but leaves two deployed apps and a second login; the admin's look stays Next.js, not cert-study's. Rejected: Aamir wants one phone app in the cert-study design.
- **B — Port the vault-admin UX into cert-study `/admin`; vault becomes cert-study's note source. (CHOSEN)** One app, one login, cert-study skin, Supabase gone. Costs: port the React tree to an Astro island + rewrite the Next API routes as Astro endpoints + add a vault-pull build step. ~60% is porting code Aamir already wrote.
- **C — Keep repo-content model, just prettier flat admin.** Rejected: never gives whole-vault access or folder publishing, which is the whole point.

**Chosen: B, with cert-study fully replacing vault-site.**

## Architecture

### 1. Content pipeline (build time)

A prebuild step (runs before `astro build`) materializes the published vault into a cert-study content collection:

1. **Fetch the vault** `lindowsync/obsidiansync@main` using `VAULT_TOKEN` (GitHub tarball API → extract to a temp dir; no full git clone needed). *Ported concept from vault-admin's `github.ts`.*
2. **Load** `.publish/manifest.json` from the vault; **walk** the tree (`scan.mjs`), keep paths where `resolvePublishState(path, manifest)` is true **and** the path is an eligible note (`isEligibleNote`).
3. **Transform** each note: flashcard/MCQ fences (`flashcard.mjs`/`mcq.mjs` — already mirrored in cert-study's engines; reconcile to one copy), then **neutralize links** to unpublished targets (`links.mjs`).
4. **Copy** published notes + referenced attachments into a generated dir (e.g. `src/content/vault/`), gitignored, consumed by an Astro content collection.
5. Astro renders them through cert-study's existing remark/rehype chain (callouts, wikilinks, backlinks, tables, emoji-strip, math) + layout — so reading quality is unchanged.

Path→route mapping and the home note mirror vault-site's scheme (port from `filter-vault.mjs`), adapted to cert-study's routing. Certs (CEH) remain a structured area of the site; general vault notes populate the notes/portfolio area.

**Dev/offline safety:** when `VAULT_TOKEN` is unset (local dev), the pipeline falls back to a fixture/mock tree (reuse vault-admin's `MOCK_TREE` idea) so `npm run build`/tests never require network or secrets.

### 2. Admin (`/admin`, inside cert-study)

- **Auth:** password (`DASHBOARD_PASSWORD`) → signed session cookie (`SESSION_SECRET`, httpOnly, SameSite=Lax). Ported from vault-admin's `auth.ts`. Replaces magic-link.
- **API routes** (Astro, `prerender = false`), ported from vault-admin's Next routes:
  - `POST /api/admin/login`, `POST /api/admin/logout`, `GET /api/admin/status`
  - `GET /api/admin/tree` — returns the vault path list **and** the current `manifest.json` + `site.json` (server reads vault with `VAULT_TOKEN`; browser gets paths + config only, never note bodies).
  - `POST /api/admin/publish` — writes the updated `.publish/manifest.json` **and** `.publish/site.json` to the vault (`SITE_TOKEN` commit) and fires the rebuild.
- **UI:** two tabs, both cert-study-skinned client islands (React via `@astrojs/react`, or a framework-free rewrite if lighter):
  - **Publish tree** — port `Dashboard.tsx`'s folder tree (`buildTree`, `Folder`, `Switch`, inheritance, minimal-diff `setState`/`effectiveState`/`countPublished`).
  - **Sections** — section list + per-section curated tree with create/rename/delete, assign-from-vault, and reorder via drag + up/down move controls (see §3). Needs a small drag/reorder helper; move-controls are framework-free.

### 3. Site structure — admin-controlled sections (`.publish/site.json`)

A second config, `site.json`, lives beside the manifest in the vault and defines the public site's information architecture. Schema (ordered throughout — array position *is* the order):

```jsonc
{
  "version": 1,
  "sections": [
    {
      "id": "cert-writeups",            // stable slug, generated on create
      "title": "Cert Writeups",
      "children": [                      // ordered: folders and notes, hand-arranged
        { "type": "folder", "path": "Certs/OSCP",
          "children": [                  // ordered descendants; seeded from the vault tree, then hand-reordered
            { "type": "note", "path": "Certs/OSCP/intro.md" },
            { "type": "folder", "path": "Certs/OSCP/machines", "children": [ /* … */ ] }
          ]
        },
        { "type": "note", "path": "oneoffs/cheatsheet.md" }
      ]
    }
  ]
}
```

- **Admin "Sections" tab** (alongside the publish tree): create/rename/delete sections; assign vault folders/notes into a section; **drag to reorder** sections, folders, and individual notes. When a folder is first assigned, its children are **seeded** from the vault tree (alpha), then freely reorderable.
- **Mobile-first reordering:** drag works on desktop; every row also carries **up/down move controls** (and indent/outdent where relevant) so reordering is reliable on touch — phone-first is a requirement, and HTML5 drag is unreliable on touch, so move-controls are the primary mechanism, drag the enhancement.
- **Build consumes `site.json`:** generates the nav from section titles/order and a **section landing page** per section, rendering its curated tree (grouped by folder, in the saved order). A note that is published (manifest ON) but assigned to no section falls into a default **"Notes"** bucket so nothing silently disappears. A note in `site.json` but not published does not render (publish gates visibility; structure gates placement/order).
- **Resilience:** `site.json` entries pointing at vault paths that no longer exist are skipped at build and flagged (stale, not fatal). Missing `site.json` → everything published lands in the default "Notes" section.

### 4. Publish / rebuild flow

Admin publish → commit `manifest.json` + `site.json` to `obsidiansync` (`SITE_TOKEN`) → fire the Vercel **deploy hook** (reuse existing `DEPLOY_HOOK_URL`) → cert-study rebuild re-runs the pipeline against the new manifest + structure → public site updates. (If `repository_dispatch` to a separate rebuild is preferred over the deploy hook, that's an interchangeable detail for the plan.)

### 5. Deletions

Remove: `src/lib/supabase.ts`, `src/lib/publish.ts`, the `cert_study_published` table usage, magic-link code in the old admin panel, Supabase from `package.json`, and the publish-filter calls in cert/library/note pages (those pages now get content from the vault pipeline, not a slug filter). Update `docs/P4-SETUP.md` → a new setup doc for the vault/token/password env.

## Reuse map

| Need | Source to port |
|---|---|
| Manifest semantics (resolve, hard-block, match) | vault-site `scripts/lib/resolve.mjs` + vault-admin `manifest.mjs` (reconcile to one) |
| Vault walk / eligible-note / embeds | vault-site `scripts/lib/scan.mjs` |
| Link neutralization | vault-site `scripts/lib/links.mjs` |
| Flashcard / MCQ fence transforms | vault-site `scripts/lib/{flashcard,mcq}.mjs` (reconcile with cert-study engines) |
| Password auth + session | vault-admin `src/lib/auth.ts` |
| GitHub read/write + dispatch | vault-admin `src/lib/github.ts` |
| Tree UI + minimal-diff toggles | vault-admin `src/components/Dashboard.tsx` + `manifest.mjs` |
| Env/mock pattern | vault-admin `.env.example` + `src/lib/mock.ts` |

## Env vars (Vercel, server-side only)

`VAULT_TOKEN` (read obsidiansync), `SITE_TOKEN` (write manifest + trigger), `DASHBOARD_PASSWORD`, `SESSION_SECRET`, `DEPLOY_HOOK_URL` (existing). `VAULT_REPO`/`SITE_REPO`/`VAULT_BRANCH` optional overrides. Supabase vars removed.

## Review focus (inputs the tests must pin)

1. A private/hard-blocked path is never emitted by the pipeline, even if wrongly listed in `published[]`.
2. A published note linking to an unpublished note → link neutralized, no private title leaked.
3. Manifest toggle is minimal-diff and inheritance-correct (folder on → child inherits; child off under on-folder → explicit exclude).
4. Admin API rejects every request without a valid session (tree, publish, logout).
5. Build with no `VAULT_TOKEN` (dev) → mock tree, no network, no secret required; build succeeds.
6. `site.json` ordering round-trips: a hand-dragged order saves and renders in that exact order; a stale path (deleted from vault) is skipped, not fatal; a published-but-unassigned note lands in "Notes".
7. A note assigned to a section but **unpublished** does not render (publish still gates visibility).

## What's left to the builder

- Exact vault path → cert-study route scheme and where general notes vs cert content sit in the IA.
- Whether to keep React (`@astrojs/react`) for the tree + sections islands or rewrite framework-free.
- Which reorder helper for drag (desktop) — move-controls (touch) are framework-free and primary.
- Deploy hook vs `repository_dispatch` for rebuild (both acceptable; pick simplest with existing tokens).
- Reconciling the two copies of flashcard/mcq transform logic into one shared module.
- Exact section landing-page layout within cert-study's design (grouped-by-folder rendering).

## Phasing (for the plan)

- **VP1 — Pipeline:** vault fetch + manifest filter + content collection + render through existing chain + mock fallback. (Site shows published vault notes; no admin yet.)
- **VP2 — Admin auth + publish tree:** password auth + API routes + publish tree UI (cert-study skin) + manifest write + rebuild trigger.
- **VP3 — Sections:** `site.json` schema + build-time nav/section pages + default "Notes" bucket; admin "Sections" tab with create/assign/reorder (drag + move controls), writing `site.json`.
- **VP4 — Cutover:** delete Supabase/old admin/publish filter; new setup doc; point IA so cert-study fully stands in for vault-site.
