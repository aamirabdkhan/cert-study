// Build-time reader for the generated _site.json (written by vault-pull).
// Returns undefined when absent so the build falls back to the default bucket.
import fs from 'node:fs';
import path from 'node:path';

export function readSiteJson(): unknown {
  const p = path.join(process.cwd(), 'src/content/vault/_site.json');
  if (!fs.existsSync(p)) return undefined;
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return undefined;
  }
}
