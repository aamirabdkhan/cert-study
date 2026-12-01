import { test } from 'node:test';
import assert from 'node:assert';
import { loadSiteConfig, resolveSections, type SiteConfig } from './sections.ts';

const cfg: SiteConfig = {
  version: 1,
  sections: [
    {
      id: 'writeups',
      title: 'Cert Writeups',
      children: [
        { type: 'note', path: 'W/intro.md' },
        { type: 'folder', path: 'W/oscp', children: [{ type: 'note', path: 'W/oscp/b.md' }] },
      ],
    },
  ],
};

test('resolveSections places assigned published notes in config order', () => {
  const published = ['W/intro.md', 'W/oscp/b.md', 'W/oscp/a.md'];
  const out = resolveSections(cfg, published);
  const w = out.find((s) => s.id === 'writeups')!;
  // explicit note first, then folder children (b before a: b is explicit, a appended alpha)
  assert.deepEqual(w.notes.map((n) => n.path), ['W/intro.md', 'W/oscp/b.md', 'W/oscp/a.md']);
});

test('a config path not in publishedPaths is skipped', () => {
  const out = resolveSections(cfg, ['W/intro.md']); // oscp notes not published
  const w = out.find((s) => s.id === 'writeups')!;
  assert.deepEqual(w.notes.map((n) => n.path), ['W/intro.md']);
});

test('a published note in no section lands once in the default Notes section', () => {
  const out = resolveSections(cfg, ['W/intro.md', 'Loose/x.md']);
  const notes = out.find((s) => s.id === 'notes')!;
  assert.deepEqual(notes.notes.map((n) => n.path), ['Loose/x.md']);
  // not duplicated into writeups
  const w = out.find((s) => s.id === 'writeups')!;
  assert.ok(!w.notes.some((n) => n.path === 'Loose/x.md'));
});

test('loadSiteConfig tolerates undefined and rejects a section missing a title', () => {
  assert.deepEqual(loadSiteConfig(undefined), { version: 1, sections: [] });
  assert.throws(() => loadSiteConfig({ version: 1, sections: [{ id: 'x', children: [] }] }), /title/);
});

test('loadSiteConfig de-duplicates ids when titles slugify the same', () => {
  const cfg = loadSiteConfig({ version: 1, sections: [
    { title: 'Foo!' }, { title: 'Foo' },
  ] });
  const ids = cfg.sections.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length, 'ids must be unique');
});
