// Publish service — the testable core behind the admin tree/publish API routes.
// Ported & adapted from vault-admin's tree/publish/rebuild routes. All network
// access is injected (gh + triggerHook) so the branching logic is unit-tested
// with fakes; see publish-service.test.ts.
import { loadManifest, isHardBlocked, type Manifest } from '../vault/resolve.ts';
import { GitHubError, type GhFn } from './github.ts';

const MANIFEST_PATH = '.publish/manifest.json';

export interface PublishDeps {
  gh: GhFn;
  vaultToken: string;
  repo: string;
  branch: string;
  triggerHook: () => Promise<boolean>;
}

interface TreeResponse {
  truncated: boolean;
  tree: { path: string; type: 'blob' | 'tree' }[];
}
interface ContentsResponse { content: string; sha: string }

export async function listVaultTree(
  deps: PublishDeps,
): Promise<{ notes: string[]; manifest: Manifest; manifestSha: string | null }> {
  const { gh, vaultToken, repo, branch } = deps;
  const data = await gh<TreeResponse>(`/repos/${repo}/git/trees/${branch}?recursive=1`, vaultToken);
  if (data.truncated) throw new GitHubError(502, 'vault tree truncated by GitHub API');
  const notes = data.tree
    .filter((e) => e.type === 'blob' && e.path.endsWith('.md') && !isHardBlocked(e.path))
    .map((e) => e.path)
    .sort();

  let manifest: Manifest = { published: [], excluded: [] };
  let manifestSha: string | null = null;
  try {
    const file = await gh<ContentsResponse>(
      `/repos/${repo}/contents/${encodeURIComponent(MANIFEST_PATH)}?ref=${branch}`,
      vaultToken,
    );
    manifest = loadManifest(JSON.parse(Buffer.from(file.content, 'base64').toString('utf8')));
    manifestSha = file.sha;
  } catch (err) {
    if (!(err instanceof GitHubError && err.status === 404)) throw err;
  }
  return { notes, manifest, manifestSha };
}

export type SaveResult =
  | { ok: true; sha: string; dispatched: boolean }
  | { error: string; status: number };

export async function savePublish(
  deps: PublishDeps,
  body: { manifest?: unknown; manifestSha?: unknown },
): Promise<SaveResult> {
  const { gh, vaultToken, repo, branch, triggerHook } = deps;

  let manifest: Manifest;
  try {
    manifest = loadManifest(body?.manifest);
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'invalid manifest', status: 400 };
  }
  const manifestSha = typeof body?.manifestSha === 'string' ? body.manifestSha : null;

  // Write ONLY the published/excluded arrays with a stable version field.
  const out = { version: 1, published: manifest.published, excluded: manifest.excluded };
  let newSha: string;
  try {
    const content = Buffer.from(JSON.stringify(out, null, 2) + '\n').toString('base64');
    const putRes = await gh<{ content: { sha: string } }>(
      `/repos/${repo}/contents/${encodeURIComponent(MANIFEST_PATH)}`,
      vaultToken,
      {
        method: 'PUT',
        body: JSON.stringify({
          message: 'Update publish manifest via cert-study admin',
          content,
          branch,
          ...(manifestSha ? { sha: manifestSha } : {}),
        }),
      },
    );
    newSha = putRes.content.sha;
  } catch (err) {
    if (err instanceof GitHubError && (err.status === 409 || err.status === 422)) {
      return { error: 'manifest changed elsewhere — reload and retry', status: 409 };
    }
    return { error: err instanceof Error ? err.message : 'unknown error', status: 500 };
  }

  // Rebuild is best-effort — the manifest commit already succeeded.
  const dispatched = await triggerHook().catch(() => false);
  return { ok: true, sha: newSha, dispatched };
}

// POST the Vercel deploy hook; false on any failure.
export async function triggerDeployHook(url: string | undefined): Promise<boolean> {
  if (!url) return false;
  try {
    const res = await fetch(url, { method: 'POST' });
    return res.ok;
  } catch {
    return false;
  }
}
