import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const at = (path) => new URL(`../${path}`, import.meta.url);
const read = (path) => readFileSync(at(path), 'utf8');
const SKILL = '.claude/skills/one-home-for-a-fact/SKILL.md';
const REGISTER = '.claude/skills/one-home-for-a-fact/kept-copies.md';

test('the settings add ways-of-working at a release tag and enable it', () => {
  const settings = JSON.parse(read('.claude/settings.json'));
  const { ref, ...source } = settings.extraKnownMarketplaces['tinkerbench-ways-of-working'].source;
  assert.deepEqual(source, { source: 'github', repo: 'tinkerbench-studio/ways-of-working' });
  assert.match(ref, /^v\d+\.\d+\.\d+$/);
  assert.equal(settings.enabledPlugins['ways-of-working@tinkerbench-ways-of-working'], true);
});

test('CLAUDE.md points to the homes and the pin, and states no release', () => {
  const rules = read('CLAUDE.md');
  assert.ok(rules.includes(SKILL));
  assert.match(rules, /A shared skill is changed in that repository, not here/);
  assert.match(rules, /is the `ref` of the `tinkerbench-ways-of-working` marketplace in `\.claude\/settings\.json`/);
  assert.doesNotMatch(rules, /\d+\.\d+/);
});

test('the overlay names the shared skill, the homes and the register', () => {
  const skill = read(SKILL);
  assert.match(skill, /`ways-of-working:one-home-for-a-fact`\. Follow that skill first/);
  assert.match(skill, /\| The plugin list[^|]*\| `plugins` in `\.claude-plugin\/marketplace\.json` \|/);
  assert.match(skill, /\| A plugin's own name, version and description \| The plugin's own manifest\./);
  assert.match(skill, /No test holds a copy of any of these facts/);
  assert.ok(skill.includes(REGISTER));
});

test('every file and folder CLAUDE.md, the overlay and the register name exists', () => {
  // A name in backticks is a path when it has a slash (not a skill or plugin reference) or a file extension.
  const named = ['CLAUDE.md', SKILL, REGISTER].flatMap((file) =>
    [...read(file).matchAll(/`([^`\s<>:@]+)`/g)].map((m) => m[1]).filter((p) => /\/|\.(md|json|yml|mjs)$/.test(p)),
  );
  assert.ok(named.length > 5);
  // `SKILL.md beside this file` in the register is the overlay's own name.
  for (const path of named) assert.ok(existsSync(at(path)) || existsSync(at(`.claude/skills/one-home-for-a-fact/${path}`)), path);
});
