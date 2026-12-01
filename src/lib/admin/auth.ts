// Admin session auth — ported from ~/Projects/vault-admin/src/lib/auth.ts.
// A stateless HMAC token: valid iff it equals HMAC(SESSION_SECRET, fixed msg).
import { createHmac, timingSafeEqual } from 'node:crypto';

const COOKIE_NAME = 'cert_study_session';

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`missing required env var ${name}`);
  return v;
}

export function sessionToken(): string {
  return createHmac('sha256', requireEnv('SESSION_SECRET'))
    .update('cert-study-admin-session-v1')
    .digest('hex');
}

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

export function isValidSession(cookieValue: string | undefined): boolean {
  if (!cookieValue) return false;
  return safeEqual(cookieValue, sessionToken());
}

export { COOKIE_NAME };
