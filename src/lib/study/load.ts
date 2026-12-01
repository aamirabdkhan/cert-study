import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { StudyIndex, StudyModule } from './index-build.ts';

const defaultIndex: StudyIndex = { version: 1, cert: '', modules: [] };
const defaultPath = fileURLToPath(new URL('../../content/vault/_study.json', import.meta.url));

export function readStudyIndex(path = defaultPath): StudyIndex {
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as StudyIndex;
  } catch {
    return defaultIndex;
  }
}

export function moduleById(index: StudyIndex, moduleId: string): StudyModule | undefined {
  return index.modules.find((module) => module.id === moduleId);
}
