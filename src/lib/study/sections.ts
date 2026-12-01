// A module's sections come from its note's "## Hour N" headings; deck files
// ("H# Anki.tsv") map to those sections by their number.
export interface StudySection {
  id: string;
  index: number;
  title: string;
}

export function sectionsFromNote(markdown: string): StudySection[] {
  const out: StudySection[] = [];
  for (const line of markdown.split(/\r?\n/)) {
    // level-2 heading only; tolerate emoji/symbol prefixes and : or — separators
    const m = line.match(/^##\s+(?:[^A-Za-z0-9]*\s*)?Hour\s+(\d+)\s*[:—-]\s*(.+?)\s*$/);
    if (m) out.push({ id: `h${m[1]}`, index: Number(m[1]), title: m[2].trim() });
  }
  return out;
}

export function sectionIdForDeckFile(filename: string): string | null {
  const m = filename.match(/^H(\d+)\b/);
  return m ? `h${m[1]}` : null;
}
