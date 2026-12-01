// Manifest mutation + inheritance helpers — ported from
// ~/Projects/vault-admin/src/lib/manifest.mjs. The matching/resolution logic is
// NOT duplicated here: effectiveState re-exports VP1's resolvePublishState so the
// admin and the build pipeline can never disagree about what is published.
import { resolvePublishState, type Manifest } from './resolve.ts';

export type { Manifest };

export function effectiveState(relPath: string, manifest: Manifest): boolean {
  return resolvePublishState(relPath, manifest);
}

export function isExplicit(path: string, manifest: Manifest): boolean {
  return manifest.published.includes(path) || manifest.excluded.includes(path);
}

// Minimal-diff toggle: prune rules the new rule would shadow, then add an entry
// only if inheritance doesn't already produce the desired state.
export function setState(manifest: Manifest, relPath: string, on: boolean): Manifest {
  const isSelfOrDescendant = (e: string) => e === relPath || e.startsWith(relPath + '/');
  const next: Manifest = {
    published: manifest.published.filter((e) => !isSelfOrDescendant(e)),
    excluded: manifest.excluded.filter((e) => !isSelfOrDescendant(e)),
  };
  if (effectiveState(relPath, next) !== on) {
    (on ? next.published : next.excluded).push(relPath);
  }
  return next;
}

export function countPublished(paths: string[], manifest: Manifest): number {
  return paths.filter((p) => effectiveState(p, manifest)).length;
}
