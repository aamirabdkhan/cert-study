import assert from 'node:assert';
import { test } from 'node:test';
import {
  buildRecallSheets,
  loadRecallSheets,
  parseRecallSheet,
} from '../lib/recall.ts';

test('parseRecallSheet parses numbered prompts without answers and ignores trailing sections', () => {
  const md = `---
day: 1
tags: [kill-chain, recon]
---

# Day 1 Recall — Module 01: Introduction to Ethical Hacking

Write each from memory, no notes:

1. CIA triad — the 3, plus what each one actually means.
2. The 5 hacking phases, in order [count from the last phase back to check].
3. Authenticity vs Non-repudiation — define both so they don't blur.

## Trap warning
- Swap-bait: Authenticity vs Non-repudiation (#3).

Do #1–2 first for a fast win.
`;

  assert.deepEqual(parseRecallSheet(md), [
    { n: 1, prompt: 'CIA triad — the 3, plus what each one actually means.' },
    { n: 2, prompt: 'The 5 hacking phases, in order [count from the last phase back to check].' },
    { n: 3, prompt: "Authenticity vs Non-repudiation — define both so they don't blur." },
  ]);
});

test('parseRecallSheet maps grouped <details> numbered answers and excludes them from prompts', () => {
  const md = `1. *Scenario:* An ethical hacker performs WHOIS lookups. **What type of recon?**
2. *Scenario:* A hacker uses ADS on NTFS. **Which phase?**

<details>
<summary><b>Reveal Answers</b></summary>

1. **Passive Reconnaissance (Passive Footprinting)**.
2. **Phase 5: Covering Tracks**.
</details>
`;

  assert.deepEqual(parseRecallSheet(md), [
    {
      n: 1,
      prompt: '*Scenario:* An ethical hacker performs WHOIS lookups. **What type of recon?**',
      answer: '**Passive Reconnaissance (Passive Footprinting)**.',
    },
    {
      n: 2,
      prompt: '*Scenario:* A hacker uses ADS on NTFS. **Which phase?**',
      answer: '**Phase 5: Covering Tracks**.',
    },
  ]);
});

test('parseRecallSheet attaches per-prompt <details> answers when unnumbered', () => {
  const md = `1. State the two risk formulas.
<details>
<summary>Show answer</summary>
SLE = AV × EF
ALE = SLE × ARO
</details>

2. Name the 7 Cyber Kill Chain stages.
`;

  assert.deepEqual(parseRecallSheet(md), [
    {
      n: 1,
      prompt: 'State the two risk formulas.',
      answer: 'SLE = AV × EF\nALE = SLE × ARO',
    },
    {
      n: 2,
      prompt: 'Name the 7 Cyber Kill Chain stages.',
    },
  ]);
});

test('parseRecallSheet returns empty array for empty or non-prompt markdown', () => {
  assert.deepEqual(parseRecallSheet(''), []);
  assert.deepEqual(parseRecallSheet('# Empty sheet\n\nNo numbered prompts yet.\n'), []);
});

test('buildRecallSheets filters by certId, extracts metadata/traps, and sorts by day then id', () => {
  const day2 = `---
day: 2
---
# Day 2 Recall — Footprinting

1. Passive vs Active footprinting.
`;
  const day1 = `---
day: 1
---
# Day 1 Recall — Intro

1. CIA triad.

## Trap warning
- Don't merge phases and kill chain.
`;
  const otherCert = `# Other Cert\n\n1. Should be ignored.\n`;

  const sheets = buildRecallSheets(
    {
      '../content/certs/ceh/study/recall-day2.md': day2,
      '../content/certs/ceh/study/Day 1 Recall Topics.md': day1,
      '../content/certs/secplus/study/recall-day1.md': otherCert,
    },
    'ceh',
  );

  assert.equal(sheets.length, 2);
  assert.equal(sheets[0]?.id, 'day-1-recall-topics');
  assert.equal(sheets[0]?.title, 'Day 1 Recall — Intro');
  assert.equal(sheets[0]?.day, 1);
  assert.deepEqual(sheets[0]?.trapWarnings, ["Don't merge phases and kill chain."]);
  assert.equal(sheets[0]?.prompts.length, 1);

  assert.equal(sheets[1]?.id, 'recall-day2');
  assert.equal(sheets[1]?.day, 2);
});

test('buildRecallSheets limits sheets to canonical module id from frontmatter, filename, or day', () => {
  const files = {
    '../content/certs/ceh/study/recall-day1.md': '---\nday: 1\n---\n# M01\n\n1. First.',
    '../content/certs/ceh/study/m02-recall.md': '---\nmodule: Module 02\n---\n# M02\n\n1. Second.',
  };

  assert.deepEqual(buildRecallSheets(files, 'ceh', 'm01').map((sheet) => sheet.id), ['recall-day1']);
  assert.deepEqual(buildRecallSheets(files, 'ceh', 'M02').map((sheet) => sheet.id), ['m02-recall']);
});

test('loadRecallSheets returns empty array for unknown cert', () => {
  assert.deepEqual(loadRecallSheets('missing-cert'), []);
});
