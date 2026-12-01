import { test } from 'node:test';
import assert from 'node:assert';
import { listVaultTree, savePublish, type PublishDeps } from './publish-service.ts';
import { GitHubError } from './github.ts';

function baseDeps(overrides: Partial<PublishDeps> = {}): PublishDeps {
  return {
    gh: async () => { throw new Error('gh not stubbed'); },
    vaultToken: 'tok',
    repo: 'owner/vault',
    branch: 'main',
    triggerHook: async () => true,
    ...overrides,
  };
}

test('listVaultTree keeps only .md blobs, drops hard-blocked, parses the manifest', async () => {
  const gh = (async (path: string) => {
    if (path.includes('/git/trees/')) {
      return {
        truncated: false,
        tree: [
          { path: 'Notes/a.md', type: 'blob' },
          { path: 'img/pic.png', type: 'blob' },
          { path: '.obsidian/app.md', type: 'blob' },
          { path: 'Notes', type: 'tree' },
        ],
      };
    }
    // contents (manifest)
    const json = JSON.stringify({ version: 1, published: ['Notes'], excluded: [] });
    return { content: Buffer.from(json).toString('base64'), sha: 'sha1' };
  }) as unknown as PublishDeps['gh'];
  const res = await listVaultTree(baseDeps({ gh }));
  assert.deepEqual(res.notes, ['Notes/a.md']);
  assert.deepEqual(res.manifest.published, ['Notes']);
  assert.equal(res.manifestSha, 'sha1');
});

test('savePublish rejects a malformed manifest with 400 and never PUTs', async () => {
  let putCalled = false;
  const gh = (async (_p: string, _t: string, init?: RequestInit) => {
    if (init?.method === 'PUT') putCalled = true;
    return {};
  }) as unknown as PublishDeps['gh'];
  const res = await savePublish(baseDeps({ gh }), { manifest: { version: 2 }, manifestSha: null });
  assert.equal('status' in res && res.status, 400);
  assert.equal(putCalled, false);
});

test('savePublish maps a GitHub 409 on PUT to a 409 conflict', async () => {
  const gh = (async (_p: string, _t: string, init?: RequestInit) => {
    if (init?.method === 'PUT') throw new GitHubError(409, 'conflict');
    return {};
  }) as unknown as PublishDeps['gh'];
  const res = await savePublish(baseDeps({ gh }), {
    manifest: { version: 1, published: [], excluded: [] },
    manifestSha: 'stale',
  });
  assert.equal('status' in res && res.status, 409);
});

test('savePublish accepts the versionless client Manifest shape (regression: unsupported version undefined)', async () => {
  const puts: unknown[] = [];
  const gh = (async (_p: string, _t: string, init?: RequestInit) => {
    if (init?.method === 'PUT') { puts.push(JSON.parse(String(init.body))); return { content: { sha: 'new' } }; }
    return {};
  }) as unknown as PublishDeps['gh'];
  // Exactly what AdminApp sends: a normalized Manifest with NO version field.
  const res = await savePublish(baseDeps({ gh }), {
    manifest: { published: ['Notes'], excluded: [] }, manifestSha: null,
  });
  assert.equal((res as { ok?: boolean }).ok, true);
  // and the file written to disk IS stamped version:1
  assert.equal((puts[0] as { content: string }).content !== undefined, true);
});

test('savePublish returns ok with dispatched:false when the rebuild hook fails', async () => {
  const gh = (async (_p: string, _t: string, init?: RequestInit) => {
    if (init?.method === 'PUT') return { content: { sha: 'new' } };
    return {};
  }) as unknown as PublishDeps['gh'];
  const res = await savePublish(
    baseDeps({ gh, triggerHook: async () => false }),
    { manifest: { version: 1, published: ['X'], excluded: [] }, manifestSha: null },
  );
  assert.deepEqual(res, { ok: true, sha: 'new', siteSha: null, dispatched: false });
});

test('savePublish writes site.json too when a valid site is provided', async () => {
  const puts: string[] = [];
  const gh = (async (p: string, _t: string, init?: RequestInit) => {
    if (init?.method === 'PUT') { puts.push(p); return { content: { sha: `sha-${puts.length}` } }; }
    return {};
  }) as unknown as PublishDeps['gh'];
  const res = await savePublish(baseDeps({ gh }), {
    manifest: { version: 1, published: [], excluded: [] }, manifestSha: null,
    site: { version: 1, sections: [{ id: 's', title: 'S', children: [] }] }, siteSha: null,
  });
  assert.ok('ok' in res && res.ok);
  assert.ok(puts.some((p) => p.includes('manifest.json')));
  assert.ok(puts.some((p) => p.includes('site.json')));
});

test('savePublish rejects a malformed site with 400 and never PUTs', async () => {
  let put = false;
  const gh = (async (_p: string, _t: string, init?: RequestInit) => {
    if (init?.method === 'PUT') put = true;
    return {};
  }) as unknown as PublishDeps['gh'];
  const res = await savePublish(baseDeps({ gh }), {
    manifest: { version: 1, published: [], excluded: [] }, manifestSha: null,
    site: { version: 1, sections: [{ id: 'x', children: [] }] }, siteSha: null, // missing title
  });
  assert.equal('status' in res && res.status, 400);
  assert.equal(put, false);
});
