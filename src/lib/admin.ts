import type { SupabaseClient } from '@supabase/supabase-js';
import type { CertManifest } from './notes.ts';
import { PUBLISHED_TABLE, notePublishSlug } from './publish.ts';

type EnvRecord = Record<string, string | undefined>;

export type ContentKind = 'cert' | 'note';

export interface ContentSlugItem {
  slug: string;
  certId: string;
  kind: ContentKind;
  title: string;
  subtitle?: string;
  published: boolean;
}

export interface AdminNoteInput {
  id: string;
  title?: string;
  body?: string;
  data?: { title?: string };
}

export interface PublishRow {
  slug?: unknown;
  published?: unknown;
}

export interface AdminPublishClient {
  from(table: string): {
    select(columns: string): PromiseLike<{
      data: PublishRow[] | null;
      error: { message: string } | null;
    }>;
    upsert(
      values: Record<string, unknown>,
      options?: { onConflict?: string },
    ): PromiseLike<{
      error: { message: string } | null;
    }>;
  };
}

export interface AdminAuthClient {
  auth: {
    getUser(jwt?: string): Promise<{
      data: { user: { email?: string | null } | null };
      error: { message: string } | null;
    }>;
  };
}

export type AdminAuthResult =
  | { ok: true; status: 200; email: string }
  | { ok: false; status: 401 | 403 | 503; error: string; code: string };

/** Read a trimmed non-empty environment variable from Astro/Vite or Node env. */
export function readAdminEnv(name: string): string | undefined {
  const metaEnv = (import.meta as ImportMeta & { env?: EnvRecord }).env;
  const fromMeta = metaEnv?.[name];
  if (typeof fromMeta === 'string' && fromMeta.trim().length > 0) {
    return fromMeta.trim();
  }
  if (typeof process !== 'undefined' && process.env) {
    const fromProcess = process.env[name];
    if (typeof fromProcess === 'string' && fromProcess.trim().length > 0) {
      return fromProcess.trim();
    }
  }
  return undefined;
}

/** Return public Supabase URL and anon key when configured (safe for client). */
export function getPublicSupabaseConfig(): { url: string; anonKey: string } | null {
  const url = readAdminEnv('SUPABASE_URL');
  const anonKey = readAdminEnv('SUPABASE_ANON_KEY');
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

/** Parse comma- or whitespace-separated admin allow-list emails into lowercase entries. */
export function parseAdminAllowList(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/[\s,]+/)
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry.length > 0);
}

/** Return true when `email` matches an entry in the `ADMIN_EMAIL` allow-list. */
export function isAllowedAdmin(
  email: string | null | undefined,
  allowListRaw: string | undefined,
): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  return parseAdminAllowList(allowListRaw).includes(normalized);
}

/** Extract a Bearer token from an Authorization header, or return null. */
export function extractBearerToken(authHeader: string | null | undefined): string | null {
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim();
  return token ? token : null;
}

function slugifySegment(segment: string): string {
  const stem = segment.replace(/\.[^./]+$/, '');
  return stem
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function prettifySlug(slug: string): string {
  return slug
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function deriveNoteTitle(note: AdminNoteInput, slug: string): string {
  const explicit = note.title ?? note.data?.title;
  if (explicit && explicit.trim()) return explicit.trim();
  const h1 = note.body?.match(/^#\s+(.+?)\s*#*\s*$/m)?.[1]?.trim();
  if (h1) return h1;
  return prettifySlug(slug);
}

/**
 * Build a deterministic, cert-grouped catalog of all cert and note publish slugs
 * using the same slug normalization and `cert/slug` keys as `publish.ts`.
 */
export function buildContentCatalog(
  certs: readonly CertManifest[],
  notes: readonly AdminNoteInput[],
): ContentSlugItem[] {
  const certMap = new Map<string, CertManifest>();
  for (const cert of certs) {
    certMap.set(cert.id, cert);
  }

  const notesByCert = new Map<string, ContentSlugItem[]>();
  const seenNoteSlugs = new Set<string>();

  for (const note of notes) {
    const parts = note.id.split('/').filter(Boolean);
    if (parts.length < 2) continue;
    const certId = parts[0];
    const noteSlug = slugifySegment(parts[parts.length - 1]);
    if (!noteSlug) continue;

    const canonicalSlug = notePublishSlug(certId, noteSlug);
    if (seenNoteSlugs.has(canonicalSlug)) continue;
    seenNoteSlugs.add(canonicalSlug);

    if (!certMap.has(certId)) {
      certMap.set(certId, {
        id: certId,
        code: certId.toUpperCase(),
        title: certId.toUpperCase(),
        modules: [],
      });
    }

    const folder = parts.length > 2 ? parts.slice(1, -1).join('/') : undefined;
    const list = notesByCert.get(certId) ?? [];
    list.push({
      slug: canonicalSlug,
      certId,
      kind: 'note',
      title: deriveNoteTitle(note, noteSlug),
      subtitle: folder ? `${folder} · ${noteSlug}` : noteSlug,
      published: false,
    });
    notesByCert.set(certId, list);
  }

  const sortedCertIds = [...certMap.keys()].sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true }),
  );

  const items: ContentSlugItem[] = [];
  for (const certId of sortedCertIds) {
    const cert = certMap.get(certId)!;
    items.push({
      slug: cert.id,
      certId: cert.id,
      kind: 'cert',
      title: cert.title,
      subtitle: cert.subtitle ? `${cert.code} · ${cert.subtitle}` : cert.code,
      published: false,
    });

    const certNotes = (notesByCert.get(certId) ?? []).sort((a, b) =>
      a.slug.localeCompare(b.slug, undefined, { numeric: true }),
    );
    items.push(...certNotes);
  }

  return items;
}

/** Merge `cert_study_published` rows into a content catalog (default unpublished). */
export function mergePublishState(
  items: readonly ContentSlugItem[],
  rows: readonly PublishRow[],
): ContentSlugItem[] {
  const statusMap = new Map<string, boolean>();
  for (const row of rows) {
    if (typeof row.slug === 'string' && row.slug.length > 0) {
      statusMap.set(row.slug, row.published === true);
    }
  }
  return items.map((item) => ({
    ...item,
    published: statusMap.get(item.slug) === true,
  }));
}

/** Fetch all slug publish states from `cert_study_published`. */
export async function fetchPublishedMap(
  client: AdminPublishClient | SupabaseClient,
): Promise<Map<string, boolean>> {
  const { data, error } = await (client as AdminPublishClient)
    .from(PUBLISHED_TABLE)
    .select('slug, published');

  if (error) {
    throw new Error(`Failed to load ${PUBLISHED_TABLE}: ${error.message}`);
  }

  const map = new Map<string, boolean>();
  for (const row of data ?? []) {
    if (typeof row.slug === 'string' && row.slug.length > 0) {
      map.set(row.slug, row.published === true);
    }
  }
  return map;
}

/** Upsert one slug's published flag into `cert_study_published`. */
export async function setSlugPublished(
  client: AdminPublishClient | SupabaseClient,
  slug: string,
  published: boolean,
): Promise<{ slug: string; published: boolean }> {
  const { error } = await (client as AdminPublishClient)
    .from(PUBLISHED_TABLE)
    .upsert(
      {
        slug,
        published,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'slug' },
    );

  if (error) {
    throw new Error(`Failed to update ${slug} in ${PUBLISHED_TABLE}: ${error.message}`);
  }

  return { slug, published };
}

/** Verify a Bearer JWT against Supabase Auth and the `ADMIN_EMAIL` allow-list. */
export async function authorizeAdminRequest(
  request: Request,
  deps: {
    client: AdminAuthClient | SupabaseClient | null;
    adminEmailRaw: string | undefined;
  },
): Promise<AdminAuthResult> {
  if (!deps.client) {
    return {
      ok: false,
      status: 503,
      code: 'supabase_unconfigured',
      error: 'Admin not configured — see docs/P4-SETUP.md.',
    };
  }

  if (parseAdminAllowList(deps.adminEmailRaw).length === 0) {
    return {
      ok: false,
      status: 503,
      code: 'admin_unconfigured',
      error: 'ADMIN_EMAIL is not configured — see docs/P4-SETUP.md.',
    };
  }

  const token = extractBearerToken(request.headers.get('authorization'));
  if (!token) {
    return {
      ok: false,
      status: 401,
      code: 'missing_token',
      error: 'Sign in required.',
    };
  }

  const { data, error } = await deps.client.auth.getUser(token);
  const email = data.user?.email ?? null;
  if (error || !email) {
    return {
      ok: false,
      status: 401,
      code: 'invalid_session',
      error: error?.message ?? 'Invalid or expired session.',
    };
  }

  if (!isAllowedAdmin(email, deps.adminEmailRaw)) {
    return {
      ok: false,
      status: 403,
      code: 'not_authorized',
      error: `Signed in as ${email}, which is not in ADMIN_EMAIL.`,
    };
  }

  return { ok: true, status: 200, email };
}

/** Trigger a Vercel deploy hook via HTTP POST. */
export async function triggerDeployHook(
  hookUrl: string,
  fetchImpl: typeof fetch = fetch,
): Promise<{ ok: boolean; status: number }> {
  const trimmed = hookUrl.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('DEPLOY_HOOK_URL must be a valid HTTP(S) URL.');
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('DEPLOY_HOOK_URL must be an HTTP(S) URL.');
  }

  const response = await fetchImpl(parsed.toString(), { method: 'POST' });
  return { ok: response.ok, status: response.status };
}
