import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pullVault } from './vault-pull.ts';

const FIXTURE = path.resolve('src/test/fixtures/vault');
const tmpOut = () => fs.mkdtempSync(path.join(os.tmpdir(), 'vault-out-'));

test('pullVault writes published notes and omits excluded ones', async () => {
  const out = tmpOut();
  const res = await pullVault({ vaultDir: FIXTURE, outDir: out });
  assert.ok(fs.existsSync(path.join(out, 'Notes/a.md')), 'published Notes/a.md written');
  assert.ok(!fs.existsSync(path.join(out, 'Notes/sub/b.md')), 'excluded Notes/sub/b.md omitted');
  assert.ok(res.written.includes('Notes/a.md'));
  assert.ok(!res.written.includes('Notes/sub/b.md'));
});

test('pullVault copies an attachment referenced by a published note', async () => {
  const out = tmpOut();
  const res = await pullVault({ vaultDir: FIXTURE, outDir: out });
  // Notes/a.md embeds pic.png → img/pic.png should be copied
  assert.ok(res.attachments.includes('img/pic.png'));
  assert.ok(fs.existsSync(path.join(out, 'img/pic.png')));
});

test('pullVault throws on a missing manifest', async () => {
  const bare = fs.mkdtempSync(path.join(os.tmpdir(), 'vault-bare-'));
  fs.mkdirSync(path.join(bare, 'Notes'), { recursive: true });
  fs.writeFileSync(path.join(bare, 'Notes/x.md'), '# X');
  await assert.rejects(() => pullVault({ vaultDir: bare, outDir: tmpOut() }), /manifest/i);
});

test('pullVault completes when a published note references a missing embed', async () => {
  const v = fs.mkdtempSync(path.join(os.tmpdir(), 'vault-miss-'));
  fs.mkdirSync(path.join(v, '.publish'), { recursive: true });
  fs.writeFileSync(
    path.join(v, '.publish/manifest.json'),
    JSON.stringify({ version: 1, published: ['note.md'], excluded: [] }),
  );
  fs.writeFileSync(path.join(v, 'note.md'), '# Note\n\n![[missing.png]]\n');
  const out = tmpOut();
  const res = await pullVault({ vaultDir: v, outDir: out });
  assert.ok(res.written.includes('note.md'));
  assert.ok(fs.existsSync(path.join(out, 'note.md')));
});

test('pullVault never copies a hard-blocked attachment even if a published note embeds it', async () => {
  const v = fs.mkdtempSync(path.join(os.tmpdir(), 'vault-hb-'));
  fs.mkdirSync(path.join(v, '.publish'), { recursive: true });
  fs.mkdirSync(path.join(v, '.obsidian'), { recursive: true });
  fs.writeFileSync(
    path.join(v, '.publish/manifest.json'),
    JSON.stringify({ version: 1, published: ['note.md'], excluded: [] }),
  );
  fs.writeFileSync(path.join(v, 'note.md'), '# Note\n\n![[secret.png]]\n');
  fs.writeFileSync(path.join(v, '.obsidian/secret.png'), 'SECRET');
  const out = tmpOut();
  const res = await pullVault({ vaultDir: v, outDir: out });
  assert.ok(!res.attachments.some((a) => a.includes('.obsidian')), 'no hard-blocked attachment indexed');
  assert.ok(!fs.existsSync(path.join(out, '.obsidian/secret.png')));
  assert.ok(!fs.existsSync(path.join(out, 'secret.png')));
});

test('a link to an unpublished note is neutralized despite a published note sharing its basename', async () => {
  const v = fs.mkdtempSync(path.join(os.tmpdir(), 'vault-col-'));
  fs.mkdirSync(path.join(v, '.publish'), { recursive: true });
  fs.mkdirSync(path.join(v, 'Public'), { recursive: true });
  fs.mkdirSync(path.join(v, 'Private'), { recursive: true });
  fs.writeFileSync(
    path.join(v, '.publish/manifest.json'),
    JSON.stringify({ version: 1, published: ['Public/foo.md'], excluded: [] }),
  );
  fs.writeFileSync(path.join(v, 'Public/foo.md'), '# Foo\n\nsee [[Private/foo]] here\n');
  fs.writeFileSync(path.join(v, 'Private/foo.md'), 'secret body');
  const out = tmpOut();
  const res = await pullVault({ vaultDir: v, outDir: out });
  const body = fs.readFileSync(path.join(out, 'Public/foo.md'), 'utf8');
  assert.ok(!body.includes('[['), 'link to private note must be neutralized, not survive');
  assert.ok(res.neutralized >= 1);
});

test('pullVault writes _site.json from the vault .publish/site.json', async () => {
  const v = fs.mkdtempSync(path.join(os.tmpdir(), 'vault-site-'));
  fs.mkdirSync(path.join(v, '.publish'), { recursive: true });
  fs.writeFileSync(path.join(v, '.publish/manifest.json'), JSON.stringify({ version: 1, published: ['n.md'], excluded: [] }));
  fs.writeFileSync(path.join(v, '.publish/site.json'), JSON.stringify({ version: 1, sections: [{ id: 's', title: 'S', children: [] }] }));
  fs.writeFileSync(path.join(v, 'n.md'), '# N');
  const out = tmpOut();
  const res = await pullVault({ vaultDir: v, outDir: out });
  assert.equal(res.siteConfigWritten, true);
  const site = JSON.parse(fs.readFileSync(path.join(out, '_site.json'), 'utf8'));
  assert.equal(site.sections[0].title, 'S');
});

test('pullVault writes study index for published vault modules only', async () => {
  const out = tmpOut();
  await pullVault({ vaultDir: FIXTURE, outDir: out });
  const study = JSON.parse(fs.readFileSync(path.join(out, '_study.json'), 'utf8'));
  const module = study.modules.find((entry: { code: string }) => entry.code === 'M01');
  const h1 = module.sections.find((section: { id: string }) => section.id === 'h1');

  assert.equal(h1.deck.count, 2);
  assert.equal(h1.quiz.count, 2);
  assert.deepEqual(h1.quiz.questions, [
    { question: 'What is ethical hacking?', choices: ['Authorized security testing', 'Unauthorized access'], correctIndex: 0 },
    { question: 'What does CIA stand for?', choices: ['Confidentiality, integrity, availability', 'Control, inspection, audit'], correctIndex: 0 },
  ]);
  assert.equal(study.decks['m01/h1'][0].front, 'What is ethical hacking?');
  assert.equal(study.decks['m01/h1'][0].back, 'Authorized security testing.');
  assert.ok(!study.modules.some((entry: { code: string }) => entry.code === 'M02'));
});

test('pullVault assigns recall, miss-log, and exam tools only to their owning module', async () => {
  const v = fs.mkdtempSync(path.join(os.tmpdir(), 'vault-module-tools-'));
  const content = fs.mkdtempSync(path.join(os.tmpdir(), 'cert-content-'));
  const day1 = 'CEH/Day - 1';
  const day2 = 'CEH/Day - 2';
  fs.mkdirSync(path.join(v, '.publish'), { recursive: true });
  fs.mkdirSync(path.join(v, day1), { recursive: true });
  fs.mkdirSync(path.join(v, day2), { recursive: true });
  fs.mkdirSync(path.join(content, 'ceh/study'), { recursive: true });
  fs.mkdirSync(path.join(content, 'ceh/exams'), { recursive: true });
  fs.writeFileSync(path.join(v, '.publish/manifest.json'), JSON.stringify({ version: 1, published: ['CEH'], excluded: [] }));
  fs.writeFileSync(path.join(v, day1, 'M01 Intro (hourly).md'), '# M01 Intro');
  fs.writeFileSync(path.join(v, day2, 'M02 Recon (hourly).md'), '# M02 Recon');
  fs.writeFileSync(path.join(content, 'ceh/study/recall-day1.md'), '---\nday: 1\n---\n# Recall\n\n1. Prompt');
  fs.writeFileSync(path.join(content, 'ceh/study/miss-log.md'), '| Fact | Module | Trap |\n|---|---|---|\n| Fact | [[Module 01 - Intro]] | blank |');
  fs.writeFileSync(path.join(content, 'ceh/exams/m01-final.json'), JSON.stringify({ id: 'm01-final', module: 'M01', questions: [] }));
  fs.writeFileSync(path.join(content, 'ceh/exams/mock-mixed.json'), JSON.stringify({ id: 'mock-mixed', questions: [{ module: 'M02' }] }));

  const out = tmpOut();
  await pullVault({ vaultDir: v, outDir: out, contentDir: content });
  const modules = JSON.parse(fs.readFileSync(path.join(out, '_study.json'), 'utf8')).modules;
  assert.deepEqual(modules.find((m: { id: string }) => m.id === 'm01').recall, { slug: 'recall-day1' });
  assert.equal(modules.find((m: { id: string }) => m.id === 'm01').misses, true);
  assert.deepEqual(modules.find((m: { id: string }) => m.id === 'm01').exam, { slug: 'm01-final' });
  assert.equal(modules.find((m: { id: string }) => m.id === 'm02').recall, undefined);
  assert.equal(modules.find((m: { id: string }) => m.id === 'm02').misses, undefined);
  assert.equal(modules.find((m: { id: string }) => m.id === 'm02').exam, undefined);
});

test('pullVault emits only answerable single-answer MCQs and derives quiz count from them', async () => {
  const v = fs.mkdtempSync(path.join(os.tmpdir(), 'vault-quiz-filter-'));
  const dayDir = 'CEH/Day - 1';
  fs.mkdirSync(path.join(v, '.publish'), { recursive: true });
  fs.mkdirSync(path.join(v, dayDir), { recursive: true });
  fs.writeFileSync(path.join(v, '.publish/manifest.json'), JSON.stringify({ version: 1, published: [dayDir], excluded: [] }));
  fs.writeFileSync(path.join(v, dayDir, 'M01 Intro (hourly).md'), '# M01 Intro (hourly)\n\n## Hour 1: Quiz');
  fs.writeFileSync(path.join(v, dayDir, 'M01 Session 1 Quiz.md'), `**1. Kept?**
- [ ] Wrong
- [x] Right

**2. Fill this blank: ____**

**3. Multiple answers?**
- [x] First
- [x] Second

**4. No answer?**
- [ ] Alpha
- [ ] Beta
`);

  const out = tmpOut();
  await pullVault({ vaultDir: v, outDir: out });
  const study = JSON.parse(fs.readFileSync(path.join(out, '_study.json'), 'utf8'));
  const quiz = study.modules[0].sections[0].quiz;
  assert.deepEqual(quiz.questions, [{ question: 'Kept?', choices: ['Wrong', 'Right'], correctIndex: 1 }]);
  assert.equal(quiz.count, quiz.questions.length);
});

test('pullVault excludes manifest-blocked deck and quiz files from the public study index', async () => {
  const v = fs.mkdtempSync(path.join(os.tmpdir(), 'vault-study-gate-'));
  const dayDir = 'CEH/Day - 1';
  const moduleNote = `${dayDir}/M01 Introduction (hourly).md`;
  fs.mkdirSync(path.join(v, '.publish'), { recursive: true });
  fs.mkdirSync(path.join(v, dayDir), { recursive: true });
  fs.writeFileSync(path.join(v, '.publish/manifest.json'), JSON.stringify({
    version: 1,
    published: [dayDir],
    excluded: [`${dayDir}/H2 Anki.tsv`, `${dayDir}/M01 Session 2 Quiz.md`],
  }));
  fs.writeFileSync(path.join(v, moduleNote), '# M01 Introduction (hourly)\n\n## Hour 1: Public\n\n## Hour 2: Private assets');
  fs.writeFileSync(path.join(v, dayDir, 'H1 Anki.tsv'), 'Public front\tPublic back\n');
  fs.writeFileSync(path.join(v, dayDir, 'H2 Anki.tsv'), 'Private front\tPrivate back\n');
  fs.writeFileSync(path.join(v, dayDir, 'M01 Session 2 Quiz.md'), '**1. Private question**\n- [x] Private answer\n');

  const out = tmpOut();
  await pullVault({ vaultDir: v, outDir: out });
  const study = JSON.parse(fs.readFileSync(path.join(out, '_study.json'), 'utf8'));
  const module = study.modules[0];
  assert.equal(module.sections.find((section: { id: string }) => section.id === 'h1').deck.count, 1);
  assert.equal(module.sections.find((section: { id: string }) => section.id === 'h2').deck.count, 0);
  assert.equal(module.sections.find((section: { id: string }) => section.id === 'h2').quiz.count, 0);
  assert.equal(study.decks['m01/h2'], undefined);
});

test('pullVault writes an empty default _site.json when none exists', async () => {
  const v = fs.mkdtempSync(path.join(os.tmpdir(), 'vault-nosite-'));
  fs.mkdirSync(path.join(v, '.publish'), { recursive: true });
  fs.writeFileSync(path.join(v, '.publish/manifest.json'), JSON.stringify({ version: 1, published: [], excluded: [] }));
  const out = tmpOut();
  await pullVault({ vaultDir: v, outDir: out });
  const site = JSON.parse(fs.readFileSync(path.join(out, '_site.json'), 'utf8'));
  assert.deepEqual(site, { version: 1, sections: [] });
});

test('pullVault falls back to default _site.json when site.json is schema-malformed', async () => {
  const v = fs.mkdtempSync(path.join(os.tmpdir(), 'vault-badsite-'));
  fs.mkdirSync(path.join(v, '.publish'), { recursive: true });
  fs.writeFileSync(path.join(v, '.publish/manifest.json'), JSON.stringify({ version: 1, published: [], excluded: [] }));
  fs.writeFileSync(path.join(v, '.publish/site.json'), JSON.stringify({ version: 1, sections: [{ id: 'x', children: [] }] })); // missing title
  const out = tmpOut();
  await pullVault({ vaultDir: v, outDir: out }); // must not throw
  const site = JSON.parse(fs.readFileSync(path.join(out, '_site.json'), 'utf8'));
  assert.deepEqual(site, { version: 1, sections: [] });
});

test('pullVault emits a roadmap index from the published plan note', async () => {
  const v = fs.mkdtempSync(path.join(os.tmpdir(), 'vault-roadmap-'));
  const plan = '03 - Certifications/CEH v13/Plan';
  fs.mkdirSync(path.join(v, '.publish'), { recursive: true });
  fs.mkdirSync(path.join(v, plan), { recursive: true });
  fs.writeFileSync(path.join(v, '.publish/manifest.json'), JSON.stringify({ version: 1, published: [plan], excluded: [] }));
  fs.writeFileSync(path.join(v, plan, 'CEH v13 — 45-Day Roadmap.md'), `Start = Tue 01 Dec 2026\n\n| Day | Date | Focus | Type |\n|---|---|---|---|\n| 1 | Tue 01 Dec | M01 Introduction | teach |\n| 7 | Mon 07 Dec | **Practice Exam #1** | practice |`);
  const out = tmpOut();
  await pullVault({ vaultDir: v, outDir: out });
  const roadmap = JSON.parse(fs.readFileSync(path.join(out, '_roadmap.json'), 'utf8'));
  assert.equal(roadmap.startDate, '2026-12-01');
  assert.deepEqual(roadmap.days[0], { day: 1, date: 'Tue 01 Dec', focus: 'M01 Introduction', type: 'teach', moduleId: 'm01' });
  assert.equal(roadmap.days[1].examRef, 'day7');
});

test('pullVault emits the empty roadmap default when no published roadmap exists', async () => {
  const v = fs.mkdtempSync(path.join(os.tmpdir(), 'vault-no-roadmap-'));
  fs.mkdirSync(path.join(v, '.publish'), { recursive: true });
  fs.writeFileSync(path.join(v, '.publish/manifest.json'), JSON.stringify({ version: 1, published: [], excluded: [] }));
  const out = tmpOut();
  await pullVault({ vaultDir: v, outDir: out });
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(out, '_roadmap.json'), 'utf8')), { version: 1, startDate: '', days: [] });
});
