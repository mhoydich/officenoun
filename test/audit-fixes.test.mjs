import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL(`../public/${p}`, import.meta.url), 'utf8');
test('all five arcade games start from the keyboard and never run time backwards', () => {
  for (const g of ['stamp-rush', 'desk-bells', 'drum-line', 'stamp-merge', 'passport-dash']) {
    const s = read(`${g}/index.html`);
    assert.match(s, /<canvas id="game" role="img" tabindex="0"/, g);
    assert.match(s, /state!=="title"\|\|e\.repeat/, g);
    assert.match(s, /OfficeArcade\.loop\(\(\)=>running,tick,draw\)/, g);
  }
});
test('the walls keep the take-down key in memory, and give up waiting after a while', () => {
  for (const p of ['pets/desk.js', 'commercials/desk.js']) { const s = read(p); assert.match(s, /Array\.isArray\(v\)/, p); assert.match(s, /if \(held\) return held/, p); assert.match(s, /AbortSignal\.timeout\(20000\)/, p); }
});
