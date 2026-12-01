#!/usr/bin/env node
// Vault pull — ported from ~/Projects/vault-site/scripts/filter-vault.mjs.
// Loads the vault's .publish/manifest.json, keeps only published + eligible
// notes, resolves their attachments, neutralizes links to unpublished notes,
// and writes the survivors into cert-study's gitignored vault content dir.
import fs from 'node:fs';
import path from 'node:path';
import { loadManifest, resolvePublishState, isHardBlocked } from '../src/lib/vault/resolve.ts';
import { walkVault, isEligibleNote, isAttachment, findEmbeds } from '../src/lib/vault/scan.ts';
import { neutralizeLinks } from '../src/lib/vault/links.ts';
import { loadSiteConfig } from '../src/lib/vault/sections.ts';
import { transformNote } from '../src/lib/vault/transform.ts';
import { resolveVaultDir } from '../src/lib/vault/fetch.ts';

export interface PullResult {
  written: string[];
  attachments: string[];
  neutralized: number;
  siteConfigWritten: boolean;
}

export async function pullVault(opts: { vaultDir: string; outDir: string }): Promise<PullResult> {
  const { vaultDir, outDir } = opts;
  const manifestPath = path.join(vaultDir, '.publish/manifest.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`vault pull: manifest not found at ${manifestPath}`);
  }
  const manifest = loadManifest(JSON.parse(fs.readFileSync(manifestPath, 'utf8')));

  const all = walkVault(vaultDir);
  const notes = all.filter((p) => resolvePublishState(p, manifest) && isEligibleNote(vaultDir, p));

  // index every attachment by lowercase basename for embed resolution;
  // hard-blocked paths (.obsidian, .trash, …) are never indexed, so they can
  // never be copied into public output even if a published note embeds them.
  const attachIndex = new Map<string, string[]>();
  for (const p of all.filter((p) => isAttachment(p) && !isHardBlocked(p))) {
    const base = path.posix.basename(p).toLowerCase();
    if (!attachIndex.has(base)) attachIndex.set(base, []);
    attachIndex.get(base)!.push(p);
  }

  // attachments referenced by published notes (first basename match wins)
  const attachments = new Set<string>();
  for (const note of notes) {
    const md = fs.readFileSync(path.join(vaultDir, note), 'utf8');
    for (const t of findEmbeds(md)) {
      const cands = attachIndex.get(path.posix.basename(t).toLowerCase());
      if (cands?.length) attachments.add(cands[0]);
    }
  }

  // lookup keys for link neutralization
  const noteKeys = new Set<string>();
  for (const n of notes) {
    noteKeys.add(n.toLowerCase().replace(/\.md$/, ''));
    noteKeys.add(path.posix.basename(n, '.md').toLowerCase());
  }
  const attachKeys = new Set<string>();
  for (const a of attachments) {
    attachKeys.add(a.toLowerCase());
    attachKeys.add(path.posix.basename(a).toLowerCase());
  }
  const isTargetPublished = (target: string, isEmbed: boolean): boolean => {
    const raw = target.trim().toLowerCase();
    const t = raw.replace(/\.md$/, '').replace(/^(\.\.\/)+|^\.\//, '');
    // noteKeys holds each published note's full path AND its bare basename, so
    // noteKeys.has(t) resolves both an Obsidian short link ("foo") and a full
    // path ("public/foo"). We must NOT additionally fall back to basename(t):
    // that would treat [[Private/foo]] as published because some published
    // Public/foo.md shares the basename "foo", leaking a link to a private note.
    if (noteKeys.has(t)) return true;
    if (isEmbed && (attachKeys.has(raw) || attachKeys.has(path.posix.basename(raw)))) return true;
    return false;
  };

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  let neutralized = 0;
  const written: string[] = [];
  for (const note of notes) {
    const raw = fs.readFileSync(path.join(vaultDir, note), 'utf8');
    const { text, count } = neutralizeLinks(transformNote(raw), isTargetPublished);
    neutralized += count;
    const dest = path.join(outDir, note);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, text);
    written.push(note);
  }
  for (const a of attachments) {
    const src = path.join(vaultDir, a);
    if (!fs.existsSync(src)) continue;
    const dest = path.join(outDir, a);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }

  // Emit the site structure (sections) for the build to read. Missing or
  // malformed → the normalized empty default, so the build never breaks.
  let siteRaw: unknown;
  const sitePath = path.join(vaultDir, '.publish/site.json');
  if (fs.existsSync(sitePath)) {
    try { siteRaw = JSON.parse(fs.readFileSync(sitePath, 'utf8')); } catch { siteRaw = undefined; }
  }
  // A schema-malformed site.json must not break the build — fall back to default.
  let siteConfig;
  try {
    siteConfig = loadSiteConfig(siteRaw);
  } catch {
    siteConfig = { version: 1 as const, sections: [] };
  }
  fs.writeFileSync(path.join(outDir, '_site.json'), JSON.stringify(siteConfig, null, 2) + '\n');

  return { written, attachments: [...attachments], neutralized, siteConfigWritten: true };
}

// CLI: resolve the vault (GitHub tarball or fixture), then pull into the content dir.
const isMain = import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const outDir = process.argv[2] ?? 'src/content/vault';
  resolveVaultDir()
    .then(async ({ dir, source }) => {
      const res = await pullVault({ vaultDir: dir, outDir });
      console.log(
        `vault pull (${source}): ${res.written.length} notes, ${res.attachments.length} attachments, ${res.neutralized} links neutralized → ${outDir}`,
      );
    })
    .catch((err) => {
      console.error(err instanceof Error ? err.message : err);
      process.exit(1);
    });
}
