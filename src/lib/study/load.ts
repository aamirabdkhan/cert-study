import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { StudyIndex, StudyModule } from './index-build.ts';
import { emptyRoadmap, type RoadmapIndex } from './roadmap.ts';

const defaultIndex: StudyIndex = { version: 1, cert: '', decks: {}, modules: [] };
// `import.meta.url` points into Astro's build output after bundling; cwd stays repo root.
const defaultPath = path.resolve(process.cwd(), 'src/content/vault/_study.json');
const defaultRoadmapPath = path.resolve(process.cwd(), 'src/content/vault/_roadmap.json');

export function readStudyIndex(path = defaultPath): StudyIndex {
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as StudyIndex;
  } catch {
    return defaultIndex;
  }
}

export function readRoadmap(filePath = defaultRoadmapPath): RoadmapIndex {
  try {
    return JSON.parse(readFileSync(filePath, 'utf8')) as RoadmapIndex;
  } catch {
    return emptyRoadmap();
  }
}

export function moduleById(index: StudyIndex, moduleId: string): StudyModule | undefined {
  return index.modules.find((module) => module.id === moduleId);
}
