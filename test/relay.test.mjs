import assert from 'node:assert/strict'; import { test } from 'node:test'; import { spawnSync } from 'node:child_process'; import { readFile } from 'node:fs/promises';
const at = (f) => new URL('../scripts/relay/' + f, import.meta.url);
test('any piece of the show can follow any other, and nobody can see the join', () => {
  const r = spawnSync('python3', [at('check.py').pathname], { encoding: 'utf8' }); if (r.error?.code === 'ENOENT') return; assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /any piece can follow any other/); assert.match(r.stdout, /the key stays out of the log/); assert.match(r.stdout, /it catches up when it falls behind/);
  assert.match(r.stdout, /a damaged piece is retried/);
  assert.match(r.stdout, /every dial counts against the hourly limit/);
});
test('the relay only dials again when it is told it may, never more often than that, and the key is never written down', async () => {
  const src = await readFile(at('relay.py'), 'utf8'); assert.match(src, /os\.environ\.get\("REDIAL"\) or 0\)/); assert.match(src, /if not REDIAL or len\(calls\) >= REDIAL or tries >= len\(WAITS\)/); assert.equal(src.match(/Popen\(/g).length, 1); assert.doesNotMatch(src, /say\([^)]*\bout\b/); assert.doesNotMatch(src, /rtmps?:\/\/[^…'"\s]*[A-Za-z0-9]{8}/);
  const behind = Number(src.match(/BEHIND\s*=\s*(\d+)/)?.[1]); assert.ok(behind > 0 && behind < 200, 'BEHIND must stay well inside the 200-piece server cutoff'); assert.match(src, /def ahead\(/);
});
