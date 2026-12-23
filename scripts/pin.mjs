// Pins a plugin of .claude-plugin/marketplace.json to a release tag and lands the pin on main (TCK-3).
// Usage: node scripts/pin.mjs <plugin> <ref>
// Talks to GitHub through `gh api` (REST only, which cloud sessions allow) and touches no local file,
// so the state of the checkout does not matter. Built-in modules only. A failure prints one line to stderr and exits 1.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const REPO = 'repos/tinkerbench-studio/marketplace';
const FILE = '.claude-plugin/marketplace.json';
const CHECK = 'test'; // the job of .github/workflows/ci.yml
const REF = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

export class Refusal extends Error {}

const version = (ref) => REF.exec(ref)?.slice(1).map(Number);

function compare(a, b) {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
  return 0;
}

// The entry's current pin, or a Refusal.
export function currentPin(text, plugin) {
  const entry = JSON.parse(text).plugins?.find((p) => p.name === plugin);
  const ref = entry?.source?.ref;
  if (typeof ref !== 'string') throw new Refusal(`${plugin} is not a marketplace entry whose source has a ref`);
  return ref;
}

// Returns the new file text, or null when ref is already the pin. Changes only that entry's ref.
export function pin(text, plugin, ref) {
  const wanted = version(ref);
  if (!wanted) throw new Refusal(`${ref} is not a release tag of the form v<major>.<minor>.<patch>`);
  const old = currentPin(text, plugin);
  const have = version(old);
  if (!have) throw new Refusal(`the pin ${old} of ${plugin} is not a full release tag, so ${ref} cannot be compared`);
  const order = compare(wanted, have);
  if (order === 0) return null;
  if (order < 0) throw new Refusal(`${ref} is lower than the current pin ${old} of ${plugin}`);
  const start = text.indexOf(`"name": ${JSON.stringify(plugin)}`);
  const at = text.indexOf(`"ref": ${JSON.stringify(old)}`, start);
  const next = text.indexOf('"name":', start + 1);
  if (start < 0 || at < 0 || (next >= 0 && at > next)) throw new Refusal(`cannot find the ref of ${plugin} in the file`);
  const from = at + '"ref": '.length;
  return text.slice(0, from) + JSON.stringify(ref) + text.slice(from + JSON.stringify(old).length);
}

export function gh(method, path, body) {
  const args = ['api', '-X', method, path, ...(body ? ['--input', '-'] : [])];
  try {
    const out = execFileSync('gh', args, {
      input: body ? JSON.stringify(body) : '',
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    return out.trim() ? JSON.parse(out) : null;
  } catch (e) {
    const reason = String(e.stderr || e.message).trim().replace(/\s+/g, ' ');
    throw new Refusal(`${method} ${path} failed: ${reason}`);
  }
}

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

async function waitForCheck(api, sha, { wait, tries }) {
  for (let i = 0; i < tries; i++) {
    const { check_runs: runs } = api('GET', `${REPO}/commits/${sha}/check-runs?check_name=${CHECK}`);
    if (runs.length && runs.every((r) => r.status === 'completed')) {
      const failed = runs.find((r) => r.conclusion !== 'success');
      if (failed) throw new Refusal(`the ${CHECK} check ended as ${failed.conclusion}`);
      return;
    }
    await wait(10_000);
  }
  throw new Refusal(`the ${CHECK} check did not finish in time`);
}

// Pins plugin to ref on main and returns a line saying what happened.
export async function land(plugin, ref, { api = gh, wait = sleep, tries = 60 } = {}) {
  const read = (at) => Buffer.from(api('GET', `${REPO}/contents/${FILE}?ref=${at}`).content, 'base64').toString('utf8');
  const main = api('GET', `${REPO}/git/ref/heads/main`).object.sha;
  const file = api('GET', `${REPO}/contents/${FILE}?ref=${main}`);
  const next = pin(Buffer.from(file.content, 'base64').toString('utf8'), plugin, ref);
  if (next === null) return `${plugin} is already pinned to ${ref}; no pull request opened.`;

  const title = `Pin ${plugin} to ${ref}`;
  const branch = `pin/${plugin}-${ref}`;
  api('POST', `${REPO}/git/refs`, { ref: `refs/heads/${branch}`, sha: main });
  const { commit } = api('PUT', `${REPO}/contents/${FILE}`, {
    branch,
    message: title,
    content: Buffer.from(next).toString('base64'),
    sha: file.sha,
  });
  const pr = api('POST', `${REPO}/pulls`, { title, head: branch, base: 'main', body: `Pins ${plugin} to ${ref}, opened by scripts/pin.mjs.` });

  try {
    await waitForCheck(api, commit.sha, { wait, tries });
    api('PUT', `${REPO}/pulls/${pr.number}/merge`, { merge_method: 'squash', sha: commit.sha });
  } catch (e) {
    if (!(e instanceof Refusal)) throw e;
    api('POST', `${REPO}/issues/${pr.number}/comments`, { body: `The pin was not merged: ${e.message}` });
    throw new Refusal(`${pr.html_url} was not merged: ${e.message}`);
  }

  if (currentPin(read('main'), plugin) !== ref) throw new Refusal(`${pr.html_url} merged, but ${ref} is not the pin of ${plugin} on main`);
  let left = '';
  try {
    api('DELETE', `${REPO}/git/refs/heads/${branch}`);
  } catch (e) {
    if (!(e instanceof Refusal)) throw e;
    left = ` The branch ${branch} could not be deleted.`;
  }
  return `${plugin} is pinned to ${ref} (${pr.html_url}).${left}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [plugin, ref, ...rest] = process.argv.slice(2);
  try {
    if (!plugin || !ref || rest.length) throw new Refusal('usage: node scripts/pin.mjs <plugin> <ref>');
    console.log(await land(plugin, ref));
  } catch (e) {
    if (!(e instanceof Refusal)) throw e;
    console.error(e.message);
    process.exit(1);
  }
}
