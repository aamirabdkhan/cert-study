import type { APIRoute } from 'astro';
import { handleRebuild } from '../../../lib/admin/handlers.ts';
export const prerender = false;
export const POST: APIRoute = ({ request }) => handleRebuild(request);
