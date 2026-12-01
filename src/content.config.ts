import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const certs = defineCollection({
  loader: glob({ base: './src/content/certs', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string().optional(),
    topic: z.string().optional(),
    tags: z.array(z.string()).optional().default([]),
    status: z.string().optional(),
    source: z.string().optional(),
    created: z.union([z.string(), z.date()]).transform(String).optional(),
    day: z.number().optional(),
  }),
});

const vault = defineCollection({
  loader: glob({ base: './src/content/vault', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string().optional(),
    tags: z.array(z.string()).optional().default([]),
    created: z.union([z.string(), z.date()]).transform(String).optional(),
  }),
});

export const collections = { certs, vault };
