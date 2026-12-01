# Cert-Study VP2 — Admin Auth + Publish Tree Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Replace cert-study's Supabase magic-link admin with a password-protected `/admin` that shows the whole Obsidian vault as a folder tree, lets Aamir toggle any note/folder public/private (with inheritance), writes the manifest back to the vault, and fires a cert-study rebuild.

**Architecture:** Ported from vault-admin. Session = HMAC(SESSION_SECRET) cookie. Astro API routes (`prerender=false`) handle login/logout/tree/publish; their logic lives in testable `src/lib/admin/*` functions with thin route wrappers. The tree UI is a React island (`@astrojs/react`) porting vault-admin's `Dashboard.tsx`, skinned in cert-study tokens. Rebuild uses the existing Vercel `DEPLOY_HOOK_URL` (not GitHub Actions dispatch).

**Tech Stack:** Astro 5 + `@astrojs/react` + `@astrojs/vercel` (serverless functions), Node ≥22, `tsx`+`node:test`, GitHub REST (git/trees + contents API), HMAC via `node:crypto`.

**Spec:** `docs/superpowers/specs/2026-12-01-cert-study-vault-publishing-design.md`

## Global Constraints

- No secrets in repo; `SESSION_SECRET`/`DASHBOARD_PASSWORD`/`VAULT_TOKEN`/`SITE_TOKEN`/`DEPLOY_HOOK_URL` in Vercel env only; `.env.example` names-only.
- Every admin API route rejects a request without a valid session (401) before doing anything else.
- Password compared with `timingSafeEqual`; session cookie is `httpOnly`, `SameSite=Lax`, `secure` in production.
- Browser receives vault note/folder **paths** and the manifest only — never note bodies, never tokens.
- Manifest written back must be valid per `loadManifest`; manifest semantics identical to `src/lib/vault/resolve.ts` (VP1).
- `MOCK_VAULT=1` (or absent tokens) serves a fixture tree so the admin UI and tests run with no secret/network.
- Rebuild is best-effort after the manifest commit succeeds; a failed hook never loses the saved manifest.

## Review Focus

1. An unauthenticated request to tree/publish/logout is rejected 401 with no GitHub call — pinned Task 4.
2. A wrong password is rejected 401; a right one sets the cookie; `timingSafeEqual` avoids length/timing leaks — pinned Task 1.
3. `setState` is minimal-diff and inheritance-correct (folder ON → child inherits; child OFF under ON folder → explicit exclude; toggling back prunes the rule) — pinned Task 2.
4. Publish with a stale `manifestSha` → 409 "changed elsewhere", manifest not half-written — pinned Task 3.
5. A malformed manifest in the publish body → 400, nothing written — pinned Task 3/4.

---

## Task 1: Session auth

**Files:** Create `src/lib/admin/auth.ts`, `src/lib/admin/auth.test.ts`.

**Interfaces:**
- Produces: `COOKIE_NAME: string` (`'cert_study_session'`); `sessionToken(): string` (HMAC-SHA256 of a fixed message with `SESSION_SECRET`); `safeEqual(a, b): boolean`; `isValidSession(cookieValue: string | undefined): boolean`.

Port from `~/Projects/vault-admin/src/lib/auth.ts` (rename cookie).

- [ ] Step 1: Failing tests — `sessionToken` throws without `SESSION_SECRET`; with it set, `isValidSession(sessionToken())` is true and `isValidSession('x')`/`isValidSession(undefined)` false; `safeEqual` false for different-length inputs.
- [ ] Step 2: Run `npm test -- src/lib/admin/auth.test.ts` → FAIL.
- [ ] Step 3: Implement `src/lib/admin/auth.ts`.
- [ ] Step 4: Run → PASS.
- [ ] Step 5: Commit `feat(vp2): port session auth`.

## Task 2: Manifest mutation (toggle/inheritance)

**Files:** Create `src/lib/vault/manifest.ts`, `src/lib/vault/manifest.test.ts`.

**Interfaces:**
- Consumes: `resolvePublishState`, `isHardBlocked`, `Manifest` from `src/lib/vault/resolve.ts` (VP1).
- Produces: `effectiveState(relPath, manifest): boolean` (= `resolvePublishState`); `isExplicit(path, manifest): boolean`; `setState(manifest, relPath, on): Manifest` (minimal-diff: prune self+descendants from both lists, then add an entry only if inheritance doesn't already yield `on`); `countPublished(paths, manifest): number`.

Port `setState`/`countPublished` from `~/Projects/vault-admin/src/lib/manifest.mjs`; `effectiveState` re-exports VP1's resolver (DRY — do not duplicate the matching logic).

- [ ] Step 1: Failing tests — toggling a folder ON publishes its descendants (`effectiveState` true, folder in `published`); toggling a child OFF under an ON folder adds it to `excluded`; toggling that child back ON prunes the exclude rather than adding a redundant publish; `countPublished` counts only effectively-on paths; `isExplicit` true only for a path literally in a list.
- [ ] Step 2: Run `npm test -- src/lib/vault/manifest.test.ts` → FAIL.
- [ ] Step 3: Implement `src/lib/vault/manifest.ts`.
- [ ] Step 4: Run → PASS.
- [ ] Step 5: Commit `feat(vp2): manifest mutation + inheritance`.

## Task 3: Admin GitHub client + publish logic

**Files:** Create `src/lib/admin/github.ts`, `src/lib/admin/publish-service.ts`, `src/lib/admin/publish-service.test.ts`.

**Interfaces:**
- Produces in `github.ts`: `gh<T>(path, token, init?)`, `GitHubError`, `requireToken(name)`, `VAULT_REPO`/`VAULT_BRANCH`/`SITE_REPO` consts (port from vault-admin `github.ts`).
- Produces in `publish-service.ts`:
  - `listVaultTree(deps): Promise<{ notes: string[]; manifest: Manifest; manifestSha: string | null }>` — via GitHub git/trees (filter `.md`, drop `isHardBlocked`) + read `.publish/manifest.json`; `deps` injects the `gh` fn + env so it is testable with a fake.
  - `savePublish(deps, body: { manifest: unknown; manifestSha: string | null }): Promise<{ ok: true; sha: string; dispatched: boolean } | { error: string; status: number }>` — validates `loadManifest(body.manifest)`; PUTs the manifest to the vault (passing `manifestSha` for optimistic concurrency); maps GitHub 409/422 → `{ status: 409 }`; then best-effort `triggerRebuild(deployHookUrl)`.
  - `triggerRebuild(deployHookUrl): Promise<boolean>` — POST the Vercel deploy hook; false on failure.

Network `gh` is not unit-tested; `listVaultTree`/`savePublish` are tested with an injected fake `gh` and a fake fetch for the hook.

- [ ] Step 1: Failing tests — `savePublish` with a malformed manifest → `{ status: 400 }` and no PUT attempted; a fake `gh` that throws `GitHubError(409)` on PUT → `{ status: 409 }`; a successful PUT then a failing hook → `{ ok: true, dispatched: false }`; `listVaultTree` filters hard-blocked and non-`.md` paths and parses the manifest.
- [ ] Step 2: Run `npm test -- src/lib/admin/publish-service.test.ts` → FAIL.
- [ ] Step 3: Implement `github.ts` + `publish-service.ts`.
- [ ] Step 4: Run → PASS.
- [ ] Step 5: Commit `feat(vp2): admin github client + publish service`.

## Task 4: Admin API routes

**Files:** Create `src/pages/api/admin/login.ts`, `logout.ts`, `tree.ts`, `publish.ts` (all `prerender=false`); create `src/lib/admin/mock.ts` (fixture tree+manifest for `MOCK_VAULT=1`); create `src/lib/admin/routes.test.ts`. Remove the Supabase-era `src/pages/api/admin/session.ts` and `src/pages/api/admin/rebuild.ts`.

**Interfaces:**
- Consumes: Tasks 1–3.
- Each route: `login` (POST, body `{password}`, `timingSafeEqual` vs `DASHBOARD_PASSWORD`, sets cookie); `logout` (POST, clears cookie); `tree` (GET, 401-gated, returns `listVaultTree()` or mock); `publish` (POST, 401-gated, calls `savePublish`). Cookies via Astro's `cookies` API; 401 before any token use.
- Extract the gate into `requireSession(request): boolean` so the test drives it without Astro.

- [ ] Step 1: Failing tests — `requireSession` false for a request with no/invalid cookie, true for a valid one; a `handleLogin` helper returns 401 on wrong password and a `Set-Cookie` on right; with `MOCK_VAULT=1`, the tree handler returns the mock notes.
- [ ] Step 2: Run `npm test -- src/lib/admin/routes.test.ts` → FAIL.
- [ ] Step 3: Implement the route handlers (thin wrappers over lib helpers), `mock.ts`, and delete the two Supabase endpoints.
- [ ] Step 4: Run → PASS; run `npm run build` and confirm the four `/api/admin/*` functions bundle.
- [ ] Step 5: Commit `feat(vp2): admin API routes + mock + drop supabase endpoints`.

## Task 5: Admin UI (password login + publish tree island)

**Files:** Add `@astrojs/react` (exact version) to `package.json` + `astro.config.mjs`; create `src/components/admin/PublishTree.tsx` (port vault-admin `Dashboard.tsx` tree: `buildTree`, `Folder`, `Switch`, `isExplicit`, filter, toggle, publish/rebuild buttons, using `src/lib/vault/manifest.ts`); rewrite `src/pages/admin/index.astro` to render a password-login view + the `PublishTree` island; create `src/styles/admin.css` (cert-study tokens); remove `src/components/AdminPanel.astro` (magic-link). Create `src/components/admin/tree.test.ts` for `buildTree`.

**Interfaces:**
- Consumes: `/api/admin/*` (Task 4), `src/lib/vault/manifest.ts` (Task 2).
- Produces: a working `/admin` — unauthenticated shows the password form (posts to `/api/admin/login`); authenticated shows the tree + Publish/Rebuild.

- [ ] Step 1: Failing test — `buildTree(['A/b.md','A/c/d.md','e.md'])` yields a folder `A` with note `b`, subfolder `c` with note `d`, and a root note `e` (pure function extracted to a `.ts` the test imports).
- [ ] Step 2: Run `npm test -- src/components/admin/tree.test.ts` → FAIL.
- [ ] Step 3: Implement the island (importing `buildTree` from the tested module), the `/admin` page, styles, wire React; remove `AdminPanel.astro`.
- [ ] Step 4: Run → PASS; `npm run build`; then with `MOCK_VAULT=1` serve and confirm (browser) the tree renders and a toggle flips state.
- [ ] Step 5: Commit `feat(vp2): password-login admin + publish tree island`.

---

## Notes for the executor

- `effectiveState` must not re-implement matching — it re-exports VP1's `resolvePublishState`. A second copy that drifts is a privacy bug.
- Keep route handlers thin; all logic that a test needs lives in `src/lib/admin/*`.
- The Supabase publish filter in cert/library/note pages is NOT touched here — it's removed in VP4. It no-ops (shows all) when Supabase env is unset, which it is on this branch.
- `@astrojs/react` pulls React; pin exact versions ≥2 weeks old (e.g. `react@18.3.1`).
