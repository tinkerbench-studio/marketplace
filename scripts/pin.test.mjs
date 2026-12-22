import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const script = new URL('./pin.mjs', import.meta.url).pathname;
// The tests start from the real file's shape with fixed refs, so a pin that lands on main does not change what they assert.
const original = readFileSync(new URL('../.claude-plugin/marketplace.json', import.meta.url), 'utf8')
  .replace(/("repo": "tinkerbench-studio\/tick-it-claude-mod", "ref": ")[^"]+"/, '$1v0.50.45"')
  .replace(/("path": "plugin", "ref": ")[^"]+"/, '$1v0.8.1"');
assert.ok(original.includes('"ref": "v0.50.45"') && original.includes('"ref": "v0.8.1"'), 'the fixture could not set the refs');

function run(plugin, ref, mode = 'plan') {
  const file = join(mkdtempSync(join(tmpdir(), 'pin-')), 'marketplace.json');
  writeFileSync(file, original);
  const r = spawnSync(process.execPath, [script, mode], {
    env: { PATH: process.env.PATH, PLUGIN: plugin, REF: ref, MARKETPLACE_FILE: file },
    encoding: 'utf8',
  });
  return { ...r, after: readFileSync(file, 'utf8') };
}

function refuses(plugin, ref, reason) {
  const r = run(plugin, ref);
  assert.equal(r.status, 1);
  assert.equal(r.stderr.trim().split('\n').length, 1);
  assert.match(r.stderr, reason);
  assert.equal(r.after, original);
}

test('a plugin that is not an entry is refused', () => refuses('nope', 'v1.0.0', /not a marketplace entry/));
test('an entry whose source has no ref is refused', () => refuses('vibesec', 'v1.0.0', /not a marketplace entry/));
test('a prerelease is refused', () => refuses('tick-it', 'v0.50.46-pre.2', /not a release tag/));
test('a ref without the v is refused', () => refuses('tick-it', '0.50.46', /not a release tag/));
test('a lower ref is refused', () => refuses('tick-it', 'v0.50.44', /lower than the current pin v0.50.45/));
test('a lower major with higher parts is refused', () => refuses('drawing-board', 'v0.7.9', /lower than/));

test('the same ref is a success that says already pinned and writes nothing', () => {
  const r = run('tick-it', 'v0.50.45');
  assert.equal(r.status, 0);
  assert.equal(r.stdout.trim(), 'already-pinned');
  assert.equal(r.after, original);
});

test('a higher ref changes that entry\'s ref and nothing else in the file', () => {
  const r = run('tick-it', 'v0.50.46');
  assert.equal(r.status, 0);
  assert.equal(r.stdout.trim(), 'changed');
  assert.equal(r.after, original.replace('"ref": "v0.50.45"', '"ref": "v0.50.46"'));
});

test('a git-subdir entry is edited in place, and 0.10 is higher than 0.8', () => {
  const r = run('drawing-board', 'v0.10.0');
  assert.equal(r.status, 0);
  assert.equal(r.after, original.replace('"ref": "v0.8.1"', '"ref": "v0.10.0"'));
});

test('verify succeeds only when the file holds the ref', () => {
  assert.equal(run('tick-it', 'v0.50.45', 'verify').status, 0);
  const r = run('tick-it', 'v0.50.46', 'verify');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /not the pin of tick-it on main/);
});

const workflow = (name) => readFileSync(new URL(`../.github/workflows/${name}`, import.meta.url), 'utf8');

// A run on the pin pull request would be held for approval and end as a failure with no jobs (TCK-10).
test('the pin commit tells GitHub to start no run on its pull request', () => {
  const commits = workflow('pin.yml').match(/^\s*git commit .*$/gm);
  assert.deepEqual(commits.map((l) => l.trim()), ['git commit -am "Pin $PLUGIN to $REF" -m "[skip ci]"']);
});

test('pin.yml runs every check of ci.yml before it opens the pull request', () => {
  const [before, after] = workflow('pin.yml').split('- name: Open the pull request');
  assert.ok(after, 'pin.yml has no step that opens the pull request');
  for (const check of ['node --test scripts/*.test.mjs', 'claude plugin validate .']) {
    assert.ok(workflow('ci.yml').includes(check), `ci.yml no longer runs ${check}`);
    assert.ok(before.includes(check), `pin.yml does not run ${check}`);
  }
});
