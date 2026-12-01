import { test } from 'node:test';
import assert from 'node:assert';
import { vaultNoteToRoute, vaultNoteSlug } from './route.ts';

test('vaultNoteToRoute slugifies each segment and drops .md', () => {
  assert.equal(vaultNoteToRoute('Notes/a.md'), '/vault/notes/a');
  assert.equal(vaultNoteToRoute('Notes/sub/b.md'), '/vault/notes/sub/b');
});

test('a note title with spaces slugifies to a clean route', () => {
  assert.equal(vaultNoteToRoute('Cert Writeups/OSCP Guide.md'), '/vault/cert-writeups/oscp-guide');
});

test('vaultNoteSlug is the route without the /vault/ prefix (getStaticPaths param)', () => {
  assert.equal(vaultNoteSlug('Notes/sub/b.md'), 'notes/sub/b');
  // round-trip: route is always /vault/ + slug
  assert.equal(`/vault/${vaultNoteSlug('Notes/a.md')}`, vaultNoteToRoute('Notes/a.md'));
});
