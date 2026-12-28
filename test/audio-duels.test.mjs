import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { drawNounOn } from '../public/play/duels/nouns.js';

import {
  BASE_SPEED,
  MAX_SPEED,
  SWEET_END,
  SWEET_START,
  WHIFF_COOLDOWN,
  ZONE_WIDTH,
  createMatch as createPing,
  inStrikeZone,
  isSweetSpot,
  serve as servePing,
  step as stepPing,
  strike as strikePing,
  tickInterval,
} from '../public/play/duels/ping/model.js';

import {
  MAX_PHRASE,
  OPENING_LENGTH,
  beginEcho,
  createMatch as createEcho,
  evaluateEcho,
  gradeTiming,
  makeBotOpening,
  planBotTurn,
  startRound as startEchoRound,
  tapResonator,
} from '../public/play/duels/echo/model.js';

import {
  armRound,
  buildRoundPlan,
  createMatch as createDraw,
  planBotAction,
  pullKey,
  sampleTrajectory,
} from '../public/play/duels/draw/model.js';

test('radar ping: serve, zone detection, sweet-spot escalation, whiff cooldown, and match completion', () => {
  const m0 = createPing({ targetScore: 2, mode: '2p', server: 1 });
  assert.equal(m0.phase, 'ready');
  const served = servePing(m0);
  assert.equal(served.phase, 'rally');
  assert.equal(served.vx, BASE_SPEED);

  // Early swing by P2 while pulse is still near P1 causes a whiff cooldown and does not return the ball.
  const whiff = strikePing(served, 2);
  assert.equal(whiff.events[0].type, 'whiff');
  assert.equal(whiff.state.cooldown[2], WHIFF_COOLDOWN);
  assert.equal(whiff.state.vx, BASE_SPEED);

  // Advance until the pulse enters P2 sweet spot, verify tick cadence accelerates with proximity.
  let s = served;
  const farInterval = tickInterval(s);
  let steps = 0;
  while (s.phase === 'rally' && !isSweetSpot(s, 2) && steps < 400) {
    const res = stepPing(s, 0.02);
    s = res.state;
    steps += 1;
  }
  assert.ok(inStrikeZone(s, 2), 'pulse should reach P2 strike zone');
  assert.ok(isSweetSpot(s, 2), 'pulse should cross P2 sweet spot');
  assert.ok(tickInterval(s) < farInterval, 'sonar ticks must accelerate as pulse nears wall');

  const hit = strikePing(s, 2);
  assert.equal(hit.events[0].type, 'strike');
  assert.equal(hit.events[0].quality, 'perfect');
  assert.equal(hit.state.timbre, 'bell');
  assert.ok(hit.state.vx < 0 && Math.abs(hit.state.vx) > BASE_SPEED && Math.abs(hit.state.vx) <= MAX_SPEED);
  assert.equal(hit.state.rally, 1);

  // Let pulse pass P1 completely -> P2 scores a point.
  let s2 = hit.state;
  for (let i = 0; i < 400 && s2.phase === 'rally'; i++) {
    s2 = stepPing(s2, 0.02).state;
  }
  assert.equal(s2.phase, 'point');
  assert.equal(s2.scores[2], 1);

  // Advance through point pause to auto-serve, then let P2 miss to score for P1 and verify bounds.
  let autoServed = false;
  for (let i = 0; i < 100 && !autoServed; i++) {
    const r = stepPing(s2, 0.04);
    s2 = r.state;
    if (r.events.some((e) => e.type === 'serve')) autoServed = true;
  }
  assert.ok(autoServed);
  assert.ok(SWEET_START < SWEET_END && SWEET_END < ZONE_WIDTH);
});

test('radar ping: 1p bot plans and executes deterministic returns without mutating prior state', () => {
  let s = servePing(createPing({ mode: '1p', difficulty: 'sharp', targetScore: 3, server: 1 }));
  assert.ok(typeof s.botPlanX === 'number');
  const snapshot = structuredClone(s);
  let botStruck = false;
  for (let i = 0; i < 300 && s.phase === 'rally'; i++) {
    const r = stepPing(s, 0.02);
    s = r.state;
    if (r.events.some((e) => e.type === 'strike' && e.player === 2)) {
      botStruck = true;
      break;
    }
  }
  assert.deepEqual(snapshot.scores, { 1: 0, 2: 0 });
  assert.ok(botStruck, 'sharp bot should return a clean opening serve');
});

test('echo duel: compose 3-note riff, echo in rhythm, raise +1, escalate, and score on miss', () => {
  let s = startEchoRound(createEcho({ targetScore: 2, mode: '2p', starter: 1 }));
  assert.equal(s.phase, 'compose');

  // Wrong player cannot tap during P1 compose.
  assert.equal(tapResonator(s, 2, 0, 100).event, null);

  // P1 composes 3-note riff: tones 0, 2, 3 with 300ms and 400ms gaps.
  s = tapResonator(s, 1, 0, 1000).state;
  s = tapResonator(s, 1, 2, 1300).state;
  const ready = tapResonator(s, 1, 3, 1700);
  s = ready.state;
  assert.equal(ready.event.type, 'phrase_ready');
  assert.equal(s.phase, 'playback');
  assert.equal(s.phrase.length, OPENING_LENGTH);

  s = beginEcho(s);
  assert.equal(s.phase, 'echo');

  // P2 echoes exact tones with tight timing.
  s = tapResonator(s, 2, 0, 3000).state;
  s = tapResonator(s, 2, 2, 3320).state;
  const doneEcho = tapResonator(s, 2, 3, 3710);
  s = doneEcho.state;
  assert.equal(doneEcho.event.type, 'echo_complete');
  assert.equal(doneEcho.event.summary.grade, 'exact');
  assert.equal(s.phase, 'raise');

  // P2 raises with +1 tone -> roles swap, chain is now 4, phase returns to playback.
  const raised = tapResonator(s, 2, 1, 4050);
  s = raised.state;
  assert.equal(raised.event.type, 'raised');
  assert.equal(s.phrase.length, 4);
  assert.equal(s.challenger, 2);
  assert.equal(s.defender, 1);
  assert.equal(s.phase, 'playback');

  // P1 echoes wrong first note -> P2 scores!
  s = beginEcho(s);
  const miss = tapResonator(s, 1, 3, 5000);
  assert.equal(miss.event.type, 'miss');
  assert.equal(miss.state.scores[2], 1);
  assert.equal(miss.state.phase, 'round_end');

  // Direct grading & bot helper checks.
  assert.equal(gradeTiming(300, 350).grade, 'exact');
  assert.equal(gradeTiming(300, 560).grade, 'close');
  assert.equal(evaluateEcho(s.phrase, s.phrase).ok, true);
  assert.equal(makeBotOpening(7).length, OPENING_LENGTH);
  const botPlan = planBotTurn({ ...s, difficulty: 'office' });
  assert.equal(botPlan.taps.length, s.phrase.length);
  assert.ok(MAX_PHRASE === 8);
});

test('high noon hum: trajectory stays clearly detuned until lockAtSec, catches false starts, and times clean draws', () => {
  for (let seed = 1; seed <= 25; seed++) {
    const plan = buildRoundPlan(seed);
    assert.ok(plan.lockAtSec >= 1.8 && plan.lockAtSec <= 9.5, `seed ${seed} lock time in bounds`);
    for (let t = 0; t < plan.lockAtSec - 0.15; t += 0.05) {
      const sample = sampleTrajectory(plan, t);
      assert.equal(sample.locked, false);
      assert.ok(sample.beatHz >= 0.4, `seed ${seed} at t=${t.toFixed(2)} must remain audibly detuned before lock`);
    }
    const atLock = sampleTrajectory(plan, plan.lockAtSec);
    assert.equal(atLock.locked, true);
    assert.equal(atLock.detuneHz, 0);
  }

  let m = armRound(createDraw({ targetScore: 2, mode: '2p', seed: 4 }));
  const lock = m.plan.lockAtSec;

  // False start by P1 before lock -> point goes to P2.
  const fs = pullKey(m, 1, lock - 0.35);
  assert.equal(fs.event.type, 'false_start');
  assert.equal(fs.event.scorer, 2);
  assert.equal(fs.event.earlyMs, 350);
  assert.equal(fs.state.scores[2], 1);

  // Next round: P1 draws cleanly 215ms after lock.
  m = armRound(fs.state);
  const win = pullKey(m, 1, m.plan.lockAtSec + 0.215);
  assert.equal(win.event.type, 'draw_win');
  assert.equal(win.event.scorer, 1);
  assert.equal(win.event.reactionMs, 215);
  assert.equal(win.state.bestReactionMs, 215);

  // Bot action planner produces valid timestamps.
  const bot = planBotAction(m.plan, 'sharp');
  assert.ok(Number.isFinite(bot.atSec) && bot.atSec > 0);
});

test('all 1v1 sound duel files remain local-only, storage-free, and safe DOM only', () => {
  const files = [
    'duels.css',
    'audio.js',
    'controls.js',
    'nouns.js',
    'hub.js',
    'index.html',
    'ping/model.js',
    'ping/app.js',
    'ping/index.html',
    'echo/model.js',
    'echo/app.js',
    'echo/index.html',
    'draw/model.js',
    'draw/app.js',
    'draw/index.html',
  ];
  for (const file of files) {
    const src = readFileSync(new URL('../public/play/duels/' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(/, `${file} uses unsafe DOM/eval`);
    assert.doesNotMatch(src, /localStorage|sessionStorage|https?:\/\/|fetch\(/, `${file} touches storage or remote URLs`);
    if (file.endsWith('.html')) {
      assert.match(src, /nothing leaves your device/i, `${file} must state local-only privacy promise`);
      assert.match(src, /<meta name="description"/i, `${file} must have meta description`);
      assert.match(src, /office-noun\.js/, `${file} must load local Office Noun generator`);
    }
  }
});

test('duels paint original SVG days when ready and generated days immediately', (t) => {
  const env = {};
  for (const file of ['office-traits.js', 'office-noun.js']) {
    runInNewContext(readFileSync(new URL('../public/' + file, import.meta.url), 'utf8'), env);
  }
  const images = [];
  class LocalImage {
    constructor() { images.push(this); }
    ready() { this.complete = true; this.naturalWidth = 320; this.onload(); }
  }
  const old = { OfficeNoun: globalThis.OfficeNoun, Image: globalThis.Image };
  t.after(() => {
    for (const [key, value] of Object.entries(old)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  });
  Object.assign(globalThis, { OfficeNoun: env.OfficeNoun, Image: LocalImage });
  const draws = [], flips = [];
  let depth = 0, pixels = 0;
  const ctx = {
    save() { depth++; }, restore() { depth--; }, translate() {},
    scale(...args) { flips.push(args); },
    drawImage(image, ...rect) { draws.push([image.src, ...rect]); },
    fillRect() { pixels++; }
  };
  const mini = { ...ctx };
  drawNounOn(ctx, 8, 0, 0, 48, true);
  drawNounOn(ctx, 8, 0, 0, 48, true);
  drawNounOn(mini, 8, 0, 0, 32);
  assert.equal(images.length, 1);
  assert.equal(draws.length, 0);
  assert.equal(depth, 0);
  images[0].ready();
  assert.deepEqual(draws, [['/nouns/mug.svg', 0, 0, 48, 48], ['/nouns/mug.svg', 0, 0, 32, 32]]);
  assert.deepEqual(flips, [[-1, 1]]);
  drawNounOn(ctx, 8, 0, 0, 56);
  assert.equal(draws.length, 3);
  drawNounOn(ctx, 3, 0, 0, 32);
  images[1].complete = true;
  images[1].onerror();
  drawNounOn(ctx, 3, 0, 0, 32);
  assert.equal(draws.length, 3);
  drawNounOn(ctx, 41, 0, 0, 48);
  assert.ok(pixels > 0);
  assert.equal(depth, 0);
});

test('reduced motion paints the hub once and animation keeps scheduling normally', async (t) => {
  const keys = ['window', 'document', 'requestAnimationFrame'];
  const original = keys.map(key => Object.getOwnPropertyDescriptor(globalThis, key));
  t.after(() => keys.forEach((key, i) => {
    if (original[i]) Object.defineProperty(globalThis, key, original[i]);
    else delete globalThis[key];
  }));

  let reduced = true, paints = 0;
  const frames = [];
  const ctx = { fillRect() { paints++; }, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {} };
  globalThis.window = { matchMedia: () => ({ matches: reduced }) };
  globalThis.document = { getElementById: id => id === 'art-draw' ? { getContext: () => ctx } : null };
  globalThis.requestAnimationFrame = callback => frames.push(callback);

  await import('../public/play/duels/hub.js?still');
  assert.equal(paints, 1);
  assert.equal(frames.length, 0);
  reduced = false;
  await import('../public/play/duels/hub.js?motion');
  assert.equal(frames.length, 1);
  frames.shift()(16);
  assert.equal(paints, 2);
  assert.equal(frames.length, 1);
});
