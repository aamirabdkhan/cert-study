import type { SrsState } from './schedule.ts';
import type { SrsBackend } from './store.ts';

type Row = Record<string, unknown>;

export interface SupabaseSrsClient {
  from(table: 'cert_srs'): {
    select(columns: string): { eq(column: 'user_id', userId: string): PromiseLike<{ data: Row[] | null; error: unknown }> };
    upsert(rows: Row[], options: { onConflict: 'user_id,card_id' }): PromiseLike<{ error: unknown }>;
  };
}

export interface SupabaseSrsBackend extends SrsBackend {
  refresh(): Promise<Record<string, SrsState>>;
  flush(): Promise<void>;
}

function time(value: unknown): number {
  if (typeof value === 'number') return value;
  const parsed = Date.parse(String(value));
  return Number.isFinite(parsed) ? parsed : 0;
}

function stateFromRow(row: Row): SrsState {
  return {
    ease: Number(row.ease), intervalDays: Number(row.interval_days), due: time(row.due),
    reps: Number(row.reps), lapses: Number(row.lapses), lastReviewed: time(row.last_reviewed),
  };
}

function rowFromState(userId: string, cert: string, cardId: string, state: SrsState): Row {
  const iso = (value: number) => new Date(value).toISOString();
  return {
    user_id: userId, card_id: cardId, cert, ease: state.ease, interval_days: state.intervalDays,
    due: iso(state.due), reps: state.reps, lapses: state.lapses,
    last_reviewed: iso(state.lastReviewed), updated_at: iso(state.lastReviewed),
  };
}

export function supabaseBackend(client: SupabaseSrsClient, userId: string, cert = 'ceh'): SupabaseSrsBackend {
  let snapshot: Record<string, SrsState> = {};
  const queue = new Map<string, Row>();
  let flushTimer: ReturnType<typeof setTimeout> | undefined;

  async function flush() {
    if (flushTimer) { clearTimeout(flushTimer); flushTimer = undefined; }
    const rows = [...queue.values()];
    if (!rows.length) return;
    try {
      const { error } = await client.from('cert_srs').upsert(rows, { onConflict: 'user_id,card_id' });
      if (error) return;
      for (const row of rows) {
        const cardId = String(row.card_id);
        if (queue.get(cardId) === row) queue.delete(cardId);
      }
    } catch {
      // Offline errors keep queued rows for next flush.
    }
  }

  return {
    getAll: () => ({ ...snapshot }),
    set(cardId, state) {
      snapshot = { ...snapshot, [cardId]: state };
      queue.set(cardId, rowFromState(userId, cert, cardId, state));
      if (flushTimer) clearTimeout(flushTimer);
      flushTimer = setTimeout(() => { void flush(); }, 500);
      flushTimer.unref?.();
    },
    async refresh() {
      const { data, error } = await client.from('cert_srs').select('*').eq('user_id', userId);
      if (error) return { ...snapshot };
      snapshot = Object.fromEntries((data ?? []).map((row) => [String(row.card_id), stateFromRow(row)]));
      return { ...snapshot };
    },
    flush,
  };
}
