import type { APIRoute } from 'astro';
import {
  authorizeAdminRequest,
  readAdminEnv,
  triggerDeployHook,
} from '../../../lib/admin.ts';
import { getSupabase } from '../../../lib/supabase.ts';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const auth = await authorizeAdminRequest(request, {
    client: getSupabase(),
    adminEmailRaw: readAdminEnv('ADMIN_EMAIL'),
  });

  if (!auth.ok) {
    return Response.json(
      { ok: false, code: auth.code, error: auth.error },
      { status: auth.status },
    );
  }

  const hookUrl = readAdminEnv('DEPLOY_HOOK_URL');
  if (!hookUrl) {
    return Response.json(
      {
        ok: false,
        code: 'hook_unconfigured',
        error: 'DEPLOY_HOOK_URL is not configured — see docs/P4-SETUP.md.',
      },
      { status: 503 },
    );
  }

  try {
    const result = await triggerDeployHook(hookUrl);
    if (!result.ok) {
      return Response.json(
        {
          ok: false,
          code: 'hook_failed',
          error: `Deploy hook returned HTTP ${result.status}.`,
        },
        { status: 502 },
      );
    }

    return Response.json({ ok: true, status: result.status }, { status: 200 });
  } catch (err) {
    return Response.json(
      {
        ok: false,
        code: 'hook_error',
        error: err instanceof Error ? err.message : 'Failed to trigger deploy hook.',
      },
      { status: 502 },
    );
  }
};
