import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('the mod and drawing-board may run automations here', () => {
  assert.deepEqual(JSON.parse(read('.tick-it/config.json')).automations.accepts, [
    'tinkerbench-studio/tick-it-claude-mod',
    'tinkerbench-studio/drawing-board',
  ]);
});

test('"How a pin lands" says a drawing-board release makes a pin ticket', () => {
  const section = read('README.md').split('## How a pin lands')[1].split('\n## ')[0].replace(/\s+/g, ' ');
  assert.match(section, /A release of drawing-board \(`tinkerbench-studio\/drawing-board`\) makes a Ready ticket here/);
});
