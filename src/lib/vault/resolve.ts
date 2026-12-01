// Manifest resolution — ported from ~/Projects/vault-site/scripts/lib/resolve.mjs.
// Semantics must stay identical: longest matching entry decides; exact file
// match outranks a folder entry of identical length; on a dead tie, excluded
// wins; hard-blocked system folders are always private; default is OFF.

export interface Manifest {
  published: string[];
  excluded: string[];
}

const HARD_BLOCK = new Set(['.obsidian', '.git', '.trash', '.makemd', '.space', '.publish']);

export function loadManifest(json: unknown): Manifest {
  if (typeof json !== 'object' || json === null) throw new Error('manifest: not an object');
  const obj = json as Record<string, unknown>;
  if (obj.version !== 1) throw new Error(`manifest: unsupported version ${String(obj.version)}`);
  const published = (obj.published ?? []) as unknown;
  const excluded = (obj.excluded ?? []) as unknown;
  for (const list of [published, excluded]) {
    if (!Array.isArray(list) || !list.every((p) => typeof p === 'string')) {
      throw new Error('manifest: published/excluded must be arrays of strings');
    }
  }
  const norm = (p: string) => p.replace(/^\.\//, '').replace(/\/+$/, '');
  return {
    published: (published as string[]).map(norm),
    excluded: (excluded as string[]).map(norm),
  };
}

export function isHardBlocked(relPath: string): boolean {
  return relPath.split('/').some((seg) => HARD_BLOCK.has(seg));
}

function matchLen(entry: string, relPath: string): number {
  if (entry === relPath) return entry.length + 1;
  if (relPath.startsWith(entry + '/')) return entry.length;
  return -1;
}

export function resolvePublishState(relPath: string, manifest: Manifest): boolean {
  if (isHardBlocked(relPath)) return false;
  let best = { len: -1, on: false };
  for (const e of manifest.published) {
    const len = matchLen(e, relPath);
    if (len > best.len) best = { len, on: true };
  }
  for (const e of manifest.excluded) {
    const len = matchLen(e, relPath);
    if (len !== -1 && len >= best.len) best = { len, on: false };
  }
  return best.len !== -1 ? best.on : false;
}
