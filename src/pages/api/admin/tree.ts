import type { APIRoute } from 'astro';
import { handleTree } from '../../../lib/admin/handlers.ts';
export const prerender = false;
export const GET: APIRoute = ({ request }) => handleTree(request);
