import test from 'node:test';
import assert from 'node:assert/strict';
import {dateKey} from '../public/arcade/records.js';
import {begin, courseFor, duration, ceiling, floor, advance, replay} from '../public/arcade/air-mail/model.js';
import {holes, dailyCourse} from '../public/arcade/pencil-putt/course.js';
import {rest, step, shoot, playable, guide} from '../public/arcade/pencil-putt/model.js';
import {COUNT, garden, hint, movable, reach, rotate, solutions} from '../public/arcade/night-garden/model.js';

const day = '20261228';
const dates = Array.from({length:366}, (_, i) => dateKey(new Date(Date.UTC(2024, 0, i + 1))));

function fly(course, practice, input) {
  const state = begin(), changes = [], events = [];
  for (let frame = 0; frame < duration(course); frame++) {
    const held = input(state, course[state.passed]);
    if (held !== state.held) changes.push(frame);
    const event = advance(state, course, held, practice);
    if (event) events.push(event);
    assert.ok(state.y >= ceiling && state.y <= floor);
  }
  return {state, changes, events};
}

test('Air Mail daily and school courses finish even when the player misses every gate', () => {
  for (const practice of [false, true]) {
    const course = courseFor(day, practice);
    assert.equal(course.length, practice ? 12 : 30);
    assert.deepEqual(course, courseFor(day, practice));
    for (const held of [false, true]) {
      const {state, events} = fly(course, practice, () => held);
      assert.equal(state.passed, course.length);
      assert.equal(events.length, course.length);
      assert.equal(state.streak, 0);
      assert.equal(state.y, held ? ceiling : floor);
      const before = {...state};
      advance(state, course, !held, practice);
      assert.deepEqual(state, before);
    }
  }
  assert.notDeepEqual(courseFor(day), courseFor('20261229'));
});

// A sampled hold/release controller exercises the real flight model without setting position.
function steer(course, practice) {
  return fly(course, practice, (s, gate) =>
    s.frame % 4 === 0 ? s.y + s.vy * .09 > (gate?.y ?? .5) : s.held);
}

test('A year of generated flight paths can collect every letter. Streak bonuses cap at 100', () => {
  for (const date of dates) {
    const {state, events} = steer(courseFor(date), false);
    assert.deepEqual([state.hit,state.best,state.letters,state.score], [30,30,30,6950], date);
    assert.equal(events[0].points, 150);
    assert.equal(events[9].points, 240);
    assert.equal(events[10].points, 250);
    assert.equal(events.at(-1).points, 250);
  }
  assert.equal(steer(courseFor(day, true), true).state.hit, 12);
});

test('A flight replay is deterministic, score-checked and bounded', () => {
  const course = courseFor(day);
  const {state, changes} = steer(course, false);
  const trace = replay(course, changes, state.score);
  assert.equal(trace.length, duration(course) + 1);
  assert.equal(trace.at(-1), Math.fround(state.y));
  assert.deepEqual(replay(course, changes, state.score), trace);
  assert.equal(replay(course, changes, 1), null);
  for (const bad of [null, [], [1], [0,-1], [0,0], [0,1.5], [0,8,7], [0,duration(course)], new Array(6000)]) {
    assert.equal(replay(course, bad, 0), null);
  }
});

test('Every Pencil Putt daily course picks a tee from each difficulty group', () => {
  const seen = new Set();
  for (const date of dates) {
    const round = dailyCourse(date);
    assert.deepEqual(round, dailyCourse(Number(date)));
    assert.deepEqual(round.map(i => Math.floor(i / 6)), [0,1,2]);
    round.forEach(i => seen.add(i));
  }
  assert.equal(seen.size, 18);
  assert.deepEqual(dailyCourse(day), [0,6,16]);
});

function roll(ball, hole, angle, power) {
  assert.ok(shoot(ball, angle * Math.PI / 180, power));
  assert.equal(shoot(ball, 0, 50), false, 'a moving ball cannot be putted again');
  const events = new Set();
  for (let frame = 0; frame < 270 && (ball.vx || ball.vy); frame++) {
    const event = step(ball, hole);
    if (event) events.add(event);
    assert.ok(Number.isFinite(ball.x) && Number.isFinite(ball.y));
  }
  assert.equal(Math.hypot(ball.vx, ball.vy), 0, hole.name);
  assert.ok(playable(ball, hole), hole.name);
  return events;
}

// Playable witnesses. Each pair is the launch angle in degrees and the strength in percent.
// No direct repositioning or exemption from a collision, including on the portal holes.
const shots = [
  [-92,50], [-38,70], [-142,75], [100,70,-14,45], [-142,70], [-106,65],
  [0,45,-94,52], [20,40,-116,90], [-100,80,13,55], [-100,75], [80,85,-75,100], [-130,60,51,35],
  [-98,35], [-120,90], [-154,60], [-120,70,66,85], [-2,40], [-36,50]
];

test('All 18 holes can be sunk at or below par with real putts', () => {
  assert.equal(shots.length, holes.length);
  for (const [i,hole] of holes.entries()) {
    const ball = rest(hole.start);
    assert.ok(playable(ball, hole));
    for (const point of [hole.cup, ...hole.ports]) assert.ok(playable(rest(point), hole));
    const path = shots[i];
    assert.ok(path.length / 2 <= hole.par);
    for (let j = 0; j < path.length; j += 2) roll(ball, hole, path[j], path[j+1]);
    assert.ok(ball.sunk, hole.name);
    assert.deepEqual([ball.x,ball.y], hole.cup);
    assert.equal(shoot(ball, 0, 100), false);
  }
});

test('Pencils, pins, erasers, rails and portals all interact with the ball without trapping it', () => {
  const contacts = new Set();
  for (const hole of holes) {
    for (let degrees = 0; degrees < 360; degrees += 10) {
      for (const power of [5, 55, 100]) {
        for (const hit of roll(rest(hole.start), hole, degrees, power)) contacts.add(hit);
      }
    }
  }
  for (const kind of ['pencil','pin','eraser','edge','warp','sink']) assert.ok(contacts.has(kind), kind);
});

test('Pencil Putt preview is non-mutating and matches the resting point of a short shot', () => {
  const hole = holes[0], ball = rest(hole.start);
  for (const bad of [0, NaN, -10, Infinity]) assert.equal(shoot(ball, 0, bad), false);
  assert.equal(shoot(ball, NaN, 55), false);
  const preview = guide(ball, hole, -Math.PI/2, 25);
  assert.deepEqual(ball, rest(hole.start));
  roll(ball, hole, -90, 25);
  assert.deepEqual(preview.at(-1), {x:ball.x, y:ball.y, stop:true});
  assert.equal(playable({x:NaN, y:70}, hole), false);
  assert.equal(playable({x:0, y:0}, hole), false);
});

function checkGarden(plan) {
  const {size, root, initial, solution, target} = plan;
  assert.equal(solution.length, size*size);
  assert.equal(movable(plan, root), false);
  assert.equal(solutions(plan), 1);
  assert.ok(target > 0);
  const tiles = initial.slice();
  for (let i = 0; i < target; i++) {
    assert.ok(reach(tiles, root, size).size < tiles.length);
    const move = hint(plan, tiles);
    assert.ok(movable(plan, move));
    tiles[move] = rotate(tiles[move]);
  }
  assert.equal(hint(plan, tiles), -1);
  assert.deepEqual(tiles, solution);
  assert.equal(reach(tiles, root, size).size, tiles.length);
  // Verify edges independently of the puzzle generator, including both row boundaries.
  let ends = 0;
  for (const [i,mask] of tiles.entries()) {
    const x = i % size, y = Math.floor(i / size);
    for (const [bit,dx,dy,opposite] of [[1,0,-1,4],[2,1,0,8],[4,0,1,1],[8,-1,0,2]]) {
      if (!(bit & mask)) continue;
      ends++;
      assert.ok(x+dx >= 0 && x+dx < size && y+dy >= 0 && y+dy < size);
      assert.ok(tiles[i+dx+dy*size] & opposite);
    }
  }
  assert.equal(ends, 2 * (tiles.length - 1));
}

test('All 30 practice gardens have a unique solution, exact hint path and date-independent layout', () => {
  assert.equal(COUNT, 30);
  const layouts = new Set();
  for (let i = 1; i <= COUNT; i++) {
    const plan = garden(day, i);
    assert.deepEqual(plan, garden('20241230', i));
    checkGarden(plan);
    layouts.add(plan.initial.join(','));
  }
  assert.equal(layouts.size, COUNT);
});

test('A year of daily gardens, including leap day, can be solved in the indicated number of turns', () => {
  for (const date of dates) {
    const plan = garden(date);
    assert.equal(plan.size, 4);
    assert.deepEqual(garden(date), plan);
    checkGarden(plan);
  }
});
