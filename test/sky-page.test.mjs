import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, existsSync } from 'node:fs';

const R = (f) => readFileSync(new URL(`../public/sky/${f}`, import.meta.url), 'utf8'), html = R('index.html'), js = R('sky.js');

test('the sky says the same things in five languages', () => {
  const W = new Function(`return ${js.slice(js.indexOf('const W = ') + 10, js.indexOf('};', js.indexOf('ja: {')) + 1)}`)();
  assert.deepEqual(Object.keys(W), ['en', 'es', 'pt', 'zh', 'ja']);
  const keys = Object.keys(W.en);
  for (const [l, w] of Object.entries(W)) {
    assert.deepEqual(Object.keys(w), keys, l);
    assert.equal(w.why.length, 7, l);
    assert.equal(w.h1.length, 2, l);
    for (const k of keys) { const v = typeof w[k] === 'function' ? w[k]('x', 'y') : String(w[k]); assert.ok(v && !v.includes('undefined'), `${l} ${k}`); }
  }
  for (const m of html.matchAll(/data-t="(\w+)"/g)) assert.ok(keys.includes(m[1]), m[1]);
  assert.match(W.en.count(1), /1 of them has/);
});

test('every id the page looks for is there, and it only ever reads', () => {
  for (const m of js.matchAll(/\$\("([\w-]+)"\)/g)) assert.ok(html.includes(`id="${m[1]}"`), m[1]);
  assert.ok(!/method:\s*"POST"|localStorage|sessionStorage|document\.cookie|innerHTML/.test(js));
  assert.deepEqual([...new Set([...js.matchAll(/https:\/\/[\w.]+/g)].map((m) => m[0]))], ['https://pointcast.xyz']);
  assert.ok(existsSync(new URL('../public/sky/card.jpg', import.meta.url)));
});

test('no coin anywhere in the sky', () => {
  for (const s of [html, js]) assert.ok(!/officenoun\b(?!\.xyz)(?=.*\$)|\$[A-Z]{4,}|8eR2JE|solana|tezos|token|coin/i.test(s.replace(/@officenoun/g, '')));
});
