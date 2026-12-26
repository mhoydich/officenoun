import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { addressOptions, clamp } from '../public/scenes/midnight/timeline.js';

test('midnight player: gesture gate, audio clock, bounded queue, pause, seek cancellation, reduced motion, and final hold', async () => {
  const controls = new Map(), frames = new Map(), draws = [], messages = [], starts = [];
  let audio, worker, nextFrame = 0, configured;
  const element = id => {
    if (!controls.has(id)) controls.set(id, { value: '0', textContent: '', disabled: false, attrs: {}, handlers: {},
      getContext: () => ({}), addEventListener(k, f) { this.handlers[k] = f; },
      setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k] ?? 'false'; },
    });
    return controls.get(id);
  };
  const media = { matches: true, addEventListener() {} };
  const fixtures = {
    window: {}, location: { search: '?city=everywhere&year=2031' },
    document: { getElementById: element, addEventListener() {}, body: {} },
    matchMedia: () => media,
    requestAnimationFrame: f => { const id = ++nextFrame; frames.set(id, f); return id; },
    cancelAnimationFrame: id => frames.delete(id),
    AudioContext: class {
      constructor() { audio = this; this.currentTime = 0; this.sampleRate = 8000; this.destination = {}; }
      createGain() { return { connect() {}, gain: { value: 1, setTargetAtTime() {} } }; }
      createBuffer(channels, length, rate) { return { channels, length, rate, copyToChannel() {} }; }
      createBufferSource() { return { connect() {}, stop() { this.stopped = true; }, start(at, offset) { starts.push({ at, offset, source: this }); } }; }
      async resume() { this.state = 'running'; }
      async suspend() { this.state = 'suspended'; }
    },
    Worker: class {
      constructor() { worker = this; }
      postMessage(data) { messages.push(data); }
    },
    __midnightFixture: { seconds: 780, load: async o => { configured = o; }, draw: (_, t) => draws.push(t), sound() {}, addressOptions, clamp },
  };
  const original = new Map(Object.keys(fixtures).map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
  for (const [k, v] of Object.entries(fixtures)) Object.defineProperty(globalThis, k, { configurable: true, writable: true, value: v });
  try {
    const src = (await readFile(new URL('../public/scenes/midnight/page.js', import.meta.url), 'utf8'))
      .replace(/^import .+;\n/gm, '')
      .replaceAll('import.meta.url', "'http://localhost/scenes/midnight/page.js'");
    await import('data:text/javascript;base64,' + Buffer.from('const {seconds,load,draw,sound,addressOptions,clamp}=globalThis.__midnightFixture;\n' + src).toString('base64'));
    const click = id => element(id).handlers.click();
    const step = () => { const todo = [...frames.values()]; frames.clear(); todo.forEach(f => f()); };
    const deliver = data => worker.onmessage({ data: { ...data, left: new Float32Array(data.duration * data.rate), right: new Float32Array(data.duration * data.rate) } });
    assert.equal(configured.year, 2031); assert.equal(window.scene.seconds, 780);
    assert.equal(audio, undefined); assert.equal(element('play').disabled, false);
    assert.equal(element('still').getAttribute('aria-pressed'), 'true');
    await click('play'); assert.equal(messages[0].start, 0); assert.equal(messages[0].duration, 12);
    deliver(messages[0]); deliver(messages[1]); deliver(messages[2]);
    assert.equal(messages.length, 3); assert.equal(starts[0].at, .2);
    audio.currentTime = 5.2; step(); assert.equal(draws.at(-1), 0); // reduced-motion hold
    await click('still'); assert.equal(draws.at(-1), 5);
    await click('play'); assert.equal(audio.state, 'suspended'); assert.equal(frames.size, 0);
    assert.equal(element('elapsed').textContent, '0:05 / 13:00');
    await click('play'); assert.equal(frames.size, 1); assert.equal(audio.state, 'running');
    audio.currentTime = 12.3; starts[0].source.onended(); // background tab still queues audio
    assert.equal(messages.length, 4);
    const stale = messages[3];
    element('seek').value = '600'; await element('seek').handlers.input();
    assert.equal(draws.at(-1), 600); assert.equal(element('elapsed').textContent, '10:00 / 13:00');
    assert.ok(starts.slice(1).every(s => s.source.stopped));
    const count = starts.length; deliver(stale); assert.equal(starts.length, count);
    await click('play'); const midnight = messages.at(-1); assert.equal(midnight.start, 600);
    deliver(midnight); assert.equal(starts.at(-1).offset, 0);
    audio.currentTime = starts.at(-1).at; step(); assert.equal(draws.at(-1), 600);
    audio.currentTime += 180; step(); assert.equal(draws.at(-1), 780);
    assert.equal(element('play').textContent, 'play again'); assert.equal(frames.size, 0);
    await click('play'); assert.equal(messages.at(-1).start, 0);
  } finally {
    for (const [k, descriptor] of original) { if (descriptor) Object.defineProperty(globalThis, k, descriptor); else delete globalThis[k]; }
  }
});
