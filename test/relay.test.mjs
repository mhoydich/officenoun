import assert from 'node:assert/strict'; import { test } from 'node:test'; import { spawnSync } from 'node:child_process'; import { readFile } from 'node:fs/promises';
const at = (f) => new URL('../scripts/relay/' + f, import.meta.url);
test('any piece of the show can follow any other, and nobody can see the join', () => {
  const r = spawnSync('python3', [at('check.py').pathname], { encoding: 'utf8' }); if (r.error?.code === 'ENOENT') return; assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /any piece can follow any other/);
});
test('the relay never dials twice, and the key is never written down', async () => {
  const src = await readFile(at('relay.py'), 'utf8'); assert.equal(src.match(/Popen\(/g).length, 1); assert.doesNotMatch(src, /say\([^)]*\bout\b/); assert.doesNotMatch(src, /rtmps?:\/\/[^…'"\s]*[A-Za-z0-9]{8}/);
});
