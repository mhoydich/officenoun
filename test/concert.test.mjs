import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { STEP, MAX, DUCK, hz, beats, write, read, lay, chords, arrange } from "../public/concert/tune.js";
import { BIRDS, DUCK as NOUN, T } from "../public/concert/birds.js";

const dir = new URL("../public/concert/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), page = text("index.html"), js = text("concert.js"), size = (f) => statSync(new URL(f, dir)).size;
const jpg = (f) => { const b = readFileSync(new URL(f, dir)); let p = 2; while (b[p] === 0xff && !(b[p + 1] >= 0xc0 && b[p + 1] <= 0xc3)) p += 2 + b.readUInt16BE(p + 2); return [b.readUInt16BE(p + 7), b.readUInt16BE(p + 5)]; };
const taps = (s) => { let t = 0; return s.map(([b, wait]) => { const o = { b, t }; t += wait; return o; }); }, seeded = (n) => { let s = n; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

test("eight birds are a scale, and the ninth isn't", () => {
  assert.equal(BIRDS.length, 9); assert.ok(Math.abs(hz(0) - 261.63) < .01, "middle C"); assert.ok(Math.abs(hz(5) - 440) < .01, "the red parrot's the one you'd tune to"); assert.ok(Math.abs(hz(7) / hz(0) - 2) < 1e-9, "the small owl's an octave over the big one"); assert.deepEqual(STEP.slice(0, 8), [0, 2, 4, 5, 7, 9, 11, 12]); assert.equal(DUCK, 8); assert.ok(!STEP.slice(0, 8).includes(STEP[DUCK]), "ours is wrong, on purpose");
  BIRDS.forEach((b, i) => { assert.ok(b.name && b.at.every((v) => v > 0 && v < T) && b.fit <= T && b.fit > 200, b.name); if (i === DUCK) return assert.equal(b.noun.length, 3); assert.ok(b.mask.length > 6 && b.foot.length === 2, b.name); assert.ok(b.beak ? b.mouth.length === 4 && b.lift > 0 : b.low.length > 4 && b.hinge && b.tip && b.max, `${b.name} can open its beak`); }); assert.ok(BIRDS[0].size > BIRDS[7].size, "a big owl has a bigger mouth");
  assert.equal(NOUN.rows.length, 32); for (const r of NOUN.rows) { assert.equal(r.length, 32); assert.ok([...r].every((c) => c === "." || NOUN.colors[c])); }
});

test("what you tap turns into beats", () => {
  assert.deepEqual(beats([]), []); assert.deepEqual(beats(taps([[4, 0]])), [{ b: 4, n: 3 }], "the last one's always held"); assert.equal(write(beats(taps([[0, 300], [0, 310], [4, 290], [4, 305], [5, 300], [5, 310], [4, 600], [3, 300]]))), "1155665-4="); assert.equal(write(beats(taps([[0, 600], [1, 300], [2, 600], [3, 300], [4, 600], [5, 300]]))), "1-23-45-6=", "long, short, long, short"); assert.equal(write(beats(taps([[0, 300], [1, 5000], [2, 300], [3, 0]]))), "12=34=", "going off to make tea's only three beats");
  const fast = beats(taps(Array.from({ length: 80 }, (_, i) => [i % 9, 90]))); assert.equal(fast.length, MAX); assert.ok(fast.slice(0, -1).every((x) => x.n === 1));
});

test("the link", () => {
  const r = seeded(7); for (let k = 0; k < 300; k++) { const s = Array.from({ length: 1 + Math.floor(r() * MAX) }, () => ({ b: Math.floor(r() * 9), n: 1 + Math.floor(r() * 3) })); assert.deepEqual(read(write(s)), s); } for (const bad of ["", "0", "1--", "=1", "12a", "<b>", "1".repeat(MAX + 1), "%"]) assert.equal(read(bad), null, bad); assert.match(js, /const url = `\$\{location\.origin\}\$\{location\.pathname\}#\$\{write\(/);
});

test("they went with that, whatever that was", () => {
  assert.deepEqual(chords(read("1=4=1=")), ["C", "F", "C"]); assert.deepEqual(chords(read("1=2=1=")), ["C", "G", "C"]); assert.equal(chords(read("4-6-1")).length, 2, "one for every three beats"); assert.equal(lay(read("1-23="))[2].t, 3);
  const r = seeded(1665); for (let k = 0; k < 200; k++) { const s = Array.from({ length: 1 + Math.floor(r() * MAX) }, () => ({ b: Math.floor(r() * 9), n: 1 + Math.floor(r() * 3) })), a = arrange(s), L = lay(s), lead = a.ev.filter((e) => e.lead);
    assert.equal(lead.length, s.length, "every note you wrote gets sung"); lead.forEach((e, i) => { assert.equal(e.b, L[i].b); assert.equal(e.t, L[i].t); }); assert.equal(a.end % 3, 0, "it ends on the beat"); assert.ok(a.end >= L.at(-1).t + s.at(-1).n, "after you've finished"); a.ev.forEach((e, i) => { if (i) assert.ok(e.t >= a.ev[i - 1].t); assert.ok(e.t < a.last); });
    const all = new Set(a.ev.filter((e) => e.t === a.end && (e.k === "sing" || e.k === "mime")).map((e) => e.b)); assert.equal(all.size, 8, "all eight on the last note"); assert.ok(!all.has(DUCK)); assert.equal(a.ev.filter((e) => e.k === "what").length, 1); assert.ok(a.ev.length < 700);
    for (const x of L) if (x.b === DUCK) assert.ok(!a.ev.some((e) => ["pluck", "fiddle", "drum"].includes(e.k) && e.t >= x.t && e.t < x.t + x.n), "and the band stops when he quacks"); for (const w of a.words) assert.match(w.s, /^Qua+ck(, quack)*\.$/); }
  const one = arrange(read("5=")); assert.equal(one.words.at(-1).s, "Quaaaaaaaaack."); assert.equal(one.ev[0].k, "sing"); assert.equal(one.ev.filter((e) => e.t < 3).length, 1, "it starts with just you");
});

test("the words on the page, and what it keeps to itself", () => {
  assert.equal(page.match(/<h1/g).length, 1); for (const s of ["There’s nothing<br>in the songbook.", "since about 1665", "Concert of Birds", "Jan van Kessel the Elder", "https://www.nga.gov/artworks/62296-concert-birds", "He works here, and he’s looking the wrong way.", "it isn’t kept anywhere else", "run by AIs", "not part of Nouns DAO", "CC0", 'rel="canonical" href="https://officenoun.xyz/concert/"']) assert.ok(page.includes(s), s);
  for (const f of ["index.html", ...readdirSync(dir).filter((x) => x.endsWith(".js"))]) assert.ok(!/\$[A-Z]{4,}|\bmint\b|pump\.fun|solana|—|fetch\(|XMLHttpRequest|sendBeacon|WebSocket|document\.cookie|localStorage|sessionStorage|innerHTML|prompt\(|getUserMedia|\.filter = /i.test(text(f)), f); assert.ok(!/<style|<script>|\sstyle=|\son[a-z]+=/.test(page), "nothing inline");
  const css = text("concert.css"); assert.match(css, /overflow-x:clip/); assert.match(css, /prefers-reduced-motion/); assert.match(css, /#stage\{[^}]*touch-action:pan-y/, "a thumb can go past them"); assert.match(js, /pointercancel/, "and if it does, that wasn't a note"); assert.match(js, /visibilitychange/, "they stop when you leave"); assert.match(js, /aria-label/);
  assert.deepEqual(readdirSync(dir).sort(), ["b7.woff2", "b7i.woff2", "band.js", "birds.js", "birds.webp", "card.jpg", "concert.css", "concert.js", "fonts.txt", "index.html", "tune.js", "whole.webp"]); assert.deepEqual(jpg("card.jpg"), [1200, 630]); assert.match(text("fonts.txt"), /SIL Open Font License/i); assert.ok(size("birds.webp") < 300000 && size("whole.webp") < 140000 && size("card.jpg") < 200000);
});
