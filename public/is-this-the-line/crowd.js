/* who's in it, and where they're all standing */
import { rng } from "../squiggle/line.js";
import { person, whole, PARTS } from "./people.js";
import { WITH, ANY } from "./talk.js";
const HAIRS = PARTS.HAIR, bag = (l, r) => { let b = []; return () => { if (!b.length) { b = l.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } } return b.pop(); }; };
/* an endless line of people. the same number always gets you the same people */
export function* folk(seed) {
  const r = rng(seed * 101 + 7), one = (l) => l[Math.floor(r() * l.length)], hair = bag(HAIRS, r), prop = bag(PARTS.PROP, r), say = bag(ANY, r), nose = bag(PARTS.NOSE, r), pack = bag(["pack", "cello", "tail", "skis"], r), odd = bag(["goose", "snow", "sit", "tallman", "sleep", "dogs", "pair"], r); let n = 0, until = 3 + Math.floor(r() * 3);
  const some = (o = {}) => ({ hair: hair(), nose: nose(), eye: one(["dot", "dot", "lash", "specs", "shut", "shades"]), chin: one(["plain", "plain", "weak", "beard", "jaw", "ooh"]), legs: one(PARTS.LEGS), build: one(["slim", "slim", "round", "slouch"]), arm: r() < .5 ? "pocket" : "", h: .9 + r() * .2, w: .97 + r() * .1, ...o });
  for (;;) { n++; if (n >= until) { until = n + 4 + Math.floor(r() * 4); const k = odd();
      if (k === "goose" || k === "snow" || k === "dogs") { yield { ...whole(k, { h: k === "goose" ? .95 + r() * .15 : k === "snow" ? 1.08 : 1 }), says: WITH[k] }; continue; }
      if (k === "sit") { yield { ...whole("sit", some({ prop: one(["paper", "coffee", "phone"]), build: "slim", h: 1.04 })), says: WITH.sit }; continue; }
      if (k === "tallman") { yield { ...person(some({ h: 1.3, w: .98, build: "slim", legs: "pants", eye: "dot", hair: one(["bald", "wisp", "quiff"]) })), says: WITH.tallman }; yield { ...person(some({ h: .74, w: .9, hd: 1.16, build: "round", eye: "specs" })), says: ["what can you see?"] }; continue; }
      if (k === "sleep") { yield { ...person(some({ eye: "shut", chin: "ooh", build: "slouch", arm: "", nap: 1 })), says: WITH.sleep, nap: true }; yield { ...person(some({ eye: "dot" })), says: ["he’s asleep. we just push him."] }; continue; }
      yield { ...person(some({ arm: "pocket" })), says: ["we’re together."] }; yield { ...person(some({ eye: "shades" })), says: ["we’re not together."] }; continue; }
    const u = r(); if (u < .5) { const p = prop(), o = some({ prop: p }); if (/brolly|balloon/.test(p) && /tall|party|chef|cowboy|sun|big/.test(o.hair)) o.hair = "bob"; if (p === "trophy" || p === "bowl" || p === "paper") o.build = o.build === "round" ? "slim" : o.build; yield { ...person(o), says: [one(WITH[p])] }; }
    else if (u < .62) { const p = pack(), o = some({ pack: p, build: "slim" }); if (/long|pony|sun|cowboy|big|hood/.test(o.hair)) o.hair = "cap"; yield { ...person(o), says: [one(WITH[p])] }; }
    else { const o = some(); yield { ...person(o), says: [WITH[o.hair] && r() < .75 ? WITH[o.hair][0] : say()] }; } } }
/* stand them in a line, one behind the other */
export function lineup(list, x = 0, gap = 30) { let at = x; return list.map((p, i) => { at -= p.x0; const q = { ...p, x: at, i, seed: i * 1.7 }; at += p.x1 + gap + 9 * Math.sin(i * 2.3); return q; }); }
export function crowd(seed, n) { const g = folk(seed), l = []; while (l.length < n) l.push(g.next().value); return l; }
/* how many of the people going past stop, when there are already n of you. it's 4 in 100 for one person and 40 for fifteen */
export const stops = (n) => .04 + .36 * Math.min(1, Math.max(0, (n - 1) / 14));
