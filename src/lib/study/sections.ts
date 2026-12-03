// A module's sections come from its note's "## Hour N" headings; deck files
// ("H# Anki.tsv") map to those sections by their number.
export interface StudySection {
  id: string;
  index: number;
  title: string;
}

function hourHeading(line: string): RegExpMatchArray | null {
  // level-2 heading only; tolerate emoji/symbol prefixes and : or — separators
  return line.match(/^##\s+(?:[^A-Za-z0-9]*\s*)?Hour\s+(\d+)\s*[:—-]\s*(.+?)\s*$/);
}

export function sectionsFromNote(markdown: string): StudySection[] {
  const out: StudySection[] = [];
  for (const line of markdown.split(/\r?\n/)) {
    const m = hourHeading(line);
    if (m) out.push({ id: `h${m[1]}`, index: Number(m[1]), title: m[2].trim() });
  }
  return out;
}

/** Returns one Hour section, from its level-2 heading to (not including) next Hour. */
export function sliceHour(markdown: string, hourIndex: number): string | null {
  const lines = markdown.split(/\r?\n/);
  const start = lines.findIndex((line) => Number(hourHeading(line)?.[1]) === hourIndex);
  if (start < 0) return null;

  const end = lines.findIndex((line, index) => index > start && hourHeading(line) !== null);
  return lines.slice(start, end < 0 ? undefined : end).join('\n');
}

export function sectionIdForDeckFile(filename: string): string | null {
  const m = filename.match(/^H(\d+)\b/);
  return m ? `h${m[1]}` : null;
}
