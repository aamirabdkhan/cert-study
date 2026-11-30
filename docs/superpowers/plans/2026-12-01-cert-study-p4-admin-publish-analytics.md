# Cert-Study App — P4: Admin + Publish Filter + Analytics

> Executed autonomously by codex per task; driver runs `npm test` + `npm run build` and commits on green. TDD where logic exists.

**Spec:** §9. **IMPORTANT — external wiring is a user handoff:** the Supabase project, its env vars, and the Vercel deploy hook require Aamir's accounts. P4 CODE is built now so it compiles and runs with graceful no-ops when env is absent; activation steps are documented in `docs/P4-SETUP.md` (create in Task 4) for Aamir to complete on waking.

**Global constraints:** no secrets in the repo (env only); admin gated to Aamir's email allow-list; build must succeed with NO Supabase env set (degrade gracefully).

### Task 1: Supabase client (env-guarded)
Files: `src/lib/supabase.ts`, test `src/test/supabase.test.ts`.
Produces: `getSupabase()` → client from `SUPABASE_URL`/`SUPABASE_ANON_KEY` (import.meta.env), or `null` if unset; `isConfigured():boolean`. Add `@supabase/supabase-js` to package.json deps (do NOT run npm install — offline; note in P4-SETUP that `npm install` is needed). Guard all usage so missing env never breaks build/runtime.
TDD: `isConfigured()` false when env unset; `getSupabase()` returns null then. RED→GREEN.

### Task 2: Publish manifest + build-time filter
Files: `src/lib/publish.ts`, test `src/test/publish.test.ts`.
Produces: `publishedSlugs():Promise<Set<string>|null>` — reads a `published_content` table via Supabase if configured, else returns null (meaning "show all" in dev). `isPublished(slug, set):boolean` (null set → true). Apply in `getStaticPaths` of note/cert routes so unpublished slugs are excluded when a manifest exists. **Safety: default-deny only when a manifest is present; dev with no Supabase shows all local seed content.**
TDD: `isPublished('x', new Set(['x']))` true; `isPublished('y', new Set(['x']))` false; `isPublished('y', null)` true. RED→GREEN.

### Task 3: Admin page (Aamir-only, phone-friendly)
Files: `src/pages/admin/index.astro` + client script; `src/lib/admin.ts`.
Behavior: Supabase magic-link sign-in; after auth, if email ∈ allow-list (env `ADMIN_EMAIL`), show a mobile-friendly list of all content slugs with publish/unpublish toggles writing to `published_content`; a "Rebuild" button hitting the Vercel deploy hook (`DEPLOY_HOOK_URL` env). If Supabase unconfigured, show a clear "admin not configured — see docs/P4-SETUP.md" message. No secrets in client bundle beyond the public anon key.
Verify: build succeeds with env unset (shows the not-configured state). Commit.

### Task 4: Analytics + setup docs
- Confirm Vercel Web Analytics enabled in `astro.config.mjs` adapter (`webAnalytics:{enabled:true}` — already set in P1); add the `@vercel/analytics` note if needed.
- Write `docs/P4-SETUP.md`: exact steps for Aamir — create Supabase project, run the `published_content` table DDL (include the SQL), set env vars in Vercel (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `ADMIN_EMAIL`, `DEPLOY_HOOK_URL`), create the Vercel deploy hook, run `npm install` (for `@supabase/supabase-js`). 
Commit.
