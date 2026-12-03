#!/usr/bin/env node
// Vault pull — ported from ~/Projects/vault-site/scripts/filter-vault.mjs.
// Loads the vault's .publish/manifest.json, keeps only published + eligible
// notes, resolves their attachments, neutralizes links to unpublished notes,
// and writes the survivors into cert-study's gitignored vault content dir.
import fs from 'node:fs';
import path from 'node:path';
import { loadManifest, resolvePublishState, isHardBlocked } from '../src/lib/vault/resolve.ts';
import { walkVault, isEligibleNote, isAttachment, findEmbeds } from '../src/lib/vault/scan.ts';
import { neutralizeLinks } from '../src/lib/vault/links.ts';
import { loadSiteConfig } from '../src/lib/vault/sections.ts';
import { transformNote } from '../src/lib/vault/transform.ts';
import { resolveVaultDir } from '../src/lib/vault/fetch.ts';
import { vaultNoteToRoute } from '../src/lib/vault/route.ts';
import { parseAnkiTsv } from '../src/lib/study/deck.ts';
import { buildStudyIndex, type BuildModuleInput } from '../src/lib/study/index-build.ts';
import { emptyRoadmap, parseRoadmap } from '../src/lib/study/roadmap.ts';
import { sectionIdForDeckFile } from '../src/lib/study/sections.ts';
import { buildQuizIndex } from '../src/lib/quiz.ts';
import { moduleIdFromContent } from '../src/lib/study/module-id.ts';

function contentSlug(file: string): string {
  return path.posix.basename(file, path.posix.extname(file)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function filesUnder(root: string): string[] {
  if (!fs.existsSync(root)) return [];
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else out.push(full);
    }
  };
  walk(root);
  return out;
}

function assignModuleTools(modules: BuildModuleInput[], certDir: string): BuildModuleInput[] {
  const byDay = new Map(modules.map((module) => [module.day, module.id]));
  const owned = (file: string, text: string) => moduleIdFromContent(file, text, byDay);
  const recallByModule = new Map<string, { slug: string }>();
  const misses = new Set<string>();
  const exams = new Map<string, { slug: string }>();

  for (const file of filesUnder(path.join(certDir, 'study'))) {
    if (!/\.md$/i.test(file)) continue;
    const text = fs.readFileSync(file, 'utf8');
    const moduleId = owned(file, text);
    if (!moduleId) continue;
    if (/recall/i.test(path.basename(file))) recallByModule.set(moduleId, { slug: contentSlug(file) });
    if (/miss[ -]?log/i.test(path.basename(file))) misses.add(moduleId);
  }
  for (const file of filesUnder(path.join(certDir, 'exams'))) {
    if (!/\.json$/i.test(file)) continue;
    const text = fs.readFileSync(file, 'utf8');
    let declaredModule: string | undefined;
    try {
      declaredModule = (JSON.parse(text) as { module?: string }).module;
    } catch {
      continue;
    }
    const moduleId = moduleIdFromContent(file, `---\nmodule: ${declaredModule ?? ''}\n---`, byDay);
    if (moduleId) exams.set(moduleId, { slug: contentSlug(file) });
  }
  return modules.map((module) => ({
    ...module,
    ...(recallByModule.has(module.id) ? { recall: recallByModule.get(module.id)! } : {}),
    ...(misses.has(module.id) ? { misses: true } : {}),
    ...(exams.has(module.id) ? { exam: exams.get(module.id)! } : {}),
  }));
}

export interface PullResult {
  written: string[];
  attachments: string[];
  neutralized: number;
  siteConfigWritten: boolean;
}

function studyModules(vaultDir: string, all: string[], notes: string[], manifest: ReturnType<typeof loadManifest>): BuildModuleInput[] {
  return notes
    .filter((note) => /\(hourly\)\.md$/i.test(note))
    .map((note) => {
      const moduleDir = path.posix.dirname(note);
      const noteMarkdown = fs.readFileSync(path.join(vaultDir, note), 'utf8');
      const filename = path.posix.basename(note, '.md');
      const codeMatch = filename.match(/\bM(\d+)\b/i);
      const code = `M${codeMatch?.[1] ?? '00'}`;
      const id = code.toLowerCase();
      const title = (noteMarkdown.match(/^#\s+(.+)$/m)?.[1] ?? filename)
        .replace(/^M\d+\s*/i, '')
        .replace(/\s*\(hourly\)$/i, '')
        .trim();
      const day = Number(moduleDir.match(/(?:^|\/)Day\s*-\s*(\d+)(?:\/|$)/i)?.[1] ?? 0);
      const moduleFiles = all.filter((file) => file.startsWith(`${moduleDir}/`) && !isHardBlocked(file) && resolvePublishState(file, manifest));
      const cards = moduleFiles.flatMap((file) => {
        const section = sectionIdForDeckFile(path.posix.basename(file));
        if (!section || !/\.tsv$/i.test(file)) return [];
        return parseAnkiTsv(fs.readFileSync(path.join(vaultDir, file), 'utf8'), id, section);
      });
      const quizCounts: BuildModuleInput['quizCounts'] = {};
      for (const file of moduleFiles) {
        const session = path.posix.basename(file).match(/\bSession\s+(\d+)\s+Quiz\.md$/i);
        if (!session) continue;
        const section = `h${session[1]}`;
        const quizIndex = buildQuizIndex(
          { [`/certs/ceh/quizzes/${path.posix.basename(file)}`]: fs.readFileSync(path.join(vaultDir, file), 'utf8') },
          'ceh',
        );
        for (const [slug, quiz] of Object.entries(quizIndex)) {
          const prior = quizCounts[section];
          const questions = typeof prior === 'number' ? [] : prior?.questions ?? [];
          const emitted = quiz.questions.flatMap((question) => {
            const correctIndex = question.answer ? question.options.indexOf(question.answer) : -1;
            return question.options.length >= 2 && correctIndex >= 0
              ? [{ question: question.stem, choices: question.options, correctIndex }]
              : [];
          });
          const nextQuestions = [...questions, ...emitted];
          quizCounts[section] = {
            count: nextQuestions.length,
            questions: nextQuestions,
          };
        }
      }
      return { published: true, id, code, title, day, noteRoute: vaultNoteToRoute(note), noteMarkdown, cards, quizCounts };
    });
}

export async function pullVault(opts: { vaultDir: string; outDir: string; contentDir?: string }): Promise<PullResult> {
  const { vaultDir, outDir, contentDir = path.resolve('src/content/certs') } = opts;
  const manifestPath = path.join(vaultDir, '.publish/manifest.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`vault pull: manifest not found at ${manifestPath}`);
  }
  const manifest = loadManifest(JSON.parse(fs.readFileSync(manifestPath, 'utf8')));

  const all = walkVault(vaultDir);
  const notes = all.filter((p) => resolvePublishState(p, manifest) && isEligibleNote(vaultDir, p));

  // index every attachment by lowercase basename for embed resolution;
  // hard-blocked paths (.obsidian, .trash, …) are never indexed, so they can
  // never be copied into public output even if a published note embeds them.
  const attachIndex = new Map<string, string[]>();
  for (const p of all.filter((p) => isAttachment(p) && !isHardBlocked(p))) {
    const base = path.posix.basename(p).toLowerCase();
    if (!attachIndex.has(base)) attachIndex.set(base, []);
    attachIndex.get(base)!.push(p);
  }

  // attachments referenced by published notes (first basename match wins)
  const attachments = new Set<string>();
  for (const note of notes) {
    const md = fs.readFileSync(path.join(vaultDir, note), 'utf8');
    for (const t of findEmbeds(md)) {
      const cands = attachIndex.get(path.posix.basename(t).toLowerCase());
      if (cands?.length) attachments.add(cands[0]);
    }
  }

  // lookup keys for link neutralization
  const noteKeys = new Set<string>();
  for (const n of notes) {
    noteKeys.add(n.toLowerCase().replace(/\.md$/, ''));
    noteKeys.add(path.posix.basename(n, '.md').toLowerCase());
  }
  const attachKeys = new Set<string>();
  for (const a of attachments) {
    attachKeys.add(a.toLowerCase());
    attachKeys.add(path.posix.basename(a).toLowerCase());
  }
  const isTargetPublished = (target: string, isEmbed: boolean): boolean => {
    const raw = target.trim().toLowerCase();
    const t = raw.replace(/\.md$/, '').replace(/^(\.\.\/)+|^\.\//, '');
    // noteKeys holds each published note's full path AND its bare basename, so
    // noteKeys.has(t) resolves both an Obsidian short link ("foo") and a full
    // path ("public/foo"). We must NOT additionally fall back to basename(t):
    // that would treat [[Private/foo]] as published because some published
    // Public/foo.md shares the basename "foo", leaking a link to a private note.
    if (noteKeys.has(t)) return true;
    if (isEmbed && (attachKeys.has(raw) || attachKeys.has(path.posix.basename(raw)))) return true;
    return false;
  };

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  let neutralized = 0;
  const written: string[] = [];
  for (const note of notes) {
    const raw = fs.readFileSync(path.join(vaultDir, note), 'utf8');
    const { text, count } = neutralizeLinks(transformNote(raw), isTargetPublished);
    neutralized += count;
    const dest = path.join(outDir, note);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, text);
    written.push(note);
  }
  for (const a of attachments) {
    const src = path.join(vaultDir, a);
    if (!fs.existsSync(src)) continue;
    const dest = path.join(outDir, a);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }

  // Emit the site structure (sections) for the build to read. Missing or
  // malformed → the normalized empty default, so the build never breaks.
  let siteRaw: unknown;
  const sitePath = path.join(vaultDir, '.publish/site.json');
  if (fs.existsSync(sitePath)) {
    try { siteRaw = JSON.parse(fs.readFileSync(sitePath, 'utf8')); } catch { siteRaw = undefined; }
  }
  // A schema-malformed site.json must not break the build — fall back to default.
  let siteConfig;
  try {
    siteConfig = loadSiteConfig(siteRaw);
  } catch {
    siteConfig = { version: 1 as const, sections: [] };
  }
  fs.writeFileSync(path.join(outDir, '_site.json'), JSON.stringify(siteConfig, null, 2) + '\n');

  // SF1 keeps old hub loaders until SF2; this normalized index is new source for study pages.
  const study = buildStudyIndex({ cert: 'ceh', modules: assignModuleTools(studyModules(vaultDir, all, notes, manifest), path.join(contentDir, 'ceh')) });
  fs.writeFileSync(path.join(outDir, '_study.json'), JSON.stringify(study, null, 2) + '\n');

  const roadmapNote = notes.find((note) => /(?:^|\/)Plan\/[^/]*Roadmap[^/]*\.md$/i.test(note));
  let roadmap = emptyRoadmap();
  if (roadmapNote) {
    try {
      roadmap = parseRoadmap(fs.readFileSync(path.join(vaultDir, roadmapNote), 'utf8'));
    } catch {
      roadmap = emptyRoadmap();
    }
  }
  fs.writeFileSync(path.join(outDir, '_roadmap.json'), JSON.stringify(roadmap, null, 2) + '\n');

  return { written, attachments: [...attachments], neutralized, siteConfigWritten: true };
}

// CLI: resolve the vault (GitHub tarball or fixture), then pull into the content dir.
const isMain = import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const outDir = process.argv[2] ?? 'src/content/vault';
  resolveVaultDir()
    .then(async ({ dir, source }) => {
      const res = await pullVault({ vaultDir: dir, outDir });
      console.log(
        `vault pull (${source}): ${res.written.length} notes, ${res.attachments.length} attachments, ${res.neutralized} links neutralized → ${outDir}`,
      );
    })
    .catch((err) => {
      console.error(err instanceof Error ? err.message : err);
      process.exit(1);
    });
}
