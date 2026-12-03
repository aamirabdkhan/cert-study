import { basename, extname } from 'node:path';
import { slugify } from './notes.ts';
import { canonicalModuleId, moduleIdFromContent } from './study/module-id.ts';

export interface RecallPrompt {
  n: number;
  prompt: string;
  answer?: string;
}

export interface RecallSheet {
  id: string;
  title: string;
  day?: number;
  prompts: RecallPrompt[];
  trapWarnings: string[];
}

interface ParsedDetails {
  numbered: Map<number, string>;
  text: string;
}

const recallFiles: Record<string, string> = import.meta.env
  ? {
      ...import.meta.glob<string>('../content/certs/*/recall/*.md', {
        eager: true,
        query: '?raw',
        import: 'default',
      }),
      ...import.meta.glob<string>('../content/certs/**/*[Rr]ecall*.md', {
        eager: true,
        query: '?raw',
        import: 'default',
      }),
    }
  : {};

function stripFrontmatter(md: string): { frontmatter: string; body: string } {
  const normalized = md.replace(/\r\n?/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!match) return { frontmatter: '', body: normalized };
  return {
    frontmatter: match[1],
    body: normalized.slice(match[0].length),
  };
}

function parseFrontmatterMeta(frontmatter: string): { title?: string; day?: number } {
  const titleMatch = frontmatter.match(/^title:\s*(.+?)\s*$/m);
  const title = titleMatch?.[1]?.replace(/^(['"])(.*)\1$/, '$2').trim() || undefined;
  const dayMatch = frontmatter.match(/^day:\s*(\d+)\s*$/m);
  const day = dayMatch ? Number(dayMatch[1]) : undefined;
  return { title, day };
}

function firstH1(body: string): string | undefined {
  return body.match(/^#\s+(.+?)\s*#*\s*$/m)?.[1];
}

function prettifyFilename(filename: string): string {
  return basename(filename, extname(filename))
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function parseDetailsBlock(inner: string): ParsedDetails {
  const withoutSummary = inner.replace(/<summary[^>]*>[\s\S]*?<\/summary>/gi, '').trim();
  const numbered = new Map<number, string>();
  const lines = withoutSummary.split('\n');

  let currentNum: number | null = null;
  let currentLines: string[] = [];

  const flush = () => {
    if (currentNum !== null) {
      const value = currentLines.join('\n').trim();
      if (value) numbered.set(currentNum, value);
      currentNum = null;
      currentLines = [];
    }
  };

  for (const line of lines) {
    const itemMatch = line.match(/^\s*(\d+)[.)]\s+(.+?)\s*$/);
    if (itemMatch) {
      flush();
      currentNum = Number(itemMatch[1]);
      currentLines = [itemMatch[2].trim()];
      continue;
    }

    if (currentNum !== null) {
      if (/^#{1,6}\s/.test(line.trim())) {
        flush();
      } else if (line.trim() === '') {
        if (currentLines.length > 0 && currentLines[currentLines.length - 1] !== '') {
          currentLines.push('');
        }
      } else {
        currentLines.push(line.trim());
      }
    }
  }
  flush();

  return { numbered, text: withoutSummary };
}

/** Parse numbered active-recall prompts and optional `<details>` answers from markdown. */
export function parseRecallSheet(md: string): RecallPrompt[] {
  if (!md.trim()) return [];

  const { body } = stripFrontmatter(md);
  const detailsBlocks: ParsedDetails[] = [];

  const withoutDetails = body.replace(
    /<details[^>]*>([\s\S]*?)<\/details>/gi,
    (_full, inner: string) => {
      const index = detailsBlocks.length;
      detailsBlocks.push(parseDetailsBlock(inner));
      return `\n__DETAILS_${index}__\n`;
    },
  );

  const prompts: RecallPrompt[] = [];
  const lines = withoutDetails.split('\n');
  let inCodeFence = false;
  let current: { n: number; lines: string[] } | null = null;
  let groupStart = 0;

  const flushPrompt = () => {
    if (!current) return;
    const text = current.lines.join('\n').trim();
    if (text) prompts.push({ n: current.n, prompt: text });
    current = null;
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (/^```/.test(trimmed)) {
      inCodeFence = !inCodeFence;
      flushPrompt();
      continue;
    }
    if (inCodeFence) continue;

    const detailsMarker = trimmed.match(/^__DETAILS_(\d+)__$/);
    if (detailsMarker) {
      flushPrompt();
      const detail = detailsBlocks[Number(detailsMarker[1])];
      if (!detail) continue;

      if (detail.numbered.size > 0) {
        for (let i = groupStart; i < prompts.length; i += 1) {
          const item = prompts[i];
          if (item.answer === undefined && detail.numbered.has(item.n)) {
            item.answer = detail.numbered.get(item.n);
          }
        }
        groupStart = prompts.length;
      } else if (detail.text && prompts.length > 0) {
        const last = prompts[prompts.length - 1];
        if (last.answer === undefined) last.answer = detail.text;
        groupStart = prompts.length;
      }
      continue;
    }

    const promptMatch = line.match(/^\s*(\d+)[.)]\s+(.+?)\s*$/);
    if (promptMatch) {
      flushPrompt();
      current = { n: Number(promptMatch[1]), lines: [promptMatch[2].trim()] };
      continue;
    }

    if (current) {
      if (
        trimmed === '' ||
        /^#{1,6}\s/.test(trimmed) ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(trimmed) ||
        /^[-*]\s+/.test(trimmed)
      ) {
        flushPrompt();
      } else {
        current.lines.push(trimmed);
      }
    }
  }
  flushPrompt();

  return prompts;
}

function extractTrapWarnings(body: string): string[] {
  const withoutDetails = body.replace(/<details[^>]*>[\s\S]*?<\/details>/gi, '');
  const headingMatch = withoutDetails.match(/^#{1,6}\s+.*trap\s*warning.*$/im);
  if (headingMatch?.index === undefined) return [];

  const section = withoutDetails.slice(headingMatch.index + headingMatch[0].length);
  const warnings: string[] = [];

  for (const line of section.split('\n')) {
    const trimmed = line.trim();
    if (/^#{1,6}\s/.test(trimmed)) break;
    const bullet = trimmed.match(/^[-*]\s+(.+)$/);
    if (bullet) {
      warnings.push(bullet[1].trim());
    } else if (trimmed === '' && warnings.length > 0) {
      break;
    }
  }

  return warnings;
}

/** Build sorted recall sheets for one certification from a raw markdown glob map. */
export function buildRecallSheets(
  files: Record<string, string>,
  certId: string,
  moduleId?: string,
): RecallSheet[] {
  const sheets: RecallSheet[] = [];

  for (const [path, markdown] of Object.entries(files)) {
    const match = path.match(/\/certs\/([^/]+)\/(?:.*\/)?([^/]+\.md)$/);
    if (match?.[1] !== certId) continue;
    if (moduleId && moduleIdFromContent(path, markdown) !== canonicalModuleId(moduleId)) continue;

    const prompts = parseRecallSheet(markdown);
    if (prompts.length === 0) continue;

    const { frontmatter, body } = stripFrontmatter(markdown);
    const meta = parseFrontmatterMeta(frontmatter);
    const filename = match[2];

    sheets.push({
      id: slugify(filename),
      title: meta.title ?? firstH1(body) ?? prettifyFilename(filename),
      ...(meta.day !== undefined ? { day: meta.day } : {}),
      prompts,
      trapWarnings: extractTrapWarnings(body),
    });
  }

  return sheets.sort((a, b) => {
    if (a.day !== undefined && b.day !== undefined && a.day !== b.day) {
      return a.day - b.day;
    }
    if (a.day !== undefined && b.day === undefined) return -1;
    if (a.day === undefined && b.day !== undefined) return 1;
    return a.id.localeCompare(b.id, undefined, { numeric: true });
  });
}

/** Load all bundled recall sheets for a certification. */
export function loadRecallSheets(certId: string): RecallSheet[] {
  return buildRecallSheets(recallFiles, certId);
}
