// Vault filesystem scan — ported from ~/Projects/vault-site/scripts/lib/scan.mjs.
import fs from 'node:fs';
import path from 'node:path';

const ATTACHMENT_EXTS = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.pdf', '.mp4', '.webm', '.mp3',
]);

export function walkVault(rootAbs: string): string[] {
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const abs = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(abs);
      else files.push(path.relative(rootAbs, abs).split(path.sep).join('/'));
    }
  };
  walk(rootAbs);
  return files.sort();
}

export function isEligibleNote(rootAbs: string, relPath: string): boolean {
  if (!relPath.endsWith('.md')) return false;
  const head = fs.readFileSync(path.join(rootAbs, relPath), 'utf8').slice(0, 2000);
  return !head.includes('excalidraw-plugin');
}

export function isAttachment(relPath: string): boolean {
  return ATTACHMENT_EXTS.has(path.extname(relPath).toLowerCase());
}

export function findEmbeds(markdown: string): string[] {
  const targets: string[] = [];
  for (const m of markdown.matchAll(/!\[\[([^\]|#]+)/g)) targets.push(m[1].trim());
  for (const m of markdown.matchAll(/!\[[^\]]*\]\(([^)\s]+)/g)) {
    const t = decodeURIComponent(m[1]);
    if (!/^https?:\/\//.test(t)) targets.push(t);
  }
  return targets;
}
