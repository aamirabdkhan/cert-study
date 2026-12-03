import { canonicalModuleId } from './study/module-id.ts';

export interface MissCard {
  front: string;
  back: string;
  fact: string;
  trap: string;
  module?: string;
  date?: string;
  status?: string;
}

export interface ParseMissLogOptions {
  includeRetired?: boolean;
  moduleId?: string;
}

const missLogFiles: Record<string, string> = import.meta.env
  ? {
      ...import.meta.glob<string>('../content/certs/**/*[Mm]iss*[Ll]og*.md', {
        eager: true,
        query: '?raw',
        import: 'default',
      }),
      ...import.meta.glob<string>('../content/certs/*/misses/*.md', {
        eager: true,
        query: '?raw',
        import: 'default',
      }),
    }
  : {};

function stripFrontmatter(md: string): string {
  const normalized = md.replace(/\r\n?/g, '\n');
  const match = normalized.match(/^---\n[\s\S]*?\n---\n?/);
  return match ? normalized.slice(match[0].length) : normalized;
}

function splitTableRow(line: string): string[] | null {
  const trimmed = line.trim();
  if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) return null;

  const inner = trimmed.slice(1, -1);
  const cells: string[] = [];
  let current = '';
  let inWikilink = false;
  let inCode = false;

  for (let i = 0; i < inner.length; i += 1) {
    const ch = inner[i];
    if (ch === '\\' && inner[i + 1] === '|') {
      current += '|';
      i += 1;
    } else if (ch === '`') {
      inCode = !inCode;
      current += ch;
    } else if (!inCode && ch === '[' && inner[i + 1] === '[') {
      inWikilink = true;
      current += '[[';
      i += 1;
    } else if (inWikilink && ch === ']' && inner[i + 1] === ']') {
      inWikilink = false;
      current += ']]';
      i += 1;
    } else if (ch === '|' && !inWikilink && !inCode) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function isSeparatorRow(cells: string[]): boolean {
  return cells.length > 0 && cells.every((cell) => /^:?-{2,}:?$/.test(cell));
}

function cleanInlineMarkdown(text: string): string {
  return text
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .trim();
}

function factToFront(rawFact: string): string {
  const normalized = rawFact.trim();
  if (!normalized) return '';
  if (normalized.endsWith('?')) return cleanInlineMarkdown(normalized);

  // Multi-formula lines joined by middle dot: "SLE = AV × EF · ALE = SLE × ARO"
  const dotParts = normalized.split(/\s+·\s+/);
  if (dotParts.length > 1 && dotParts.every((part) => /\s=\s/.test(part))) {
    return dotParts
      .map((part) => `${cleanInlineMarkdown(part.split(/\s=\s/)[0])} = ____`)
      .join(' · ');
  }

  // Standard "Term = definition" miss-log entry
  const eqIndex = normalized.indexOf(' = ');
  if (eqIndex > 0) {
    return cleanInlineMarkdown(normalized.slice(0, eqIndex));
  }

  // Bold-highlighted key term -> cloze blank
  if (/\*\*[^*]+\*\*/.test(normalized)) {
    return cleanInlineMarkdown(normalized.replace(/\*\*[^*]+\*\*/g, '____'));
  }

  // Split on em-dash or colon label if present
  const sepMatch = normalized.match(/^([^—:]{2,80}?)\s+(?:—|:)\s+/);
  if (sepMatch) {
    return cleanInlineMarkdown(sepMatch[1]);
  }

  // Fallback for declarative sentences: extract subject before leading predicate verb
  const verbMatch = normalized.match(
    /^(.+?)\s+(?:is|are|was|were|means|outputs|uses|prevents|allows|requires|protects|provides)\b/i,
  );
  if (verbMatch && verbMatch[1].trim().length >= 2) {
    return cleanInlineMarkdown(verbMatch[1]);
  }

  return cleanInlineMarkdown(normalized);
}

interface TableColumnMap {
  fact: number;
  trap: number;
  module: number;
  date: number;
  status: number;
}

function resolveColumns(headerCells: string[]): TableColumnMap | null {
  const lower = headerCells.map((cell) => cell.toLowerCase().trim());
  const fact = lower.findIndex((c) => ['fact', 'miss', 'prompt', 'question', 'item'].includes(c));
  if (fact === -1) return null;

  return {
    fact,
    trap: lower.findIndex((c) => c === 'trap'),
    module: lower.findIndex((c) => c === 'module'),
    date: lower.findIndex((c) => c === 'date'),
    status: lower.findIndex((c) => c === 'status'),
  };
}

/** Parse markdown miss-log table rows into flashcard-compatible review cards. */
export function parseMissLog(md: string, options: ParseMissLogOptions = {}): MissCard[] {
  if (!md.trim()) return [];

  const { includeRetired = false } = options;
  const lines = stripFrontmatter(md).split('\n');
  const cards: MissCard[] = [];
  let columns: TableColumnMap | null = null;

  for (let i = 0; i < lines.length; i += 1) {
    const cells = splitTableRow(lines[i]);
    if (!cells) {
      columns = null;
      continue;
    }

    if (!columns) {
      const nextCells = i + 1 < lines.length ? splitTableRow(lines[i + 1]) : null;
      if (nextCells && isSeparatorRow(nextCells)) {
        columns = resolveColumns(cells);
        i += 1;
      }
      continue;
    }

    if (isSeparatorRow(cells)) continue;

    const rawFact = cells[columns.fact]?.trim() ?? '';
    if (!rawFact) continue;

    const status = columns.status >= 0 ? cells[columns.status]?.trim().toLowerCase() : undefined;
    if (!includeRetired && status === 'retired') continue;

    const cleanFact = cleanInlineMarkdown(rawFact);
    const trap = columns.trap >= 0 ? cleanInlineMarkdown(cells[columns.trap] ?? '') : '';
    const rawModule = columns.module >= 0 ? cells[columns.module]?.trim() : '';
    const module = rawModule ? cleanInlineMarkdown(rawModule) : undefined;
    const rawDate = columns.date >= 0 ? cells[columns.date]?.trim() : '';
    const date = rawDate || undefined;

    const front = factToFront(rawFact);
    const back = trap ? `${cleanFact}\n\nTrap: ${trap}` : cleanFact;

    cards.push({
      front,
      back,
      fact: cleanFact,
      trap,
      ...(module ? { module } : {}),
      ...(date ? { date } : {}),
      ...(status ? { status } : {}),
    });
  }

  return cards;
}

/** Build combined miss-log review cards for one certification from a raw markdown glob map. */
export function buildMissCards(
  files: Record<string, string>,
  certId: string,
  options: ParseMissLogOptions = {},
): MissCard[] {
  const matchingEntries = Object.entries(files)
    .filter(([path]) => path.match(/\/certs\/([^/]+)\//)?.[1] === certId)
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }));

  const moduleId = canonicalModuleId(options.moduleId);
  return matchingEntries
    .flatMap(([, markdown]) => parseMissLog(markdown, options))
    .filter((card) => !moduleId || canonicalModuleId(card.module) === moduleId);
}

/** Load all bundled active miss-log cards for a certification. */
export function loadMissLog(certId: string, options: ParseMissLogOptions = {}): MissCard[] {
  return buildMissCards(missLogFiles, certId, options);
}
