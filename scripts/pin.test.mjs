import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { land, pin, Refusal } from './pin.mjs';

const script = new URL('./pin.mjs', import.meta.url).pathname;
// The tests start from the real file's shape with fixed refs, so a pin that lands on main does not change what they assert.
const original = readFileSync(new URL('../.claude-plugin/marketplace.json', import.meta.url), 'utf8')
  .replace(/("repo": "tinkerbench-studio\/tick-it-claude-mod", "ref": ")[^"]+"/, '$1v0.50.45"')
  .replace(/("path": "plugin", "ref": ")[^"]+"/, '$1v0.8.1"');
assert.ok(original.includes('"ref": "v0.50.45"') && original.includes('"ref": "v0.8.1"'), 'the fixture could not set the refs');
const pinned = original.replace('"ref": "v0.50.45"', '"ref": "v0.50.46"');

const refuses = (plugin, ref, reason) => assert.throws(() => pin(original, plugin, ref), (e) => e instanceof Refusal && reason.test(e.message));

test('a plugin that is not an entry is refused', () => refuses('nope', 'v1.0.0', /not a marketplace entry/));
test('an entry whose source has no ref is refused', () => refuses('vibesec', 'v1.0.0', /not a marketplace entry/));
test('a prerelease is refused', () => refuses('tick-it', 'v0.50.46-pre.2', /not a release tag/));
test('a ref without the v is refused', () => refuses('tick-it', '0.50.46', /not a release tag/));
test('a lower ref is refused', () => refuses('tick-it', 'v0.50.44', /lower than the current pin v0.50.45/));
test('a lower major with higher parts is refused', () => refuses('drawing-board', 'v0.7.9', /lower than/));
test('the same ref changes nothing', () => assert.equal(pin(original, 'tick-it', 'v0.50.45'), null));
test("a higher ref changes that entry's ref and nothing else in the file", () => assert.equal(pin(original, 'tick-it', 'v0.50.46'), pinned));
test('a git-subdir entry is edited in place, and 0.10 is higher than 0.8', () =>
  assert.equal(pin(original, 'drawing-board', 'v0.10.0'), original.replace('"ref": "v0.8.1"', '"ref": "v0.10.0"')));

test('a missing argument is refused with one line', () => {
  const r = spawnSync(process.execPath, [script, 'tick-it'], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^usage: .*\n$/);
});

// A stand-in for GitHub: records the writes, and lets a test choose the check's result or refuse a call.
function github({ conclusion = 'success', refuse, onMain = pinned } = {}) {
  const writes = [];
  let merged = false;
  const content = (text) => ({ content: Buffer.from(text).toString('base64'), sha: 'blob' });
  const api = (method, path, body) => {
    const call = `${method} ${path.replace('repos/tinkerbench-studio/marketplace/', '')}`;
    if (method !== 'GET') writes.push({ call, body });
    if (refuse && call.startsWith(refuse)) throw new Refusal('refused by the test');
    if (call === 'GET git/ref/heads/main') return { object: { sha: 'base' } };
    if (call.startsWith('GET contents/')) return content(merged ? onMain : original);
    if (call.startsWith('GET commits/head/check-runs')) return { check_runs: conclusion ? [{ status: 'completed', conclusion }] : [] };
    if (call.startsWith('PUT contents/')) return { commit: { sha: 'head' } };
    if (call === 'POST pulls') return { number: 7, html_url: 'https://example.test/pull/7' };
    if (call === 'PUT pulls/7/merge') merged = true;
    return null;
  };
  return { writes, calls: () => writes.map((w) => w.call), options: { api, wait: async () => {}, tries: 3 } };
}

const unmerged = async (hub, reason) => {
  await assert.rejects(land('tick-it', 'v0.50.46', hub.options), reason);
  assert.equal(hub.calls().at(-1), 'POST issues/7/comments');
};

test('a pin is committed on a branch, merged once its check passes, and the branch deleted', async () => {
  const hub = github();
  assert.match(await land('tick-it', 'v0.50.46', hub.options), /^tick-it is pinned to v0\.50\.46/);
  assert.deepEqual(hub.calls(), [
    'POST git/refs',
    'PUT contents/.claude-plugin/marketplace.json',
    'POST pulls',
    'PUT pulls/7/merge',
    'DELETE git/refs/heads/pin/tick-it-v0.50.46',
  ]);
  assert.equal(Buffer.from(hub.writes[1].body.content, 'base64').toString(), pinned);
  assert.deepEqual(hub.writes[3].body, { merge_method: 'squash', sha: 'head' });
});

test('an already pinned ref writes nothing', async () => {
  const hub = github();
  assert.match(await land('tick-it', 'v0.50.45', hub.options), /already pinned/);
  assert.deepEqual(hub.writes, []);
});

test('a refused ref writes nothing', async () => {
  const hub = github();
  await assert.rejects(land('tick-it', 'v0.50.44', hub.options), /lower than/);
  assert.deepEqual(hub.writes, []);
});

test('a failed check is not merged', () => unmerged(github({ conclusion: 'failure' }), /ended as failure/));
test('a check that never finishes is not merged', () => unmerged(github({ conclusion: null }), /did not finish/));
test('a refused merge says why on the pull request', () => unmerged(github({ refuse: 'PUT pulls/7/merge' }), /refused by the test/));

test('it fails when main does not hold the ref after the merge', () =>
  assert.rejects(land('tick-it', 'v0.50.46', github({ onMain: original }).options), /is not the pin of tick-it on main/));

test('a branch that cannot be deleted does not fail a landed pin', async () => {
  const out = await land('tick-it', 'v0.50.46', github({ refuse: 'DELETE' }).options);
  assert.match(out, /is pinned.*could not be deleted/);
});

test('the check the script waits for is a job of ci.yml', () => {
  assert.match(readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8'), /^jobs:\n {2}test:\n/m);
});
