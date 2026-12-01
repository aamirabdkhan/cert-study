// Admin request handlers — plain (Request) => Response functions so they are
// unit-testable without Astro. The Astro API routes are thin wrappers.
import { loadManifest } from '../vault/resolve.ts';
import { COOKIE_NAME, isValidSession, safeEqual, sessionToken } from './auth.ts';
import { gh, VAULT_REPO, VAULT_BRANCH, requireToken } from './github.ts';
import {
  listVaultTree,
  savePublish,
  triggerDeployHook,
  type PublishDeps,
} from './publish-service.ts';
import { mockNotes, mockManifest, mockManifestSha, mockSite, mockSiteSha } from './mock.ts';

function cookieValue(request: Request, name: string): string | undefined {
  const raw = request.headers.get('cookie');
  if (!raw) return undefined;
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return undefined;
}

export function requireSession(request: Request): boolean {
  return isValidSession(cookieValue(request, COOKIE_NAME));
}

const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });

const useMock = () => process.env.MOCK_VAULT === '1';

function makeDeps(): PublishDeps {
  return {
    gh,
    vaultToken: requireToken('VAULT_TOKEN'),
    repo: VAULT_REPO,
    branch: VAULT_BRANCH,
    triggerHook: () => triggerDeployHook(process.env.DEPLOY_HOOK_URL),
  };
}

export async function handleLogin(request: Request): Promise<Response> {
  let password = '';
  try {
    const body = (await request.json()) as { password?: unknown };
    password = typeof body?.password === 'string' ? body.password : '';
  } catch {
    /* fall through */
  }
  const expected = process.env.DASHBOARD_PASSWORD;
  if (!expected) return json({ error: 'server not configured' }, 500);
  if (!password || !safeEqual(password, expected)) {
    return json({ error: 'invalid password' }, 401);
  }
  const secure = process.env.NODE_ENV === 'production' ? ' Secure;' : '';
  const cookie = `${COOKIE_NAME}=${sessionToken()}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${60 * 60 * 24 * 30};${secure}`;
  return json({ ok: true }, 200, { 'Set-Cookie': cookie });
}

export function handleLogout(request: Request): Response {
  if (!requireSession(request)) return json({ error: 'unauthorized' }, 401);
  const cookie = `${COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`;
  return json({ ok: true }, 200, { 'Set-Cookie': cookie });
}

export async function handleTree(request: Request): Promise<Response> {
  if (!requireSession(request)) return json({ error: 'unauthorized' }, 401);
  if (useMock()) {
    return json({
      notes: mockNotes,
      manifest: mockManifest,
      manifestSha: mockManifestSha,
      site: mockSite,
      siteSha: mockSiteSha,
    });
  }
  try {
    return json(await listVaultTree(makeDeps()));
  } catch (err) {
    const status = (err as { status?: number })?.status ?? 500;
    return json({ error: err instanceof Error ? err.message : 'error' }, status >= 400 ? status : 500);
  }
}

export async function handleRebuild(request: Request): Promise<Response> {
  if (!requireSession(request)) return json({ error: 'unauthorized' }, 401);
  if (useMock()) return json({ ok: true, dispatched: false, mock: true });
  const dispatched = await triggerDeployHook(process.env.DEPLOY_HOOK_URL);
  return json({ ok: true, dispatched });
}

export async function handlePublish(request: Request): Promise<Response> {
  if (!requireSession(request)) return json({ error: 'unauthorized' }, 401);
  let body: { manifest?: unknown; manifestSha?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return json({ error: 'invalid body' }, 400);
  }
  // Validate the manifest in every mode so a malformed body is a 400 even in mock.
  // The client sends a normalized Manifest with NO version field; loadManifest's
  // version gate is for the untrusted on-disk file, so stamp version:1 first.
  try {
    const rawM = body?.manifest;
    if (typeof rawM !== 'object' || rawM === null) throw new Error('manifest: not an object');
    loadManifest({ version: 1, ...(rawM as Record<string, unknown>) });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'invalid manifest' }, 400);
  }
  if (useMock()) return json({ ok: true, dispatched: false, mock: true });
  const res = await savePublish(makeDeps(), body);
  if ('error' in res) return json({ error: res.error }, res.status);
  return json(res);
}
