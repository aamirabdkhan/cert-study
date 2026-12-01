# Cert-Study VP3 — Sections (admin-controlled IA) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** Let Aamir define the site's structure from `/admin` — create named sections ("Cert Writeups", "Study Notes"), assign vault folders/notes into each, and hand-order sections/folders/notes — stored as `.publish/site.json`, consumed at build to generate the nav and a landing page per section.

**Architecture:** `site.json` lives beside the manifest in the vault; vault-pull copies it into the build. `src/lib/vault/sections.ts` validates/normalizes it and resolves each section against the published notes (skipping stale paths; a default "Notes" bucket catches published-but-unassigned notes). The build generates nav + `/s/[section]` pages. The admin gains a "Sections" tab (React island) that edits the ordered tree with drag + up/down move controls and saves via the publish API (which now round-trips `site.json` too).

**Tech Stack:** Astro 5 + `@astrojs/react`, Node ≥22, `tsx`+`node:test`.

**Spec:** `docs/superpowers/specs/2026-12-01-cert-study-vault-publishing-design.md`

## Global Constraints

- `site.json` gates placement/order; the manifest gates visibility. A note renders only if published AND (assigned or in the default bucket). A note assigned but unpublished does not render.
- Stale `site.json` paths (deleted from the vault) are skipped at build, never fatal. Missing `site.json` → everything published lands in one default "Notes" section.
- Ordering is explicit (array position). Hand order round-trips exactly.
- Same auth/security as VP2; the browser gets paths + config only.
- Reorder must work on touch: up/down move controls are the primary mechanism; HTML5 drag is a desktop enhancement.

## Review Focus

1. A `site.json` referencing a path no longer in the vault → that entry is skipped, the rest render — pinned Task 1.
2. A published note in no section → appears once in the default "Notes" section, not duplicated — pinned Task 1.
3. A note assigned to a section but unpublished → does not render — pinned Task 1/3.
4. Missing/malformed `site.json` → build still succeeds with the default bucket — pinned Task 1/2.
5. Move-up on the first item / move-down on the last is a no-op, never drops or duplicates an item — pinned Task 5.

---

## Task 1: site.json schema + section resolution

**Files:** Create `src/lib/vault/sections.ts`, `src/lib/vault/sections.test.ts`.

**Interfaces:**
- Types: `SiteItem = { type: 'folder' | 'note'; path: string; children?: SiteItem[] }`; `Section = { id: string; title: string; children: SiteItem[] }`; `SiteConfig = { version: 1; sections: Section[] }`.
- Produces: `loadSiteConfig(json: unknown): SiteConfig` (validates; tolerates missing → `{version:1,sections:[]}`); `resolveSections(config: SiteConfig, publishedPaths: string[]): ResolvedSection[]` where `ResolvedSection = { id; title; notes: { path; title }[] }` grouped/ordered per the config, skipping paths not in `publishedPaths`, and appending a `{ id:'notes', title:'Notes' }` section with every published path not placed in any section (order: alpha). A folder item expands to its published descendants in `publishedPaths`, in the config's child order then alpha for the rest.

- [ ] Step 1: Failing tests — resolve places a folder's published descendants under its section in order; a config path absent from `publishedPaths` is skipped; a published path in no section lands in the default "Notes" section exactly once; `loadSiteConfig(undefined)` → empty sections; a malformed section (missing title) is rejected by `loadSiteConfig`.
- [ ] Step 2: Run `npm test -- src/lib/vault/sections.test.ts` → FAIL.
- [ ] Step 3: Implement `src/lib/vault/sections.ts`.
- [ ] Step 4: Run → PASS.
- [ ] Step 5: Commit `feat(vp3): site.json schema + section resolution`.

## Task 2: vault-pull emits site.json

**Files:** Modify `scripts/vault-pull.ts` (read `<vaultDir>/.publish/site.json` if present, write it to `<outDir>/_site.json`; missing → write `{version:1,sections:[]}`); add a case to `scripts/vault-pull.test.ts`.

**Interfaces:**
- `pullVault` return type gains `siteConfigWritten: boolean`; the file at `<outDir>/_site.json` is valid per `loadSiteConfig`.

- [ ] Step 1: Failing test — with a fixture vault containing `.publish/site.json`, pullVault writes `_site.json` matching it; with none, writes the empty default.
- [ ] Step 2: Run `npm test -- scripts/vault-pull.test.ts` → FAIL.
- [ ] Step 3: Implement.
- [ ] Step 4: Run → PASS.
- [ ] Step 5: Commit `feat(vp3): vault-pull emits _site.json`.

## Task 3: Build nav + section pages

**Files:** Create `src/lib/vault/nav.ts` (`buildSectionNav(sections: ResolvedSection[]): { title: string; href: string }[]`, href `/s/<id>`); create `src/pages/s/[section].astro` (landing page: section title + its notes as links in order); create `src/lib/vault/load-site.ts` (reads `src/content/vault/_site.json` at build, returns `ResolvedSection[]` using the vault collection's published paths); modify `src/components/Nav.astro` to render section links; create `src/lib/vault/nav.test.ts`.

**Interfaces:**
- Consumes: `resolveSections` (Task 1), the `vault` collection.
- Produces: `/s/<id>` per section; nav entries.

- [ ] Step 1: Failing test — `buildSectionNav` maps resolved sections to `{title, href:'/s/'+id}` preserving order.
- [ ] Step 2: Run `npm test -- src/lib/vault/nav.test.ts` → FAIL.
- [ ] Step 3: Implement nav + `load-site.ts` + `/s/[section].astro` + Nav update.
- [ ] Step 4: Run → PASS; `npm run build` (fixture) and confirm a `/s/<id>` page builds.
- [ ] Step 5: Commit `feat(vp3): section nav + landing pages`.

## Task 4: Admin round-trips site.json

**Files:** Modify `src/lib/admin/publish-service.ts` (`listVaultTree` also returns `site` from `.publish/site.json`; `savePublish` accepts `site` and PUTs it too); modify `src/lib/admin/handlers.ts` + `src/lib/admin/mock.ts` (mock site config); extend `src/lib/admin/publish-service.test.ts`.

**Interfaces:**
- `listVaultTree` → adds `site: SiteConfig; siteSha: string | null`.
- `savePublish(deps, { manifest, manifestSha, site, siteSha })` → writes both files (two commits or a tree commit; simplest: two sequential PUTs), returns both new shas.

- [ ] Step 1: Failing tests — `listVaultTree` parses `site.json`; `savePublish` with a valid `site` PUTs it; a malformed `site` → 400 before any write.
- [ ] Step 2: Run `npm test -- src/lib/admin/publish-service.test.ts` → FAIL.
- [ ] Step 3: Implement.
- [ ] Step 4: Run → PASS.
- [ ] Step 5: Commit `feat(vp3): admin reads/writes site.json`.

## Task 5: Sections admin tab (editor island)

**Files:** Create `src/lib/vault/section-edit.ts` (pure ordered-tree ops: `createSection`, `renameSection`, `removeSection`, `assignItem`, `moveUp`, `moveDown`, `moveItemUp/Down` — all returning a new `SiteConfig`); create `src/lib/vault/section-edit.test.ts`; create `src/components/admin/SectionsEditor.tsx` (island using those ops, drag + up/down controls, Save → publish API); modify `src/components/admin/PublishTree.tsx` or `src/pages/admin/index.astro` to host two tabs (Publish / Sections).

**Interfaces:**
- Consumes: `section-edit.ts`, `/api/admin/*`.
- Produces: a working Sections tab writing `site.json` via publish.

- [ ] Step 1: Failing tests (on `section-edit.ts`) — `moveUp` on index 0 is a no-op; `moveDown` on the last item is a no-op; `moveUp` swaps an item with its predecessor without loss; `assignItem` appends a vault path to a section; `removeSection` drops it; each returns a new object (no mutation).
- [ ] Step 2: Run `npm test -- src/lib/vault/section-edit.test.ts` → FAIL.
- [ ] Step 3: Implement `section-edit.ts`, then the `SectionsEditor` island + tabs.
- [ ] Step 4: Run → PASS; `npm run build` and confirm `/admin` builds with both tabs.
- [ ] Step 5: Commit `feat(vp3): sections editor tab`.

---

## Notes for the executor

- `resolveSections` is the single source of truth for placement; both the build pages and (optionally) a preview in the editor use it.
- Keep every editor mutation in `section-edit.ts` (pure, tested); the island only wires them to controls.
- Move controls are the tested, reliable path; wire HTML5 drag on top but never rely on it for correctness.
