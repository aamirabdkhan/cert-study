import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabase } from './supabase.ts';

export const PUBLISHED_TABLE = 'cert_study_published';

export interface PublishQueryResult {
  data: Array<{ slug?: unknown }> | null;
  error: { message: string } | null;
}

export interface PublishClient {
  from(table: string): {
    select(columns: string): {
      eq(column: string, value: boolean): PromiseLike<PublishQueryResult>;
    };
  };
}

/**
 * Load the set of published slugs from `cert_study_published` when Supabase is
 * configured, or return `null` when unconfigured (dev mode: show all local content).
 */
export async function publishedSlugs(
  client?: PublishClient | SupabaseClient | null,
): Promise<Set<string> | null> {
  const target = client === undefined ? getSupabase() : client;
  if (!target) return null;

  const { data, error } = await (target as PublishClient)
    .from(PUBLISHED_TABLE)
    .select('slug')
    .eq('published', true);

  if (error) {
    throw new Error(`Failed to read ${PUBLISHED_TABLE}: ${error.message}`);
  }

  const slugs = new Set<string>();
  for (const row of data ?? []) {
    if (typeof row.slug === 'string' && row.slug.length > 0) {
      slugs.add(row.slug);
    }
  }
  return slugs;
}

/** Return true when no manifest exists (`null`) or `slug` is in the published set. */
export function isPublished(
  slug: string,
  published: ReadonlySet<string> | null,
): boolean {
  if (published === null) return true;
  return published.has(slug);
}

/** Canonical publish-manifest key for a note under a cert. */
export function notePublishSlug(cert: string, slug: string): string {
  return `${cert}/${slug}`;
}

/** Return true when both the cert and its note are published (or no manifest exists). */
export function isNotePublished(
  cert: string,
  slug: string,
  published: ReadonlySet<string> | null,
): boolean {
  return isPublished(cert, published) && isPublished(notePublishSlug(cert, slug), published);
}
