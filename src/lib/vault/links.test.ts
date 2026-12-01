import { test } from 'node:test';
import assert from 'node:assert';
import { neutralizeLinks } from './links.ts';

// isTargetPublished stub: only "Public" (and attachment "pic.png") are published.
const pub = (target: string, isEmbed: boolean) =>
  target === 'Public' || (isEmbed && target === 'pic.png');

test('a wikilink to a published note survives untouched', () => {
  const { text, count } = neutralizeLinks('see [[Public]] here', pub);
  assert.equal(text, 'see [[Public]] here');
  assert.equal(count, 0);
});

test('a wikilink to an unpublished note is neutralized to plain text (no link, no leak)', () => {
  const { text, count } = neutralizeLinks('see [[Secret]] here', pub);
  assert.equal(text, 'see Secret here');
  assert.equal(count, 1);
  assert.ok(!text.includes('[['));
});

test('an unpublished wikilink with an alias neutralizes to the alias', () => {
  const { text } = neutralizeLinks('see [[Secret|the alias]] here', pub);
  assert.equal(text, 'see the alias here');
});

test('an embed of a published attachment survives', () => {
  const { text, count } = neutralizeLinks('![[pic.png]]', pub);
  assert.equal(text, '![[pic.png]]');
  assert.equal(count, 0);
});

test('a markdown .md link to an unpublished note is neutralized to its label', () => {
  const { text, count } = neutralizeLinks('see [label](Secret.md) here', pub);
  assert.equal(text, 'see label here');
  assert.equal(count, 1);
});
