import {assertSourceRoute} from './generated-routes.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, statSync} from 'node:fs';
import {staff, manners, classify, next, timeOfDay, shiftFor, coin} from '../public/hello/logic.mjs';
const root = new URL('../public/', import.meta.url), here = new URL('hello/', root);
const html = readFileSync(new URL('index.html', here), 'utf8'), app = readFileSync(new URL('app.mjs', here), 'utf8');
const ring = (start, length = 90) => ({start, end: start + length});
const all = [...staff.day, ...staff.night];
test('two shifts of 14, every line its own, one picture each', () => {
  assert.equal(staff.day.length, 14); assert.equal(staff.night.length, 14);
  assert.equal(new Set(all.map(p => p.line)).size, 28); assert.equal(new Set(all.map(p => p.who)).size, 28);
  for (const s of ['day', 'night']) { const png = readFileSync(new URL(s + '.png', here)); assert.equal(png.readUInt32BE(16), 14 * 32); assert.equal(png.readUInt32BE(20), 32); }
});
test('everybody sends you somewhere that exists', () => {
  for (const p of all) assertSourceRoute(p.href);
});
test('everybody gets a turn before anybody comes twice', () => {
  let bag = [], last = null; const seen = [];
  for (let i = 0; i < 14; i++) { const g = next('night', bag, last); bag = g.bag; last = g.person.i; seen.push(last); }
  assert.equal(new Set(seen).size, 14);
  assert.notEqual(next('night', [], last, () => .999).person.i, last);
});
test('the clock and the shift agree', () => {
  assert.deepEqual([0, 5, 6, 9, 10, 16, 17, 18, 19, 23].map(timeOfDay), ['night', 'night', 'morning', 'morning', 'afternoon', 'afternoon', 'evening', 'evening', 'night', 'night']);
  assert.deepEqual([5, 6, 16, 17].map(shiftFor), ['night', 'day', 'day', 'night']);
});
test('the bell knows a polite double, a steady three and a long lean', () => {
  assert.equal(classify([ring(0)]), 'single'); assert.equal(classify([ring(0), ring(300)]), 'double');
  assert.equal(classify([ring(0), ring(300), ring(600)]), 'rhythm'); assert.equal(classify([ring(0, 1500)]), 'hold');
  assert.equal(classify([ring(0), ring(300), ring(900)]), 'single'); assert.equal(Object.keys(manners).length, 3);
});
test('the coin is said plainly, and the page stays light', () => {
  assert.equal(coin, '8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu'); assert.ok(html.includes(coin));
  assert.match(html, /we hold some, it promises nothing/);
  assert.doesNotMatch(html + app + all.map(p => p.line).join(), /\bbuy\b|https?:\/\/(?!officenoun\.xyz|www\.w3)/);
  const total = ['index.html', 'app.mjs', 'logic.mjs', 'day.png', 'night.png'].reduce((n, f) => n + statSync(new URL(f, here)).size, 0);
  assert.ok(total < 60000, String(total));
});
