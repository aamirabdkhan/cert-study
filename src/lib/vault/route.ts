import { slugify } from '../notes.ts';

// A vault note's posix relpath (e.g. "Notes/sub/b.md") maps to a site route by
// slugifying each path segment and dropping the .md extension.
export function vaultNoteSlug(relPath: string): string {
  return relPath.split('/').map(slugify).filter(Boolean).join('/');
}

export function vaultNoteToRoute(relPath: string): string {
  return `/vault/${vaultNoteSlug(relPath)}`;
}
