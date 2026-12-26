import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, statSync, existsSync} from 'node:fs';
import {answers, specials, classify, chooseAnswer, timeOfDay, coin} from '../public/hello/logic.mjs';
import '../public/office-traits.js';
import '../public/office-noun.js';
const html = readFileSync(new URL('../public/hello/index.html', import.meta.url), 'utf8');
const root = new URL('../public/', import.meta.url);
const ring = (start, duration = 90) => ({start, end:start + duration});
test('hello has 29 distinct whole generated Nouns, covering all ten heads', () => {
  const all = [...answers, ...Object.values(specials)];
  assert.equal(all.length, 29);
  assert.equal(new Set(all.map(a => a.day)).size, 29);
  assert.equal(new Set(all.map(a => a.day % 10)).size, 10);
  const rendered = all.map(a => {assert.ok(a.day > 10); const n = OfficeNoun.forDay(a.day); assert.ok(n.parts.body && n.parts.head && n.parts.glasses); return OfficeNoun.svg(n);});
  assert.equal(new Set(rendered).size, 29);
});
test('every answer and every static link resolves to a repo page', () => {
  const links = [...answers, ...Object.values(specials)].map(a => a.href);
  links.push(...[...html.matchAll(/href="([^"]+)"/g)].map(m => m[1]));
  for (const href of links) {
    if (href === 'https://x.com/officenoun') continue;
    if (href === '/desk/') {
      // This existing route is emitted by the site's build, not kept in public.
      assert.match(readFileSync(new URL('../scripts/build.mjs', import.meta.url), 'utf8'), /renderDeskPage/);
      assert.match(readFileSync(new URL('../scripts/desk-pages.mjs', import.meta.url), 'utf8'), /export function renderDeskPage/);
      assert.ok(existsSync(new URL('../src/desk.template.html', import.meta.url)));
      continue;
    }
    if (href === '/') { assert.ok(existsSync(new URL('../src/index.template.html', import.meta.url))); continue; }
    const target = href.startsWith('/') ? new URL(href.slice(1) + (href.endsWith('/') ? 'index.html' : ''), root) : new URL(href, new URL('hello/', root));
    assert.ok(statSync(target).isFile(), href);
  }
});
test('local clock changes at all four boundaries', () => {
  assert.deepEqual([0,5,6,10,11,16,17,19,20,23].map(timeOfDay), ['night','night','morning','morning','afternoon','afternoon','evening','evening','night','night']);
});
test('ring grammar handles single, double, hold, steady rhythm and secret pattern', () => {
  assert.equal(classify([]), 'single');
  assert.equal(classify([ring(0)]), 'single');
  assert.equal(classify([ring(0),ring(300)]), 'double');
  assert.equal(classify([ring(0),ring(150)]), 'single');
  assert.equal(classify([ring(0),ring(700)]), 'single');
  assert.equal(classify([ring(0,1400)]), 'hold');
  assert.equal(classify([ring(0,1399)]), 'single');
  assert.equal(classify([ring(0),ring(300),ring(600)]), 'rhythm');
  assert.equal(classify([ring(0),ring(300),ring(600,700)]), 'pattern');
  assert.equal(classify([ring(0),ring(300),ring(600,1500)]), 'hold');
  assert.equal(classify([ring(0),ring(300),ring(900)]), 'single');
});
test('selection covers the bag, avoids repeated heads and has a rare visitor', () => {
  let remaining = [], previous = null;
  const seen = new Set();
  for (let i = 0; i < 24; i++) {
    const result = chooseAnswer('single', remaining, previous, () => .5);
    assert.notEqual(result.answer.day % 10, previous === null ? -1 : previous % 10);
    seen.add(result.answer.day); remaining = result.remaining; previous = result.answer.day;
  }
  assert.equal(seen.size, 24);
  assert.equal(chooseAnswer('single', [], null, () => 0).answer.day, 39);
  assert.notEqual(chooseAnswer('single', [], 39, () => 0).answer.day, 39);
  for (const kind of ['double','hold','rhythm','pattern']) {
    assert.equal(chooseAnswer(kind, [], null, () => .5).answer, specials[kind]);
    assert.notEqual(chooseAnswer(kind, [], specials[kind].day, () => .5).answer.day, specials[kind].day);
  }
  assert.equal(chooseAnswer('single', [11], 21, () => .5).answer.day, 11);
  assert.notEqual(chooseAnswer('single', [11], 11, () => .5).answer.day, 11);
});
test('first view including fonts and renderer is under 150 KB, with no remote assets', () => {
  const files = ['hello/index.html','hello/hello.css','hello/app.mjs','hello/logic.mjs','office-traits.js','office-noun.js','lights/jost-latin-500-normal.woff2','lights/jost-latin-700-normal.woff2'];
  const bytes = files.reduce((n, file) => n + statSync(new URL(file, root)).size, 0);
  assert.ok(bytes < 150000, `${bytes} bytes`);
  for (const file of files.filter(f => /\.(mjs|css|html)$/.test(f))) {
    const text = readFileSync(new URL(file,root),'utf8');
    assert.doesNotMatch(text, /innerHTML|localStorage|sessionStorage|fetch\(|https?:\/\/(?!x.com\/officenoun|officenoun.xyz\/hello\/(?:card.jpg)?")/);
  }
});
test('coin copy is exact and isolated after main', () => {
  assert.match(html, /<\/main>\s*<footer class="coin">/);
  const strip = html.split('<footer class="coin">')[1].split('</p>')[0].replace(/<[^>]*>/g, '');
  assert.equal(strip, `our coin on solana: ${coin}. we made it, we hold some, it promises nothing.`);
  assert.ok(!html.split('</main>')[0].includes(coin));
});
test('answer bags finish for varied selection orders without repeating a resident', () => {
  for (const fraction of [.026,.1,.3,.7,.9,.999]) {
    let remaining = [], previous = null;
    const seen = new Set();
    for (let i = 0; i < 24; i++) {
      const result = chooseAnswer('single', remaining, previous, () => fraction);
      assert.notEqual(result.answer.day, previous);
      seen.add(result.answer.day);
      remaining = result.remaining; previous = result.answer.day;
    }
    assert.equal(seen.size,24);
    assert.equal(remaining.length,0);
    assert.notEqual(chooseAnswer('single',remaining,previous,()=>fraction).answer.day,previous);
  }
});
