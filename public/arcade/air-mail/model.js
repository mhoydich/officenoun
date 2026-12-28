import {random} from '../records.js';

export const HZ = 120;
export const LOOK_AHEAD = 2.85;
export const ceiling = .063, floor = .80;
export const duration = course => course.at(-1).at + HZ;
export const leg = state => Math.min(2, Math.floor(state.passed / 10));
export const places = ['Sunrise Bay', 'The Palisades', 'Lighthouse Point'];

export function courseFor(day, practice = false) {
  const rng = random(Number(day) + 7125);
  const course = [];
  let at = 0;
  let y = .44;
  const count = practice ? 12 : 30;
  for (let i = 0; i < count; i++) {
    const progress = practice ? i / 50 : i / (count - 1);
    const gap = (1.62 - progress * .47) + (rng() - .5) * .18;
    at += Math.round((i === 0 ? 1.7 : gap) * HZ * (practice ? 1.21 : 1));
    // Even the quickest descent allows time to reverse before the next ring.
    const amplitude = .135 + progress * .12;
    const desired = i ? .205 + rng() * .455 : .37;
    y += Math.max(-amplitude, Math.min(amplitude, desired - y));
    const radius = practice ? .16 : .142 - .049 * progress;
    course.push({at, y, radius});
  }
  return course;
}

export const begin = () => ({
  frame:0, y:.49, vy:0, held:false, passed:0, hit:0, letters:0, streak:0, best:0, score:0
});

export function advance(state, course, held, practice = false) {
  if (state.frame >= duration(course)) return;
  state.frame++;
  const scale = practice ? .78 : 1;
  // A short press catches the air immediately. A longer hold banks into a smooth climb.
  if (held && !state.held) state.vy = Math.min(state.vy, -.08 * scale);
  state.held = held;
  const target = (held ? -.455 : .365) * scale;
  state.vy += (target - state.vy) * .051;
  state.y += state.vy / HZ;
  if (state.y < ceiling || state.y > floor) {
    state.y = Math.max(ceiling,Math.min(floor,state.y));
    state.vy = 0;
  }
  const gate = course[state.passed];
  if (state.frame !== gate?.at) return;
  const d = Math.abs(state.y - gate.y);
  const hit = d <= gate.radius;
  const letter = d <= gate.radius * .38;
  const points = hit ? 100 + Math.min(10,state.streak) * 10 + (letter ? 50 : 0) : 0;
  state.passed++;
  state.hit += Number(hit);
  state.letters += Number(letter);
  state.streak = hit ? state.streak + 1 : 0;
  state.best = Math.max(state.best,state.streak);
  state.score += points;
  return {hit, letter, points, y:gate.y, frame:state.frame};
}

// A replay is the set of frames on which the input changed. Scores are recomputed
// from the same daily route, and corrupt or oversized recordings are ignored.
export function replay(course, switches, expected) {
  const end = duration(course);
  if (!Array.isArray(switches) || switches.length > end || switches[0] !== 0 ||
      switches.some((at, i) => !Number.isInteger(at) || at < 0 || at >= end || at <= switches[i-1])) return null;
  const state = begin();
  let input = false, index = 0;
  const trace = new Float32Array(end + 1);
  trace[0] = state.y;
  for (let i = 0; i < end; i++) {
    if (i === switches[index]) { input = !input; index++; }
    advance(state, course, input);
    trace[i + 1] = state.y;
  }
  return state.score === expected ? trace : null;
}
