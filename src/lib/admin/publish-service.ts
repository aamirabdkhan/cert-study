// Publish service — the testable core behind the admin tree/publish API routes.
// Ported & adapted from vault-admin's tree/publish/rebuild routes. All network
// access is injected (gh + triggerHook) so the branching logic is unit-tested
// with fakes; see publish-service.test.ts.
import { loadManifest, isHardBlocked, type Manifest } from '../vault/resolve.ts';
import { loadSiteConfig, type SiteConfig } from '../vault/sections.ts';
import { GitHubError, type GhFn } from './github.ts';

const MANIFEST_PATH = '.publish/manifest.json';
const SITE_PATH = '.publish/site.json';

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

async function readJsonFile(deps: PublishDeps, filePath: string): Promise<{ raw: unknown; sha: string | null }> {
  const { gh, vaultToken, repo, branch } = deps;
  try {
    const file = await gh<ContentsResponse>(
      `/repos/${repo}/contents/${encodeURIComponent(filePath)}?ref=${branch}`,
      vaultToken,
    );
    return { raw: JSON.parse(Buffer.from(file.content, 'base64').toString('utf8')), sha: file.sha };
  } catch (err) {
    if (err instanceof GitHubError && err.status === 404) return { raw: undefined, sha: null };
    throw err;
  }
}

export async function listVaultTree(deps: PublishDeps): Promise<{
  notes: string[];
  manifest: Manifest;
  manifestSha: string | null;
  site: SiteConfig;
  siteSha: string | null;
}> {
  const { gh, vaultToken, repo, branch } = deps;
  const data = await gh<TreeResponse>(`/repos/${repo}/git/trees/${branch}?recursive=1`, vaultToken);
  if (data.truncated) throw new GitHubError(502, 'vault tree truncated by GitHub API');
  const notes = data.tree
    .filter((e) => e.type === 'blob' && e.path.endsWith('.md') && !isHardBlocked(e.path))
    .map((e) => e.path)
    .sort();

  const m = await readJsonFile(deps, MANIFEST_PATH);
  const s = await readJsonFile(deps, SITE_PATH);
  return {
    notes,
    manifest: loadManifest(m.raw === undefined ? { version: 1, published: [], excluded: [] } : m.raw),
    manifestSha: m.sha,
    site: loadSiteConfig(s.raw),
    siteSha: s.sha,
  };
}

export type SaveResult =
  | { ok: true; sha: string; siteSha: string | null; dispatched: boolean }
  | { error: string; status: number };

async function putJson(
  deps: PublishDeps,
  filePath: string,
  data: unknown,
  sha: string | null,
  message: string,
): Promise<string> {
  const { gh, vaultToken, repo, branch } = deps;
  const content = Buffer.from(JSON.stringify(data, null, 2) + '\n').toString('base64');
  const res = await gh<{ content: { sha: string } }>(
    `/repos/${repo}/contents/${encodeURIComponent(filePath)}`,
    vaultToken,
    { method: 'PUT', body: JSON.stringify({ message, content, branch, ...(sha ? { sha } : {}) }) },
  );
  return res.content.sha;
}

export async function savePublish(
  deps: PublishDeps,
  body: { manifest?: unknown; manifestSha?: unknown; site?: unknown; siteSha?: unknown },
): Promise<SaveResult> {
  const { triggerHook } = deps;

  let manifest: Manifest;
  let site: SiteConfig | null = null;
  try {
    // The client sends an already-normalized Manifest ({published, excluded},
    // no version). loadManifest's version gate is for the untrusted on-disk
    // file, so stamp version:1 before validating the array shapes.
    const rawM = body?.manifest;
    if (typeof rawM !== 'object' || rawM === null) throw new Error('manifest: not an object');
    manifest = loadManifest({ version: 1, ...(rawM as Record<string, unknown>) });
    if (body?.site !== undefined) site = loadSiteConfig(body.site);
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'invalid body', status: 400 };
  }
  const manifestSha = typeof body?.manifestSha === 'string' ? body.manifestSha : null;
  const siteSha = typeof body?.siteSha === 'string' ? body.siteSha : null;

  let newManifestSha: string;
  let newSiteSha: string | null = null;
  try {
    const out = { version: 1, published: manifest.published, excluded: manifest.excluded };
    newManifestSha = await putJson(deps, MANIFEST_PATH, out, manifestSha, 'Update publish manifest via cert-study admin');
    if (site) {
      newSiteSha = await putJson(deps, SITE_PATH, site, siteSha, 'Update site structure via cert-study admin');
    }
  } catch (err) {
    if (err instanceof GitHubError && (err.status === 409 || err.status === 422)) {
      return { error: 'changed elsewhere — reload and retry', status: 409 };
    }
    return { error: err instanceof Error ? err.message : 'unknown error', status: 500 };
  }

  const dispatched = await triggerHook().catch(() => false);
  return { ok: true, sha: newManifestSha, siteSha: newSiteSha, dispatched };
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
