// Vault source resolution — ported concept from ~/Projects/vault-admin/src/lib/github.ts.
// With a token, download the repo tarball from the GitHub API and extract it with
// the system `tar` (present in Vercel's Linux build image — no new dependency).
// Without a token, fall back to the bundled fixture so builds/tests need no network.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

export const VAULT_REPO = process.env.VAULT_REPO ?? 'lindowsync/obsidiansync';
export const VAULT_BRANCH = process.env.VAULT_BRANCH ?? 'main';

export interface ResolveVaultOpts {
  token?: string;
  fixtureDir?: string;
  repo?: string;
  branch?: string;
}

export interface ResolvedVault {
  dir: string;
  source: 'github' | 'fixture';
}

export async function resolveVaultDir(opts: ResolveVaultOpts = {}): Promise<ResolvedVault> {
  const token = opts.token ?? process.env.VAULT_TOKEN;
  if (!token) {
    const dir = opts.fixtureDir ?? path.resolve('src/test/fixtures/vault');
    return { dir, source: 'fixture' };
  }
  const repo = opts.repo ?? VAULT_REPO;
  const branch = opts.branch ?? VAULT_BRANCH;
  const dir = await downloadTarball(repo, branch, token);
  return { dir, source: 'github' };
}

async function downloadTarball(repo: string, ref: string, token: string): Promise<string> {
  const res = await fetch(`https://api.github.com/repos/${repo}/tarball/${ref}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });
  if (!res.ok) throw new Error(`vault fetch: GitHub tarball ${res.status} for ${repo}@${ref}`);
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'vault-'));
  const tgz = path.join(work, 'vault.tar.gz');
  fs.writeFileSync(tgz, Buffer.from(await res.arrayBuffer()));
  const out = path.join(work, 'extracted');
  fs.mkdirSync(out);
  const r = spawnSync('tar', ['-xzf', tgz, '-C', out, '--strip-components=1'], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error(`vault fetch: tar extract failed (status ${r.status})`);
  return out;
}
