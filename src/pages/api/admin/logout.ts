import type { APIRoute } from 'astro';
import { handleLogout } from '../../../lib/admin/handlers.ts';
export const prerender = false;
export const POST: APIRoute = ({ request }) => handleLogout(request);
