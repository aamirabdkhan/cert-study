// Fixture tree + manifest for MOCK_VAULT=1 — lets the admin UI and tests run
// with no GitHub token or network.
import type { Manifest } from '../vault/resolve.ts';

export const mockNotes: string[] = [
  'Cert Writeups/OSCP/intro.md',
  'Cert Writeups/OSCP/machines/alpha.md',
  'Cert Writeups/OSCP/machines/beta.md',
  'Study Notes/CEH/footprinting.md',
  'Study Notes/CEH/scanning.md',
  'Scratch/todo.md',
];

export const mockManifest: Manifest = {
  published: ['Cert Writeups/OSCP'],
  excluded: ['Cert Writeups/OSCP/machines/beta.md'],
};

export const mockManifestSha = 'mock-sha';

export const mockSite = {
  version: 1 as const,
  sections: [
    {
      id: 'cert-writeups',
      title: 'Cert Writeups',
      children: [{ type: 'folder' as const, path: 'Cert Writeups/OSCP' }],
    },
  ],
};
export const mockSiteSha = 'mock-site-sha';
