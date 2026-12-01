import { useEffect } from 'react';
import type { StudyIndex } from '../../lib/study/index-build.ts';
import { dueCountsByModule } from '../../lib/srs/due.ts';
import { localStorageBackend } from '../../lib/srs/store.ts';
import { getSupabaseClient } from '../../lib/auth/supabase-client.ts';
import { chooseSyncedBackend } from '../auth/sync.ts';

export function DueCounts({ index }: { index: StudyIndex }) {
  useEffect(() => {
    const local = localStorageBackend();
    const render = (all: ReturnType<typeof local.getAll>) => {
      const counts = dueCountsByModule(index, all, Date.now());
      document.querySelectorAll<HTMLElement>('[data-due-module]').forEach((element) => {
        const module = counts[element.dataset.dueModule ?? ''];
        const count = element.dataset.dueSection ? module?.sections[element.dataset.dueSection] ?? 0 : module?.total ?? 0;
        element.textContent = `${count} due`;
      });
    };
    render(local.getAll());
    const select = async (userId: string | null) => render((await chooseSyncedBackend(getSupabaseClient(), userId, local, index.cert)).getAll());
    const client = getSupabaseClient();
    if (client) void client.auth.getSession().then(({ data }) => select(data.session?.user.id ?? null));
    const onAuth = (event: Event) => void select((event as CustomEvent<string | null>).detail);
    window.addEventListener('cert-sync-auth', onAuth);
    return () => window.removeEventListener('cert-sync-auth', onAuth);
  }, [index]);
  return null;
}
