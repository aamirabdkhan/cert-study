import type { SupabaseClient } from '@supabase/supabase-js';
import { mergeStates } from '../../lib/srs/merge.ts';
import { supabaseBackend, type SupabaseSrsBackend, type SupabaseSrsClient } from '../../lib/srs/supabase-backend.ts';
import type { SrsBackend } from '../../lib/srs/store.ts';
import { chooseBackend } from './sync-select.ts';

export async function chooseSyncedBackend(
  client: SupabaseClient | null,
  userId: string | null | undefined,
  localBackend: SrsBackend,
  cert: string,
): Promise<SrsBackend> {
  if (!client || !userId) return chooseBackend({ client, userId, localBackend, remoteBackend: localBackend });
  const remoteBackend: SupabaseSrsBackend = supabaseBackend(client as unknown as SupabaseSrsClient, userId, cert);
  await remoteBackend.refresh();
  const merged = mergeStates(localBackend.getAll(), remoteBackend.getAll());
  for (const [cardId, state] of Object.entries(merged)) {
    localBackend.set(cardId, state);
    remoteBackend.set(cardId, state);
  }
  void remoteBackend.flush();
  return chooseBackend({ client, userId, localBackend, remoteBackend });
}
