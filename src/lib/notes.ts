import { readFileSync } from 'node:fs';
import { basename, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

export type CertManifest = {
  id: string;
  code: string;
  title: string;
  subtitle?: string;
  modules: { code: string; title: string; slug?: string }[];
  blueprint?: { domain: string; weight: number }[];
};

export const noteSchema = z.object({
  title: z.string().optional(),
  topic: z.string().optional(),
  tags: z.array(z.string()).optional().default([]),
  status: z.string().optional(),
  source: z.string().optional(),
  created: z.union([z.string(), z.date()]).transform(String).optional(),
  day: z.number().optional(),
});

export type Note = z.output<typeof noteSchema> & { title: string };

function firstH1(body: string): string | undefined {
  return body.match(/^#\s+(.+?)\s*#*\s*$/m)?.[1];
}

function prettifyFilename(filename: string): string {
  return basename(filename, extname(filename))
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function parseNote(frontmatter: object, body: string, filename: string): Note {
  const note = noteSchema.parse(frontmatter);
  return {
    ...note,
    title: note.title ?? firstH1(body) ?? prettifyFilename(filename),
  };
}

export function slugify(path: string): string {
  return basename(path, extname(path))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function noteToRoute(certId: string, slug: string): string {
  return `/certs/${certId}/${slug}`;
}

export function loadCert(id: string): CertManifest {
  const certPath = resolve(
    fileURLToPath(new URL('../content/certs/', import.meta.url)),
    id,
    'cert.json',
  );
  return JSON.parse(readFileSync(certPath, 'utf8')) as CertManifest;
}
