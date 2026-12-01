export type RoadmapType = 'teach' | 'practice' | 'mock' | 'repair' | 'sweep' | 'buffer';

export interface RoadmapDay {
  day: number;
  date: string;
  focus: string;
  type: RoadmapType;
  moduleId?: string;
  examRef?: string;
}

export interface RoadmapIndex {
  version: 1;
  startDate: string;
  days: RoadmapDay[];
}

export const emptyRoadmap = (): RoadmapIndex => ({ version: 1, startDate: '', days: [] });

const types: RoadmapType[] = ['teach', 'practice', 'mock', 'repair', 'sweep', 'buffer'];
const clean = (value: string) => value.replace(/\*\*/g, '').trim();

function dateFromStart(markdown: string): string {
  const match = markdown.match(/\bStart\s*=\s*(?:\*\*)?(?:\w{3}\s+)?(\d{1,2})\s+(\w{3,9})\s+(\d{4})/i);
  if (!match) return '';
  const [, day, month, year] = match;
  const parsed = new Date(`${month} ${day}, ${year}`);
  if (Number.isNaN(parsed.valueOf())) return '';
  return `${year}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${day.padStart(2, '0')}`;
}

function rowType(typeCell: string, focus: string): RoadmapType | undefined {
  const fromCell = typeCell.toLowerCase();
  const explicit = types.find((type) => new RegExp(`\\b${type}\\b`).test(fromCell));
  if (explicit) return explicit;
  if (/\bM\d+\b/i.test(focus)) return 'teach';
  const fromFocus = focus.toLowerCase();
  return types.find((type) => new RegExp(`\\b${type}\\b`).test(fromFocus));
}

export function parseRoadmap(markdown: string): RoadmapIndex {
  const days: RoadmapDay[] = [];
  const lines = markdown.split(/\r?\n/);
  let inSchedule = false;
  let mockCount = 0;

  for (const line of lines) {
    if (/^\|\s*Day\s*\|\s*Date\s*\|\s*Focus\s*\|\s*Type\s*\|\s*$/i.test(line.trim())) {
      inSchedule = true;
      continue;
    }
    if (!inSchedule || !line.trim().startsWith('|') || /^\|\s*-+/.test(line.trim())) continue;
    const cells = line.split('|').slice(1, -1).map(clean);
    if (cells.length < 4 || !/^\d+$/.test(cells[0])) continue;
    const [dayCell, date, focus, typeCell] = cells;
    const type = rowType(typeCell, focus);
    if (!type) continue;
    const day = Number(dayCell);
    const module = focus.match(/\bM(\d+)\b/i);
    const entry: RoadmapDay = { day, date, focus, type };
    if (type === 'teach' && module) entry.moduleId = `m${module[1].padStart(2, '0')}`;
    if (type === 'practice') entry.examRef = `day${day}`;
    if (type === 'mock') {
      mockCount += 1;
      entry.examRef = ['mock1-a', 'mock1-b', 'mock2-a', 'mock2-b'][mockCount - 1];
    }
    days.push(entry);
  }
  return { version: 1, startDate: dateFromStart(markdown), days };
}
