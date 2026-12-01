import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseRoadmap } from './roadmap.ts';

const roadmap = `# CEH v13 — Year-End Sprint Roadmap (31 days)

Start = **Tue 01 Dec 2026**.

| Day | Date | Focus | Type |
|---|---|---|---|
| 1 | Tue 01 Dec | M01 Introduction to Ethical Hacking | teach (light) |
| 2 | Wed 02 Dec | M02 Footprinting & Reconnaissance | teach (dense) |
| 3 | Thu 03 Dec | M03 Scanning Networks | teach (dense) |
| 4 | Fri 04 Dec | M04 Enumeration | teach (dense) |
| 5 | Sat 05 Dec | M05 Vulnerability Analysis | teach (light) |
| 6 | Sun 06 Dec | M06 System Hacking | teach (dense) |
| 7 | Mon 07 Dec | **Practice Exam #1** (M01–M06) | practice |
| 8 | Tue 08 Dec | M07 Malware Threats | teach (dense) |
| 9 | Wed 09 Dec | M08 Sniffing | teach (dense) |
| 10 | Thu 10 Dec | M09 Social Engineering | teach (light) |
| 11 | Fri 11 Dec | M10 Denial-of-Service | teach (light) |
| 12 | Sat 12 Dec | M11 Session Hijacking | teach (light) |
| 13 | Sun 13 Dec | M12 Evading IDS, Firewalls & Honeypots | teach (dense) |
| 14 | Mon 14 Dec | **Practice Exam #2** (M07–M12) | practice |
| 15 | Tue 15 Dec | M13 Hacking Web Servers | teach (light) |
| 16 | Wed 16 Dec | M14 Hacking Web Applications | teach (dense) |
| 17 | Thu 17 Dec | M15 SQL Injection | teach (light) |
| 18 | Fri 18 Dec | M16 Hacking Wireless Networks | teach (light) |
| 19 | Sat 19 Dec | M17 Hacking Mobile Platforms | teach (light) |
| 20 | Sun 20 Dec | M18 IoT & OT Hacking | teach (dense) |
| 21 | Mon 21 Dec | **Practice Exam #3** (M13–M18) | practice |
| 22 | Tue 22 Dec | M19 Cloud Computing | teach (light) |
| 23 | Wed 23 Dec | M20 Cryptography | teach (dense) |
| 24 | Thu 24 Dec | Buffer / catch-up any slipped module | buffer |
| 25 | Fri 25 Dec | **Mock Exam #1 — Part A** (Q1–62, timed) | mock |
| 26 | Sat 26 Dec | **Mock Exam #1 — Part B** (Q63–125, score all) | mock |
| 27 | Sun 27 Dec | Repair day — work the Mock-1 misses | repair |
| 28 | Mon 28 Dec | **Mock Exam #2 — Part A** (Q1–62, timed) | mock |
| 29 | Tue 29 Dec | **Mock Exam #2 — Part B** (Q63–125, score all) | mock |
| 30 | Wed 30 Dec | Final sweep — all-20 trap-list pass | sweep |
| 31 | Thu 31 Dec | Buffer / exam-ready — logistics | buffer |`;

test('parseRoadmap parses the 31-day sprint and routes its special days', () => {
  const index = parseRoadmap(roadmap);

  assert.equal(index.startDate, '2026-12-01');
  assert.equal(index.days.length, 31);
  assert.deepEqual(index.days[0], { day: 1, date: 'Tue 01 Dec', focus: 'M01 Introduction to Ethical Hacking', type: 'teach', moduleId: 'm01' });
  assert.equal(index.days[6]?.examRef, 'day7');
  assert.equal(index.days[23]?.type, 'buffer');
  assert.equal(index.days[24]?.examRef, 'mock1-a');
  assert.equal(index.days[26]?.type, 'repair');
  assert.equal(index.days[29]?.type, 'sweep');
});

test('parseRoadmap classifies a module focus when its type cell is empty', () => {
  const index = parseRoadmap(`Start = Tue 01 Dec 2026\n\n| Day | Date | Focus | Type |\n|---|---|---|---|\n| 1 | Tue 01 Dec | M01 Intro | |`);
  assert.deepEqual(index.days[0], { day: 1, date: 'Tue 01 Dec', focus: 'M01 Intro', type: 'teach', moduleId: 'm01' });
});
