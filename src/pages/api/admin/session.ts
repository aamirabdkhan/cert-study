import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import {
  authorizeAdminRequest,
  buildContentCatalog,
  readAdminEnv,
} from '../../../lib/admin.ts';
import { allCertIds, loadCert } from '../../../lib/certs.ts';
import { parseNote } from '../../../lib/notes.ts';
import { getSupabase } from '../../../lib/supabase.ts';

export const prerender = false;

export const GET: APIRoute = async ({ request }) => {
  const auth = await authorizeAdminRequest(request, {
    client: getSupabase(),
    adminEmailRaw: readAdminEnv('ADMIN_EMAIL'),
  });

  if (!auth.ok) {
    return Response.json(
      { authorized: false, code: auth.code, error: auth.error },
      { status: auth.status },
    );
  }

  const [certs, allNotes] = await Promise.all([
    Promise.resolve(allCertIds().map((id) => loadCert(id))),
    getCollection('certs'),
  ]);

  const catalog = buildContentCatalog(
    certs,
    allNotes.map((entry) => ({
      id: entry.id,
      title: parseNote(entry.data, entry.body ?? '', entry.id.split('/').pop()!).title,
    })),
  );

  return Response.json(
    {
      authorized: true,
      email: auth.email,
      deployHookConfigured: Boolean(readAdminEnv('DEPLOY_HOOK_URL')),
      catalog,
    },
    { status: 200 },
  );
};
