import type { APIRoute } from 'astro';
import { handlePublish } from '../../../lib/admin/handlers.ts';
export const prerender = false;
export const POST: APIRoute = ({ request }) => handlePublish(request);
