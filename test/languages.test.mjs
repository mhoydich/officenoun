import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { floorPage, homePage } from '../scripts/languages.mjs';
const read = (p) => JSON.parse(readFileSync(new URL('../' + p, import.meta.url), 'utf8')), text = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const en = read('data/words/en.json'), all = read('data/languages.json').languages, there = all.filter((l) => existsSync(new URL(`../data/words/${l.code}.json`, import.meta.url)));
const slots = (s) => (s.match(/\{\w+\}/g) || []).sort().join(' ');

test('every language has every word, with the same slots in it', () => {
  assert.ok(there.length >= 2);
  for (const l of there) { const w = read(`data/words/${l.code}.json`);
    for (const part of Object.keys(en)) { assert.deepEqual(Object.keys(w[part]), Object.keys(en[part]), l.code + ' ' + part);
      for (const [k, v] of Object.entries(en[part])) { assert.ok(w[part][k].trim(), `${l.code} ${part}.${k} is empty`); assert.equal(slots(w[part][k]), slots(v), `${l.code} ${part}.${k}`); assert.doesNotMatch(w[part][k], /[!！]/, `${l.code} ${part}.${k}`); } } }
});
test('the pages in public/ are the ones the words make', () => {
  assert.equal(text('public/market/floor/index.html'), floorPage({ code: 'en', name: 'English', lang: 'en' }, en, there), 'run node scripts/languages.mjs');
  for (const l of there) { const w = read(`data/words/${l.code}.json`); assert.equal(text(`public/${l.code}/index.html`), homePage(l, w, there), 'run node scripts/languages.mjs'); assert.equal(text(`public/${l.code}/floor/index.html`), floorPage(l, w, there), 'run node scripts/languages.mjs'); }
});
test('every language has its pictures, a clock that works and a page the others can find', () => {
  for (const l of there) {
    for (const f of [`${l.picture.file}.jpg`, `${l.code}.noun.png`, `${l.code}.card.jpg`]) assert.ok(existsSync(new URL('../public/languages/' + f, import.meta.url)), f);
    assert.doesNotThrow(() => new Intl.DateTimeFormat(l.lang, { timeZone: l.zone }).format(new Date()), l.code);
    const page = text(`public/${l.code}/index.html`); for (const o of there) assert.ok(page.includes(`hreflang="${o.lang}" href="https://officenoun.xyz/${o.code}/"`), l.code + ' to ' + o.code);
  }
});
test('the chinese pages leave the coin out in mainland china', () => {
  for (const code of ['zh', 'zh-hant']) for (const p of ['', 'floor/']) { const page = text(`public/${code}/${p}index.html`); assert.match(page, /"Asia\/Shanghai"/); assert.match(page, /class="awaynote"|class="lead awaynote"/); }
  assert.match(text('public/languages/home.css'), /\.away \.coinish\{display:none\}/); assert.match(text('public/market/floor/floor.css'), /\.away \.coinish\{display:none!important\}/);
});
