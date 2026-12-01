import { test } from 'node:test';
import assert from 'node:assert';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir)) {
    const p = path.join(dir, e);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (/\.(ts|tsx|astro|mjs)$/.test(e) && !p.includes('no-supabase.test')) out.push(p);
  }
  return out;
}

test('no Supabase or publish-gate references remain under src/', () => {
  const offenders: string[] = [];
  for (const f of walk(path.resolve('src'))) {
    const txt = readFileSync(f, 'utf8');
    if (/@supabase|publishedSlugs|isNotePublished|lib\/supabase|lib\/publish/.test(txt)) offenders.push(f);
  }
  assert.deepEqual(offenders, [], `found Supabase/publish-gate refs in:\n${offenders.join('\n')}`);
});
