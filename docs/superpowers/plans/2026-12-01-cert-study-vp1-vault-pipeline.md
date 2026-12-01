# Cert-Study VP1 — Vault Content Pipeline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** At build time, fetch Aamir's private Obsidian vault, keep only the notes the manifest publishes, and render them through cert-study's existing markdown pipeline — so the public site's notes come from the vault (default-OFF, private-safe), with no admin yet.

**Architecture:** A prebuild script (`scripts/vault-pull.ts`) fetches `obsidiansync` as a tarball via the GitHub API (server-side `VAULT_TOKEN`), applies the `.publish/manifest.json` filter (ported `resolve`/`scan`/`links` libs), transforms flashcard/MCQ fences, neutralizes links to unpublished notes, and writes the survivors into a gitignored `src/content/vault/` collection that Astro renders with the current remark/rehype chain. With no token (dev/CI), a bundled fixture vault is used so builds and tests never need network or secrets.

**Tech Stack:** Astro 5 (`output: 'static'`), `@astrojs/vercel`, Node ≥22, `tsx` + `node:test`, GitHub REST tarball API.

**Spec:** `docs/superpowers/specs/2026-12-01-cert-study-vault-publishing-design.md`

## Global Constraints

- No secrets in the repo; `VAULT_TOKEN`/`SITE_TOKEN`/`DASHBOARD_PASSWORD`/`SESSION_SECRET` live only in Vercel env, names-only in `.env.example`.
- Manifest default is **OFF**; `resolvePublishState` governs every path; hard-block `.obsidian .git .trash .makemd .space .publish`.
- The browser never receives note bodies for unpublished notes, nor tokens.
- Build with no `VAULT_TOKEN` must succeed offline against the fixture (no network, no secret).
- Ported manifest semantics must stay identical to vault-site `resolve.mjs` (longest match wins; exact file outranks folder of equal length; tie → excluded; hard-block → false).
- Generated `src/content/vault/` is gitignored and reproducible; never hand-edited.
- Reuse by porting, not rewriting: `~/Projects/vault-site/scripts/lib/{resolve,scan,links,mcq,flashcard}.mjs`, `~/Projects/vault-admin/src/lib/github.ts`.

## Review Focus

1. A hard-blocked or unpublished path listed in `published[]` still never ships — pinned in Task 1 (`resolvePublishState` returns false for hard-block regardless of manifest).
2. A published note linking to an unpublished note → link text neutralized, target title not leaked — pinned in Task 3.
3. Build with no `VAULT_TOKEN` → fixture used, exit 0, no network call — pinned in Task 4 and Task 5.
4. A manifest/tarball that is missing or malformed fails the build loudly (non-zero exit), never ships a half-empty site silently — pinned in Task 5.
5. A published note whose embed/attachment is missing renders without crashing the build — pinned in Task 5.

---

## Task 1: Port manifest resolution

**Files:**
- Create: `src/lib/vault/resolve.ts`
- Test: `src/lib/vault/resolve.test.ts`

**Interfaces:**
- Produces: `loadManifest(json: unknown): { published: string[]; excluded: string[] }`; `isHardBlocked(relPath: string): boolean`; `resolvePublishState(relPath: string, manifest: Manifest): boolean` where `Manifest = { published: string[]; excluded: string[] }`.

Port logic verbatim from `~/Projects/vault-site/scripts/lib/resolve.mjs` (TypeScript types added; behavior unchanged).

- [ ] **Step 1: Write failing tests** covering: default OFF (unlisted path → false); exact file published → true; folder published → descendant true; deeper `excluded` under a published folder → false; equal-length tie → excluded wins; hard-blocked path under a published folder → false; `loadManifest` rejects non-array `published`.
- [ ] **Step 2: Run tests, verify they fail** — Run: `npm test -- src/lib/vault/resolve.test.ts` · Expected: FAIL (module not found).
- [ ] **Step 3: Implement** `src/lib/vault/resolve.ts` porting `resolve.mjs` (`HARD_BLOCK` set, `matchLen`, `resolvePublishState`, `loadManifest`, `isHardBlocked`).
- [ ] **Step 4: Run tests, verify pass** — Expected: PASS.
- [ ] **Step 5: Commit** — `feat(vp1): port manifest resolution to src/lib/vault/resolve.ts`.

## Task 2: Port vault scan

**Files:**
- Create: `src/lib/vault/scan.ts`
- Test: `src/lib/vault/scan.test.ts`
- Create fixture: `src/test/fixtures/vault/` (a tiny tree: `Notes/a.md`, `Notes/sub/b.md`, `img/pic.png`, `.obsidian/x.json`, `.publish/manifest.json`)

**Interfaces:**
- Produces: `walkVault(rootAbs: string): string[]` (posix relpaths); `isEligibleNote(rootAbs: string, relPath: string): boolean`; `isAttachment(relPath: string): boolean`; `findEmbeds(markdown: string): string[]`.

Port from `~/Projects/vault-site/scripts/lib/scan.mjs`.

- [ ] **Step 1: Write failing tests** against the fixture: `walkVault` returns all files as posix relpaths incl. nested; `isEligibleNote` true for `.md`, false for attachments/system; `isAttachment` true for `.png`; `findEmbeds` extracts `![[x]]`/`![](…)` targets.
- [ ] **Step 2: Run, verify fail** — Run: `npm test -- src/lib/vault/scan.test.ts` · Expected: FAIL.
- [ ] **Step 3: Implement** `src/lib/vault/scan.ts` porting `scan.mjs`.
- [ ] **Step 4: Run, verify pass.**
- [ ] **Step 5: Commit** — `feat(vp1): port vault scan + test fixture`.

## Task 3: Port link neutralization

**Files:**
- Create: `src/lib/vault/links.ts`
- Test: `src/lib/vault/links.test.ts`

**Interfaces:**
- Produces: `neutralizeLinks(markdown: string, isTargetPublished: (target: string, isEmbed: boolean) => boolean): { text: string; count: number }`.

Port from `~/Projects/vault-site/scripts/lib/links.mjs`.

- [ ] **Step 1: Write failing tests**: a `[[Published]]` link with a published target survives; a `[[Secret]]` link whose target is unpublished is neutralized to plain text (no private title leak as a link); `count` reflects neutralized links; an embed `![[img.png]]` with a published attachment survives.
- [ ] **Step 2: Run, verify fail** — Run: `npm test -- src/lib/vault/links.test.ts` · Expected: FAIL.
- [ ] **Step 3: Implement** `src/lib/vault/links.ts` porting `links.mjs`.
- [ ] **Step 4: Run, verify pass.**
- [ ] **Step 5: Commit** — `feat(vp1): port link neutralization`.

## Task 4: GitHub vault fetch with fixture fallback

**Files:**
- Create: `src/lib/vault/fetch.ts`
- Test: `src/lib/vault/fetch.test.ts`
- Create: `.env.example` (add `VAULT_TOKEN=`, `VAULT_REPO=`, `VAULT_BRANCH=`, `MOCK_VAULT=` — names only)

**Interfaces:**
- Produces: `resolveVaultDir(opts?: { token?: string; fixtureDir?: string }): Promise<{ dir: string; source: 'github' | 'fixture' }>` — when a token is present, downloads `${VAULT_REPO}@${VAULT_BRANCH}` tarball from the GitHub API, extracts to a temp dir, returns its path; when absent, returns `fixtureDir` (default `src/test/fixtures/vault`) with `source:'fixture'`.
- Consumes: GitHub constants pattern from `~/Projects/vault-admin/src/lib/github.ts` (`VAULT_REPO`/`VAULT_BRANCH` env defaults).

The GitHub call uses `GET /repos/{repo}/tarball/{ref}` with `Authorization: Bearer <token>`; extract by piping the response to the system `tar -xz` via `child_process` (present in Vercel's Linux build image — no new dependency). Network code is not unit-tested; tests cover the **fixture branch only**.

- [ ] **Step 1: Write failing test**: `resolveVaultDir({})` with no token returns `{ source: 'fixture' }` and a dir that exists and contains `Notes/a.md`; passing an explicit `fixtureDir` honors it.
- [ ] **Step 2: Run, verify fail** — Run: `npm test -- src/lib/vault/fetch.test.ts` · Expected: FAIL.
- [ ] **Step 3: Implement** `src/lib/vault/fetch.ts` (token→tarball extract; no token→fixture). Keep GitHub fetch isolated behind one function so the fixture path needs no network.
- [ ] **Step 4: Run, verify pass.**
- [ ] **Step 5: Commit** — `feat(vp1): vault fetch with fixture fallback + .env.example`.

## Task 5: Pull orchestration script + build wiring

**Files:**
- Create: `scripts/vault-pull.ts`
- Create: `src/lib/vault/transform.ts` (wraps ported `transformFlashcards`/`transformMcq` from vault-site into one `transformNote(md: string): string`)
- Test: `scripts/vault-pull.test.ts`
- Modify: `package.json` (`"build": "node --import tsx scripts/vault-pull.ts && astro build"`; add `"vault:pull"` alias)
- Modify: `.gitignore` (add `src/content/vault/`)

**Interfaces:**
- Consumes: Tasks 1–4 exports.
- Produces: `pullVault(opts: { vaultDir: string; outDir: string }): Promise<{ written: string[]; attachments: string[]; neutralized: number }>` — loads `<vaultDir>/.publish/manifest.json`, keeps `resolvePublishState && isEligibleNote`, resolves referenced attachments, applies `transformNote` then `neutralizeLinks`, writes notes+attachments under `outDir`, returns a summary. Throws on missing/malformed manifest.

Mirrors `~/Projects/vault-site/scripts/filter-vault.mjs` (adapted to write into `src/content/vault/`). The CLI wrapper calls `resolveVaultDir()` then `pullVault({ vaultDir, outDir: 'src/content/vault' })`, prints the summary, exits non-zero on throw.

- [ ] **Step 1: Write failing tests** driving `pullVault` against the Task 2 fixture with a fixture manifest publishing `Notes` but excluding `Notes/sub`: asserts `Notes/a.md` written, `Notes/sub/b.md` **not** written; a missing `manifest.json` throws; a note referencing a missing embed still completes (attachment skipped, no throw).
- [ ] **Step 2: Run, verify fail** — Run: `npm test -- scripts/vault-pull.test.ts` · Expected: FAIL.
- [ ] **Step 3: Implement** `src/lib/vault/transform.ts` and `scripts/vault-pull.ts` (`pullVault` + CLI), wire `package.json` build, gitignore the out dir.
- [ ] **Step 4: Run, verify pass**, then run `npm run vault:pull` with no token and confirm it populates `src/content/vault/` from the fixture.
- [ ] **Step 5: Commit** — `feat(vp1): vault pull orchestration + build wiring`.

## Task 6: Vault content collection + rendering

**Files:**
- Modify: `src/content.config.ts` (add a `vault` collection: `glob({ base: './src/content/vault', pattern: '**/*.md' })`, lenient schema — all frontmatter optional)
- Create: `src/pages/vault/[...slug].astro` (render a vault note through `Base` + the existing remark/rehype chain, same as the cert note page)
- Create: `src/lib/vault/route.ts` (`vaultNoteToRoute(relPath: string): string` — posix relpath → `/vault/<slug-path>`; and the inverse used by `getStaticPaths`)
- Test: `src/lib/vault/route.test.ts`
- Modify: `src/components/Nav.astro` (add a "Notes" link to `/vault` — a simple index listing published vault notes) and create `src/pages/vault/index.astro`

**Interfaces:**
- Consumes: the `vault` collection entries; `vaultNoteToRoute`.
- Produces: routes `/vault/<slug>` for every published vault note, and `/vault` index.

- [ ] **Step 1: Write failing test** for `vaultNoteToRoute`: `Notes/a.md` → `/vault/notes/a`; nested `Notes/sub/b.md` → `/vault/notes/sub/b`; round-trips with the slug parser used by `getStaticPaths`.
- [ ] **Step 2: Run, verify fail** — Run: `npm test -- src/lib/vault/route.test.ts` · Expected: FAIL.
- [ ] **Step 3: Implement** `src/lib/vault/route.ts`, the `vault` collection, `[...slug].astro`, `/vault` index, and the Nav link. Reuse `Base.astro` and the existing markdown pipeline (no new remark/rehype plugins).
- [ ] **Step 4: Run, verify pass**, then `npm run build` (fixture mode) and confirm `dist/vault/notes/a/index.html` exists and renders the note body.
- [ ] **Step 5: Commit** — `feat(vp1): vault content collection, note routes, and Notes index`.

---

## Notes for the executor

- Supabase and the old publish filter are **not** touched in VP1 — they're removed in VP4. VP1's vault notes live at `/vault/*`, parallel to the existing cert pages, so nothing regresses.
- Ported `.mjs` logic becomes `.ts`; keep behavior identical and cite the source file in a header comment.
- The fixture vault (`src/test/fixtures/vault/`) is the contract for every pipeline test and for offline builds — keep it small and stable.
