// GitHub REST helper — ported from ~/Projects/vault-admin/src/lib/github.ts.
const API = 'https://api.github.com';

export const VAULT_REPO = process.env.VAULT_REPO ?? 'lindowsync/obsidiansync';
export const VAULT_BRANCH = process.env.VAULT_BRANCH ?? 'main';

export class GitHubError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export type GhFn = <T>(path: string, token: string, init?: RequestInit) => Promise<T>;

export const gh: GhFn = async <T>(path: string, token: string, init?: RequestInit): Promise<T> => {
  const res = await fetch(`${API}${path}`, {
    ...init,
    cache: 'no-store',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init?.headers ?? {}),
    },
  });
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = typeof (body as { message?: unknown })?.message === 'string'
      ? (body as { message: string }).message
      : `GitHub API ${res.status}`;
    throw new GitHubError(res.status, msg);
  }
  return body as T;
};

export function requireToken(name: 'VAULT_TOKEN'): string {
  const v = process.env[name];
  if (!v) throw new GitHubError(500, `server missing ${name}`);
  return v;
}
