# Development & Deployment

## Repo
- Location: `~/Projects/cert-study` (new repo, greenfield).
- Commit identity: `aamirabdkhan <linuxaamir@gmail.com>`. No AI co-author trailers.
- Active branch: `p1-foundation`. **Never commit to `main` or touch deploy config without Aamir's explicit approval.**

## Stack
- Astro 5 (static output) + `@astrojs/vercel` adapter. Node ≥ 20 (dev: 26).
- Tests: `node --import tsx --test "src/**/*.test.ts"` (`npm test`).

## Local
- `npm install` → `npm run dev` (http://localhost:4321) → `npm run build` (→ `dist/`).

## Deploy (Vercel) — PROD-SENSITIVE, do not automate without approval
- Vercel project is created/linked in Task 9 (P1), framework = Astro.
- No secrets needed for P1. Supabase env vars arrive in P4 (admin/publish) and live in Vercel only, never in the repo.
- Preview deploys = the review environment. Production cutover from the old Quartz site is P5.

## Content
- Notes authored in Obsidian → private vault. P1 uses a small set of explicitly-public seed notes
  under `src/content/certs/<cert>/`. The live publish filter (Supabase + deploy hook) is P4.
