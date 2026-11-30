# P4 Activation — Admin + Publish + Analytics

The P4 **code** (Supabase client, publish filter, admin page) is built and env-guarded: the app builds
and runs fine with none of this set (admin shows a "not configured" message; in dev all local content
shows). These steps turn it on in production. ~10 minutes, all on your accounts.

## 1. Install the Supabase client (one-time, needs network)
```bash
cd ~/Projects/cert-study
npm install @supabase/supabase-js
git add package.json package-lock.json && git commit -m "chore: install supabase-js" && git push
```

## 2. Reuse an existing Supabase project (you're at the 2-project limit)
No new project needed — this app only adds ONE isolated table, so host it inside an existing project
(e.g. Waqt or Day Log). It won't touch their data (own table, own RLS policies).
1. supabase.com → open an existing project.
2. Project Settings → API → copy the **Project URL** and the **anon public** key.

> The table in step 3 is prefixed/standalone; if you'd rather keep apps fully separate later, you can
> move it to its own project once a slot frees up — nothing else changes but the two env values.

## 3. Create the publish table
Supabase → SQL Editor → run:
```sql
-- namespaced so it can safely live in a shared Supabase project
create table if not exists cert_study_published (
  slug text primary key,
  published boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table cert_study_published enable row level security;

-- anyone may READ the published list (needed at build time)
create policy "read published" on cert_study_published for select using (true);

-- only you may change it (admin writes happen as your signed-in user)
create policy "admin writes" on cert_study_published for all
  using (auth.jwt() ->> 'email' = '<YOUR_EMAIL>')
  with check (auth.jwt() ->> 'email' = '<YOUR_EMAIL>');
```
Replace `<YOUR_EMAIL>` with your login email.

## 4. Enable magic-link auth
Supabase → Authentication → Providers → Email → enable **Email OTP / magic link**.
Add your production URL (from Vercel) to Authentication → URL Configuration → Redirect URLs.

## 5. Create a Vercel deploy hook
Vercel → your `cert-study` project → Settings → Git → **Deploy Hooks** → create one
(e.g. name "admin-rebuild", branch `main`). Copy the hook URL.

## 6. Set env vars in Vercel
Vercel → project → Settings → Environment Variables (Production), then redeploy:

| Name | Value |
|---|---|
| `SUPABASE_URL` | your Project URL (step 2) |
| `SUPABASE_ANON_KEY` | your anon public key (step 2) |
| `ADMIN_EMAIL` | your login email |
| `DEPLOY_HOOK_URL` | the deploy-hook URL (step 5) |

## 7. Use it
- Visit `/admin` on the live site → sign in with the magic link (only `ADMIN_EMAIL` gets in).
- Toggle which notes/certs are published → hit **Rebuild** → the deploy hook rebuilds the site with
  only the published slugs. Unpublished content never ships (the build-time filter excludes it).

## Analytics
Vercel Web Analytics is already enabled in `astro.config.mjs`. In the Vercel dashboard → your project →
**Analytics**, turn it on (one click). You'll see visitors, top pages, countries, devices — no accounts,
no cookies, no per-user tracking.

## Safety note
With no Supabase env set, the publish filter returns "show all" so local dev isn't blocked. The
default-deny (only published slugs ship) applies **only when the Supabase manifest exists** — i.e. in
production once the env vars above are set.


## Additional Notes
- **No `@vercel/analytics` package needed:** `@astrojs/vercel` with `webAnalytics: { enabled: true }` in `astro.config.mjs` automatically injects `/_vercel/insights/script.js` into every page at build time. Only install `@vercel/analytics` if you later add custom client-side `track()` events.
- **Magic-link redirect URL:** In step 4, include `https://<your-vercel-domain>/admin` (or `https://<your-vercel-domain>/**`) in Supabase Redirect URLs, since `/admin` sets `emailRedirectTo` to `<origin>/admin`.
- **First production deploy:** When `cert_study_published` exists with zero published rows, all `/certs/*` routes are excluded by default-deny until you sign in at `/admin`, publish the desired slugs, and click **Rebuild**.
