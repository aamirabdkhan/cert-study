import type { APIRoute } from 'astro';
import { handleLogin } from '../../../lib/admin/handlers.ts';
export const prerender = false;
export const POST: APIRoute = ({ request }) => handleLogin(request);
