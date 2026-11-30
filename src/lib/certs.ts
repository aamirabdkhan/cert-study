// Cert manifest loading — Vite/Astro only (uses import.meta.glob), so keep it out
// of notes.ts which node:test imports. All cert.json files are bundled eagerly.
import type { CertManifest } from './notes.ts';

const manifests = import.meta.glob<{ default: CertManifest }>(
  '../content/certs/*/cert.json',
  { eager: true },
);

const byId = new Map<string, CertManifest>();
for (const [path, mod] of Object.entries(manifests)) {
  const m = path.match(/\/certs\/([^/]+)\/cert\.json$/);
  if (m) byId.set(m[1], mod.default);
}

export function loadCert(id: string): CertManifest {
  const c = byId.get(id);
  if (!c) throw new Error(`No cert manifest for '${id}'`);
  return c;
}

export function allCertIds(): string[] {
  return [...byId.keys()];
}
