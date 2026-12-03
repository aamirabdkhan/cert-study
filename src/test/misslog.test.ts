import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { buildMissCards, loadMissLog, parseMissLog } from '../lib/misslog.ts';

test('parseMissLog parses table rows into front/back review cards with trap type', () => {
  const md = `---
status: draft
---

# CEH v13 — Miss-Log

## Tally
- Active: 3 · Retired: 1

| Date | Fact | Module | Trap | Status |
|---|---|---|---|---|
| 2026-09-14 | MAC address spoofing is classified as an **authentication** attack, not a confidentiality attack | [[Module 01 - Introduction to Ethical Hacking]] | swap | active |
| 2026-09-14 | Smurf attack = ICMP echo to a broadcast address with the victim's spoofed source | [[Module 01 - Introduction to Ethical Hacking]] | blank | active |
| 2026-09-14 | SLE = AV × EF · ALE = SLE × ARO | [[Module 01 - Introduction to Ethical Hacking]] | blank | active |
| 2026-09-10 | Old retired miss should be skipped by default | [[Module 01 - Introduction to Ethical Hacking]] | careless | retired |
`;

  const cards = parseMissLog(md);

  assert.equal(cards.length, 3);

  assert.equal(
    cards[0]?.front,
    'MAC address spoofing is classified as an ____ attack, not a confidentiality attack',
  );
  assert.match(
    cards[0]?.back ?? '',
    /MAC address spoofing is classified as an authentication attack, not a confidentiality attack/,
  );
  assert.match(cards[0]?.back ?? '', /Trap:\s*swap/);
  assert.equal(cards[0]?.trap, 'swap');
  assert.equal(cards[0]?.module, 'Module 01 - Introduction to Ethical Hacking');
  assert.equal(cards[0]?.date, '2026-09-14');

  assert.equal(cards[1]?.front, 'Smurf attack');
  assert.match(cards[1]?.back ?? '', /Smurf attack = ICMP echo to a broadcast address/);
  assert.match(cards[1]?.back ?? '', /Trap:\s*blank/);

  assert.equal(cards[2]?.front, 'SLE = ____ · ALE = ____');
  assert.match(cards[2]?.back ?? '', /SLE = AV × EF · ALE = SLE × ARO/);
});

test('parseMissLog handles aliased wikilinks, missing optional columns, and fallback sentences', () => {
  const md = `| Fact | Trap | Module |
|---|---|---|
| XOR (⊕) outputs 1 only when inputs differ | blank | [[m01-intro|M01 Intro]] |
`;

  const cards = parseMissLog(md);
  assert.equal(cards.length, 1);
  assert.equal(cards[0]?.front, 'XOR (⊕)');
  assert.equal(cards[0]?.module, 'M01 Intro');
  assert.equal(cards[0]?.trap, 'blank');
  assert.match(cards[0]?.back ?? '', /Trap:\s*blank/);
});

test('parseMissLog returns empty array for empty or non-table markdown', () => {
  assert.deepEqual(parseMissLog(''), []);
  assert.deepEqual(parseMissLog('# Miss-Log\n\n- Active: 0 · Retired: 0\n'), []);
});

test('buildMissCards filters by certId and ignores other certs', () => {
  const cehLog = `| Date | Fact | Module | Trap | Status |
|---|---|---|---|---|
| 2026-09-14 | COBIT = ISACA governance framework | [[Module 01]] | blank | active |
`;
  const otherLog = `| Date | Fact | Module | Trap | Status |
|---|---|---|---|---|
| 2026-09-14 | Other cert fact = ignored | [[Module 01]] | swap | active |
`;

  const cards = buildMissCards(
    {
      '../content/certs/ceh/study/miss-log.md': cehLog,
      '../content/certs/secplus/study/miss-log.md': otherLog,
    },
    'ceh',
  );

  assert.equal(cards.length, 1);
  assert.equal(cards[0]?.front, 'COBIT');
});

test('buildMissCards filters by canonical module id, including display and wikilink module names', () => {
  const log = `| Fact | Module | Trap |
|---|---|---|
| M01 fact = shown | [[Module 01 - Intro]] | blank |
| M02 fact = hidden | M02 Footprinting | blank |
`;
  const files = { '../content/certs/ceh/study/miss-log.md': log };

  assert.deepEqual(buildMissCards(files, 'ceh', { moduleId: 'm01' }).map((card) => card.fact), ['M01 fact = shown']);
  assert.deepEqual(buildMissCards(files, 'ceh', { moduleId: 'module 02' }).map((card) => card.fact), ['M02 fact = hidden']);
});

test('loadMissLog returns empty array for unknown cert', () => {
  assert.deepEqual(loadMissLog('missing-cert'), []);
});

test('parseMissLog parses all active entries from the seeded CEH miss-log note', () => {
  const md = readFileSync(
    resolve(import.meta.dirname, '../content/certs/ceh/study/miss-log.md'),
    'utf8',
  );
  const cards = parseMissLog(md);

  assert.equal(cards.length, 26);
  for (const card of cards) {
    assert.ok(card.front.length > 0, 'front should be non-empty');
    assert.ok(card.back.length > 0, 'back should be non-empty');
    assert.ok(card.trap.length > 0, 'trap should be non-empty');
    assert.notEqual(card.front, card.fact, 'front should prompt rather than leak full fact');
  }
});
