/* where everything is at time t, for a list of events. no clock in here: the same list and the same t
   always give the same picture, so it can be played live or filmed a frame at a time.
   an event is { t, d, on } (on: 0..1, how far the drawer's wanted out) or { t, all: 0 } (close everything). */
import { N, TIP, lean, height, midi } from "./rules.js";

export const OPEN = .3, SHUT = .26;                  /* seconds to the stop */
export const FALL = 2.3, PAPER = 2.3, SAY = 3.3, UP = 4.9, STOOD = 7.6, DONE = 8.8;
const DT = 1 / 120, W = 2 * Math.PI * 1.25, Z = .11;

/* a drawer on its way: heavy to start, stops dead, comes back a hair, settles */
export function slide(a, t) {
  const u = t - a.t0, far = a.to - a.from, T = far >= 0 ? OPEN : SHUT;
  if (u <= 0) return a.from;
  if (u < T) return a.from + far * Math.pow(u / T, 2.1);
  const v = u - T, back = Math.abs(far) * (far >= 0 ? .055 : .035) * Math.exp(-v * 13) * Math.abs(Math.sin(v * 27));
  return far >= 0 ? a.to - back : a.to + back;
}
/* the one rattle of the face after it stops, in drawer-widths */
export function rattle(a, t) {
  const v = t - a.t0 - (a.to >= a.from ? OPEN : SHUT);
  return v < 0 || v > .5 || a.to === a.from ? 0 : .012 * Math.abs(a.to - a.from) * Math.exp(-v * 9) * Math.sin(v * 70);
}

export function start() {
  return { t: 0, i: 0, anim: Array.from({ length: N }, () => ({ t0: -9, from: 0, to: 0 })), lean: 0, speed: 0,
    fall: null, falls: [], stops: [], notes: [], bends: [] };
}
const set = (s, d, to, t) => {
  const a = s.anim[d];
  if (a.to === to) return;
  const from = slide(a, t);
  s.anim[d] = { t0: t, from, to };
  const held = s.notes.findLast((n) => n.d === d && n.off === undefined);
  if (to > 0 && !held) s.notes.push({ d, m: midi(d), on: t, level: to });
  else if (to > 0) (held.levels ||= []).push([t, to]);
  else if (held) held.off = t;
  s.stops.push({ t: t + (to >= from ? OPEN : SHUT), d, kind: to >= from ? "open" : "shut", hard: Math.abs(to - from), done: false });
};
const shutAll = (s, t) => { for (let d = 0; d < N; d++) set(s, d, 0, t); };

/* run it on to time `to`. events must be in order of t */
export function advance(s, events, to) {
  while (s.t + DT <= to + 1e-9) {
    const t = s.t + DT;
    while (s.i < events.length && events[s.i].t <= t) {
      const e = events[s.i++];
      if (s.fall) continue;                                     /* nothing to be done while it's going */
      if (e.all !== undefined) shutAll(s, t);
      else if (e.d >= 0 && e.d < N) set(s, e.d, Math.max(0, Math.min(1, +e.on || 0)), t);
    }
    /* drawers hitting their stops shove the cabinet */
    for (const k of s.stops) if (!k.done && k.t <= t) {
      k.done = true;
      s.speed += (k.kind === "open" ? 1 : -.45) * k.hard * height(k.d) * 1.5 * Math.PI / 180 * 2;
    }
    if (!s.fall) {
      const out = s.anim.map((a) => slide(a, t)), target = lean(out) ?? TIP;
      s.speed += (-W * W * (s.lean - target) - 2 * Z * W * s.speed) * DT;
      s.lean += s.speed * DT;
      /* it goes when what's wanted out is too much, once the last drawer's got there */
      const wanted = s.anim.map((a) => (t >= a.t0 + OPEN ? a.to : Math.min(a.to, slide(a, t))));
      if (lean(wanted) === null) {
        const count = s.anim.filter((a) => a.to > 0).length;
        s.fall = { t0: t, from: Math.max(s.lean, .02), count, out };
        s.falls.push(s.fall);
        for (const n of s.notes) if (n.off === undefined) { n.off = t + FALL; n.falls = t; }
      }
    } else {
      const u = t - s.fall.t0;
      if (u < FALL) s.lean = s.fall.from + (Math.PI / 2 - s.fall.from) * Math.pow(u / FALL, 3.2);
      else if (u < UP) s.lean = Math.PI / 2 - .05 * Math.exp(-(u - FALL) * 7) * Math.abs(Math.sin((u - FALL) * 17));
      else if (u < STOOD) { const v = (u - UP) / (STOOD - UP); s.lean = Math.PI / 2 * (1 - v * v * (3 - 2 * v)); }
      else s.lean = 0;
      /* lying on its face, everything goes back in */
      if (u >= UP && !s.fall.closed) { s.fall.closed = true; for (let d = 0; d < N; d++) s.anim[d] = { t0: -9, from: 0, to: 0 }; }
      if (u >= DONE) { s.fall = null; s.speed = 0; s.lean = 0; }
    }
    s.t = t;
  }
  return s;
}
/* cents. flat as it leans, and it wobbles because the cabinet does; all the way down on the way over */
export function bend(s) {
  if (s.fall) return -2400 * Math.min(1, Math.pow((s.t - s.fall.t0) / FALL, 1.6));
  const u = Math.abs(s.lean) / TIP;
  return -55 * Math.pow(Math.min(1.3, u), 1.5);
}
