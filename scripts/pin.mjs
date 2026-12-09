// Pins a plugin of .claude-plugin/marketplace.json to a release tag (TCK-3).
// Inputs come from the environment only: PLUGIN, REF, and optionally MARKETPLACE_FILE.
// Modes: `plan` (edit the file, print "changed" or "already-pinned"), `verify` (the file holds REF).
// Built-in modules only. A refusal prints one line to stderr and exits 1, writing nothing.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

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

function main(env, mode) {
  const { PLUGIN: plugin, REF: ref, MARKETPLACE_FILE: file = '.claude-plugin/marketplace.json' } = env;
  if (!plugin || !ref) throw new Refusal('PLUGIN and REF must be set in the environment');
  const text = readFileSync(file, 'utf8');
  if (mode === 'verify') {
    if (currentPin(text, plugin) !== ref) throw new Refusal(`${ref} is not the pin of ${plugin} on main`);
    return `${plugin} is pinned to ${ref}`;
  }
  const next = pin(text, plugin, ref);
  if (next === null) return 'already-pinned';
  writeFileSync(file, next);
  return 'changed';
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    console.log(main(process.env, process.argv[2] ?? 'plan'));
  } catch (e) {
    if (!(e instanceof Refusal)) throw e;
    console.error(e.message);
    process.exit(1);
  }
}
