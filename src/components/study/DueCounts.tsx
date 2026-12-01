import { useEffect } from 'react';
import type { StudyIndex } from '../../lib/study/index-build.ts';
import { dueCountsByModule } from '../../lib/srs/due.ts';
import { localStorageBackend } from '../../lib/srs/store.ts';

export function DueCounts({ index }: { index: StudyIndex }) {
  useEffect(() => {
    const counts = dueCountsByModule(index, localStorageBackend().getAll(), Date.now());
    document.querySelectorAll<HTMLElement>('[data-due-module]').forEach((element) => {
      const module = counts[element.dataset.dueModule ?? ''];
      const count = element.dataset.dueSection ? module?.sections[element.dataset.dueSection] ?? 0 : module?.total ?? 0;
      element.textContent = `${count} due`;
    });
  }, [index]);
  return null;
}
