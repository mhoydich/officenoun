import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { CAST, KIND, OURS, address, coin, drawn, fromPrices, kind, moved, pack, prices, slots, unpack } from '../public/walk/day.js';
import { LIGHT, hill, W, H } from '../public/walk/paint.js';
import { dayEnd, dayOf } from '../scripts/walk-days.mjs';
const at = (f) => new URL('../public/walk/' + f, import.meta.url), text = (f) => readFile(at(f), 'utf8'), run = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));

test('a day is the kind of day it looks like', () => {
  assert.equal(kind(run(40, (t) => 1 - t)), 'down'); assert.equal(kind(run(40, (t) => t)), 'up'); assert.equal(kind(run(40, (t) => t), true), 'flat');
  assert.equal(kind(run(40, (t) => 1 - Math.abs(t - .5) * 2)), 'peak'); assert.equal(kind(run(40, (t) => Math.abs(t - .5) * 2)), 'valley'); assert.equal(kind(run(40, (t) => (t > .92 ? 1 : .02))), 'late'); assert.equal(kind(run(40, (t) => .5 + .5 * Math.sin(t * 20))), 'bumpy');
  for (const k of Object.values(KIND)) { assert.ok(LIGHT[k.light]); assert.equal(k.say.length, 2); assert.ok(k.say.every((l) => l.length <= 25 && l === l.toLowerCase())); }
});
test('a day folds into a link and comes back the same', () => {
  const d = drawn(run(60, (t) => [t, .7 - .25 * t]), 4), link = pack(d), back = unpack('#' + link); assert.match(link, /^1[0-5]\d[0-9a-z]{41}$/); assert.equal(back.who, 4); assert.equal(back.kind, d.kind); assert.equal(back.light, d.light); assert.equal(back.seed, d.seed);
  back.points.forEach((p, i) => assert.ok(Math.abs(p - d.points[i]) < .04)); for (const bad of ['', '#', '#1', '#<script>', '#9' + link.slice(1), '#' + link + 'x']) assert.equal(unpack(bad), null);
});
test('a finger has to go most of the way across', () => { assert.equal(drawn(run(30, (t) => [t * .3, .5]), 0), null); assert.ok(drawn(run(30, (t) => [.2 + t * .6, .5 + t * .2]), 0)); assert.equal(drawn(run(30, (t) => [t, .5]), 0).kind, 'flat'); });
test('an address, or a link with one in it, and never a name', () => {
  assert.equal(address(OURS), OURS); assert.equal(address('https://pump.fun/coin/' + OURS + '?x=1'), OURS); assert.equal(address('https://dexscreener.com/base/0x1fda96405dd8ee22631abcf4f61282eae802012f'), '0x1fda96405dd8ee22631abcf4f61282eae802012f'); for (const no of ['officenoun', '$OFFICENOUN', '', 'bitcoin please']) assert.equal(address(no), null);
});
const now = 1798300000e3, pool = (id, name, money, base, quote) => ({ id: 'solana_' + id, attributes: { address: id, name, reserve_in_usd: money }, relationships: { base_token: { data: { id: 'solana_' + base } }, quote_token: { data: { id: 'solana_' + quote } } } });
test("a coin's day comes from its deepest pool, priced its own way round", async () => {
  const asked = [], fake = async (u) => { asked.push(u); return u.includes('search') ? { data: [pool('other', 'INTERN / OFFICENOUN', '9e9', 'x', OURS), pool('small', 'OFFICENOUN / SOL', '3', OURS, 's'), pool('deep', 'OFFICENOUN / SOL 1%', '900', OURS, 's')] } : { data: { attributes: { ohlcv_list: [[now / 1000 - 900, 0, 0, 0, 2], [now / 1000 - 80000, 0, 0, 0, 4]] } } }; };
  const d = await coin(OURS, now, fake); assert.match(asked[1], /pools\/deep\/.*token=base/); assert.equal(d.sign, '$OFFICENOUN'); assert.equal(d.change, -.5); assert.equal(d.who, 0); assert.equal(CAST[d.who], 'calculator');
  await assert.rejects(coin(OURS, now, async () => ({ data: [] })), /missing/); await assert.rejects(coin(OURS, now, async () => { throw new Error('busy'); }), /busy/);
  const rude = await coin(OURS, now, async (u) => (u.includes('search') ? { data: [pool('a', 'visit bad.site now / SOL', '1', OURS, 's')] } : { data: { attributes: { ohlcv_list: [[now / 1000 - 9, 0, 0, 0, 1]] } } })); assert.equal(rude.sign, 'this coin'); assert.equal(rude.kind, 'flat');
});
test('a busy price service gets asked again, twice, and a wrong address does not', async () => {
  const waits = [], wait = async (ms) => { waits.push(ms); }; let n = 0; const answers = [() => Promise.reject(new TypeError('x')), async () => ({ ok: false, status: 429 }), async () => ({ ok: true, json: async () => 7 })];
  assert.equal(await prices('u', () => answers[n++](), wait), 7); assert.deepEqual(waits, [2500, 6500]); await assert.rejects(prices('u', async () => ({ ok: false, status: 429 }), wait), /busy/); await assert.rejects(prices('u', async () => ({ ok: false, status: 404 }), wait), /missing/); assert.equal(waits.length, 4);
});
test('when nobody trades it stays where it was', () => { const s = slots([[now / 1000 - 90000, 0, 0, 0, 7], [now / 1000 - 450, 0, 0, 0, 9]], now); assert.equal(s.length, 97); assert.equal(s[0], 7); assert.equal(s[95], 7); assert.equal(s[96], 9); assert.equal(moved(fromPrices(s, {}).change), 'up 29%'); assert.equal(moved(0), 'no change'); });
test('a pacific day ends at pacific midnight, in december and in july', () => { assert.equal(new Date(dayEnd('2026-12-26')).toISOString(), '2026-12-27T08:00:00.000Z'); assert.equal(new Date(dayEnd('2027-07-04')).toISOString(), '2027-07-05T07:00:00.000Z'); assert.equal(dayOf([[1798300000, 0, 0, 0, 1]], '2026-12-26', 1798310000e3).sofar, true); });
test('the hill stays in the picture and the house stays on it', () => { for (const rise of [0, .4, 1]) { const h = hill(run(97, (t) => (t < .5 ? 0 : 1)), rise); for (let x = 0; x <= W; x += 9) { assert.ok(h.at(x) > 500 && h.at(x) < 1260, String(h.at(x))); } assert.ok(h.end + 14 + 146 * 1.34 + 24 < W + 12); } assert.equal(H, 1350); });
test('every day on the page has its line and its picture', async () => { const days = JSON.parse(await text('days.json')); assert.ok(days.length >= 5); for (const d of days) { assert.ok(!d.sofar, 'only finished days'); assert.match(d.day, /^\d{4}-\d\d-\d\d$/); assert.match(d.line, /^[0-9a-z]{40}$/); assert.ok(KIND[d.kind]); await access(at(`days/${d.day}.jpg`)); } });
test('it says whose coin it is, promises nothing, and keeps what you draw', async () => {
  const page = await text('index.html'), js = (await text('walk.js')) + (await text('day.js')); assert.match(page, /some of the trades are ours/); assert.match(page, /doesn't promise anything/); assert.doesNotMatch(page, /\b(buy|moon|profit|invest)/i);
  assert.doesNotMatch(js, /localStorage|sendBeacon|XMLHttpRequest|method:/); assert.deepEqual([...new Set(js.match(/https?:\/\/[^/'"`]+/g))], ['https://api.geckoterminal.com']);
});
