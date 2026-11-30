import { createClient, type SupabaseClient } from '@supabase/supabase-js';

type EnvRecord = Record<string, string | undefined>;

let cachedClient: SupabaseClient | null = null;
let cachedKey: string | null = null;

function readEnv(name: string): string | undefined {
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

function resolveConfig(): { url: string; anonKey: string } | null {
  const url = readEnv('SUPABASE_URL');
  const anonKey = readEnv('SUPABASE_ANON_KEY');
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

/** Returns true when both SUPABASE_URL and SUPABASE_ANON_KEY are configured. */
export function isConfigured(): boolean {
  return resolveConfig() !== null;
}

/** Returns a cached Supabase client when configured, or null when env is unset. */
export function getSupabase(): SupabaseClient | null {
  const config = resolveConfig();
  if (!config) return null;

  const key = `${config.url}\0${config.anonKey}`;
  if (cachedClient && cachedKey === key) {
    return cachedClient;
  }

  cachedClient = createClient(config.url, config.anonKey);
  cachedKey = key;
  return cachedClient;
}
