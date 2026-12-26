import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { seconds, size, MIDNIGHT, options, addressOptions, clamp, ease, time, state, guests, guestState, events, active, pulse } from '../public/scenes/midnight/timeline.js';
import { sample, renderAudio, sound } from '../public/scenes/midnight/audio.js';

test('midnight: thirteen minutes, clamped once, never loops', () => {
  assert.equal(seconds, 780); assert.deepEqual(size, { w: 1280, h: 720 }); assert.equal(MIDNIGHT, 600);
  for (const t of [-10, NaN, Infinity, -Infinity]) assert.equal(time(t), 0);
  assert.equal(time(900), 780); assert.equal(time(600.125), 600.125);
  assert.equal(clamp(-1), 0); assert.equal(clamp(2), 1); assert.equal(clamp(7, 4, 6), 6);
  assert.equal(ease(-1), 0); assert.equal(ease(.5), .5); assert.equal(ease(2), 1);
  assert.deepEqual(state(780), state(800)); assert.notDeepEqual(state(0), state(780));
});
test('midnight: clock is exact on every second and on both sides of midnight at broadcast frame rates', () => {
  for (let second = 0; second < 600; second++) {
    const remaining = 600 - second;
    const digits = String(Math.floor(remaining / 60)).padStart(2, '0') + String(remaining % 60).padStart(2, '0');
    assert.equal(state(second).digits, digits);
    assert.equal(state(second + .999999).digits, digits);
  }
  for (const fps of [24, 25, 30, 50, 60, 120]) {
    assert.equal(state((600 * fps - 1) / fps).digits, '0001');
    assert.equal(state(600 * fps / fps).digits, '2027');
    assert.equal(state((600 * fps + 1) / fps).digits, '2027');
  }
  assert.equal(state(599.999999999).midnight, false);
  assert.equal(state(600).midnight, true); assert.equal(state(600).remaining, 0);
  for (let t = 590; t < 600; t++) assert.equal(state(t).remaining, 600 - t);
});
test('midnight: options are bounded, literal text, with identical URL semantics', () => {
  assert.deepEqual(options(), { city: '', year: 2027, hello: 'happy new year.' });
  assert.deepEqual(options(null), options());
  const custom = { city: '  Somewhere\n  Else ', year: '2031', hello: 'hello, everybody.' };
  assert.deepEqual(addressOptions('?' + new URLSearchParams(custom)), options(custom));
  assert.equal(options(custom).city, 'somewhere else'); assert.equal(state(600, options(custom)).digits, '2031');
  for (const year of ['oops', 999, 10000, 2027.5, '']) assert.equal(options({ year }).year, 2027);
  assert.equal(options({ hello: '' }).hello, '');
  assert.equal(options({ city: 'x'.repeat(90) }).city.length, 48);
  assert.equal(Array.from(options({ hello: '🙂'.repeat(90) }).hello).length, 72);
  assert.equal(options({ city: '<img src=x>' }).city, '<img src=x>');
  assert.ok(Object.isFrozen(options()));
});
test('midnight: one immutable event list owns arrivals, last ten bells, tune, and cleanup', () => {
  assert.ok(Object.isFrozen(events)); assert.ok(events.every(Object.isFrozen));
  for (let i = 0; i < events.length; i++) {
    const e = events[i]; assert.ok(e.at >= 0 && e.at + e.duration <= seconds);
    assert.ok(e.duration > 0 && e.gain >= 0 && e.gain < .8 && Math.abs(e.pan) <= 1);
    if (i) assert.ok(e.at >= events[i - 1].at);
    assert.ok(active(e.kind, e.at).includes(e));
    assert.ok(!active(e.kind, e.at - .00001).includes(e));
    assert.ok(!active(e.kind, e.at + e.duration).includes(e));
  }
  assert.deepEqual(events.filter(e => e.kind === 'bell').map(e => [e.at, e.number]), Array.from({ length: 10 }, (_, i) => [590 + i, 10 - i]));
  assert.equal(events.find(e => e.kind === 'midnight').at, 600);
  const melody = events.filter(e => ['phone', 'kettle', 'typebell'].includes(e.kind));
  assert.equal(melody[0].at, 600); assert.ok(melody.at(-1).at < 660);
  assert.ok(melody.every(e => e.at >= 600));
  assert.equal(events.find(e => e.kind === 'ball').at, 540);
  assert.equal(pulse('bell', 590), 0); assert.equal(pulse('bell', 590.44), 1);
  assert.equal(pulse('nonexistent', 400), 0);
});
test('midnight: whole, distinct Nouns arrive with gifts, chain grows, ball hits bottom at exactly 600', () => {
  assert.equal(new Set([87, ...guests.map(g => g.day)]).size, 7);
  assert.equal(new Set([87, ...guests.map(g => g.day)].map(d => d % 10)).size, 7);
  assert.ok(guests.every(g => g.day > 10));
  for (const g of guests) {
    assert.equal(guestState(g, g.at - 1).alpha, 0);
    assert.equal(guestState(g, g.at + 20).alpha, 1);
    assert.equal(guestState(g, g.at + 20).gift, true);
    assert.equal(guestState(g, g.at + 20).x, g.x);
    assert.equal(guestState(g, 780).alpha, 0);
  }
  assert.equal(state(539.999).ball, 0); assert.equal(state(540).ball, 0);
  assert.equal(state(570).ball, .5); assert.ok(state(599.999).ball < 1); assert.equal(state(600).ball, 1);
  assert.equal(state(9.99).chain, 0); assert.equal(state(10).chain, 1); assert.equal(state(550).chain, 55);
  assert.equal(state(584.99).emailSent, false); assert.equal(state(585).emailSent, true);
  assert.equal(state(780).cleanup, 1); assert.equal(state(780).dark, 1);
});
test('midnight: synthesis has exact length, bounded peaks, finite samples and silent endpoints', () => {
  const rate = 48000, audio = sound(rate);
  let peak = 0;
  for (const channel of [audio.left, audio.right]) {
    assert.ok(channel instanceof Float32Array); assert.equal(channel.length, seconds * rate);
    assert.equal(channel[0], 0); assert.equal(channel.at(-1), 0);
    for (let i = 0; i < channel.length; i++) {
      const v = channel[i]; if (!Number.isFinite(v)) assert.fail('nonfinite audio'); peak = Math.max(peak, Math.abs(v));
    }
  }
  assert.ok(peak > .04 && peak < .8, `peak ${peak}`);
  const chunk = renderAudio(rate, 599, 3);
  assert.deepEqual(chunk.left, audio.left.slice(599 * rate, 602 * rate));
  assert.deepEqual(chunk.right, audio.right.slice(599 * rate, 602 * rate));
  assert.ok(audio.left.slice(600 * rate + 1, 600 * rate + 4800).some(v => Math.abs(v) > .01));
});
test('midnight: arbitrary chunks reproduce exactly; envelopes prevent onset and release clicks', () => {
  const a = renderAudio(8000, 590, 22), b = renderAudio(8000, 590, 22);
  assert.deepEqual(a, b);
  const first = renderAudio(8000, 590, 10), last = renderAudio(8000, 600, 12);
  assert.deepEqual(first.left, a.left.slice(0, 80000)); assert.deepEqual(last.right, a.right.slice(80000));
  for (const e of events.filter(e => e.gain)) {
    assert.equal(sample(e, 0, 48000), 0); assert.equal(sample(e, e.duration, 48000), 0);
    assert.ok(Math.abs(sample(e, 1 / 48000, 48000)) < .00001);
    assert.ok(Math.abs(sample(e, e.duration - 1 / 48000, 48000)) < .00001);
  }
  for (const rate of [0, 999, 8000.5, NaN, 192001]) assert.throws(() => sound(rate), RangeError);
  assert.throws(() => renderAudio(8000, -1, 2), RangeError);
  assert.throws(() => renderAudio(8000, 779, 2), RangeError);
  assert.throws(() => renderAudio(8000, 0, NaN), RangeError);
});
test('midnight: drawing has no ambient clock, randomness, or page reads', async () => {
  const scene = await readFile(new URL('../public/scenes/midnight/scene.js', import.meta.url), 'utf8');
  const draw = scene.slice(scene.indexOf('export function draw('));
  assert.doesNotMatch(draw, /Date|performance|Math\.random|location|document|setTimeout|setInterval/);
  assert.doesNotMatch(scene, /innerHTML|https?:\/\//);
});

test('midnight: complete drawing commands are order-independent and all four faces change at 600', async () => {
  let id = 0;
  function context(log = []) {
    return new Proxy({}, { get(target, key) {
      if (key === 'measureText') return value => ({ width: Array.from(value).length * 17 });
      if (key === 'createRadialGradient' || key === 'createLinearGradient') return () => ({ addColorStop() {} });
      return target[key] ?? ((...args) => { log.push([key, ...args]); });
    }, set(target, key, value) { target[key] = value; log.push([key, value]); return true; } });
  }
  const oldDocument = globalThis.document, oldFont = globalThis.FontFace;
  globalThis.Image = class { async decode() {} }; globalThis.Path2D = class { constructor(d) { this.d = d; } };
  globalThis.document = { createElement: () => ({ id: ++id, getContext: () => context() }), fonts: { add() {} } };
  globalThis.FontFace = class { async load() { return this; } };
  try {
    const scene = await import('../public/scenes/midnight/scene.js');
    await scene.load();
    const record = t => { const calls = []; scene.draw(context(calls), t); return JSON.parse(JSON.stringify(calls)); };
    const a = record(599 + 29 / 30); record(780); record(0);
    assert.deepEqual(record(599 + 29 / 30), a);
    const words = calls => calls.filter(c => c[0] === 'fillText').map(c => c[1]);
    assert.deepEqual(words(a).slice(0, 4), ['0', '0', '0', '1']);
    assert.deepEqual(words(record(600)).slice(0, 4), ['2', '0', '2', '7']);
    assert.ok(a.some(c => c[0] === 'drawImage')); assert.deepEqual(record(900), record(780));
    await scene.load({ year: 2042, city: 'here', hello: 'hello.' });
    assert.ok(words(record(0)).includes('here'));
    assert.deepEqual(words(record(600)).slice(0, 4), ['2', '0', '4', '2']); assert.ok(words(record(600)).includes('hello.'));
  } finally {
    if (oldDocument === undefined) delete globalThis.document; else globalThis.document = oldDocument;
    if (oldFont === undefined) delete globalThis.FontFace; else globalThis.FontFace = oldFont;
  }
});
