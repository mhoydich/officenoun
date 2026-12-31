import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { PW, PH, pen, rng, read as look, even, calm, tidy, pack, unpack, fair, long, hyp } from "../public/squiggle/line.js";
import { KEYED, ANY } from "../public/squiggle/things.js";
import { all, pick, again } from "../public/squiggle/pick.js";
import { HER, GUESS, RIGHT, squiggle } from "../public/squiggle/her.js";

const dir = new URL("../public/squiggle/", import.meta.url), read = (f) => readFileSync(new URL(f, dir), "utf8"), page = read("index.html"), code = read("table.js");
const jpg = (f) => { const b = readFileSync(new URL(f, dir)); let p = 2; while (b[p] === 0xff && !(b[p + 1] >= 0xc0 && b[p + 1] <= 0xc3)) p += 2 + b.readUInt16BE(p + 2); return [b.readUInt16BE(p + 7), b.readUInt16BE(p + 5)]; };
/* somebody with a finger: a bit wonky, any size, anywhere it fits */
const hand = (spec, s) => { const r = rng(s * 97 + 3), p = typeof spec === "string" ? pen(spec).p : spec, xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), k = (260 + r() * 330) / Math.max(x1 - x0, y1 - y0, 1), t = (r() - .5) * .2, h = [r() * 6, r() * 6, r() * 6], cx = PW / 2 + (r() - .5) * 200, cy = PH / 2 + (r() - .5) * 160; return calm(p.map(([x, y], i) => { const u = i / p.length * 6.28, X = (x - (x0 + x1) / 2) * k * (.9 + .2 * ((s * .37) % 1)) + 5 * Math.sin(u * 2 + h[0]) + 3 * Math.sin(u * 5 + h[1]), Y = (y - (y0 + y1) / 2) * k + 5 * Math.cos(u * 2.3 + h[2]) + 3 * Math.sin(u * 4 + h[0]); return [Math.max(9, Math.min(PW - 9, cx + X * Math.cos(t) - Y * Math.sin(t))), Math.max(9, Math.min(PH - 9, cy + X * Math.sin(t) + Y * Math.cos(t)))]; }), 1); };
const wander = (s) => { const r = rng(s * 77 + 1), p = []; let a = r() * 6.3, x = 60 + r() * 880, y = 60 + r() * 780, v = 0; const n = 3 + r() * r() * 160 | 0, k = r() * .9, d = 4 + r() * 14; for (let i = 0; i < n; i++) { v += (r() - .5) * k; v *= .93; a += v; x = Math.max(9, Math.min(PW - 9, x + Math.cos(a) * d)); y = Math.max(9, Math.min(PH - 9, y + Math.sin(a) * d)); p.push([x, y]); } return p; };

test("whatever anybody draws, it's something, and it all goes on the paper", () => {
  const seen = new Set(); for (let s = 1; s <= 900; s++) { const raw = wander(s), o = pick(raw, s); assert.ok(o, `nothing for line ${s}`); seen.add(o.name); assert.ok(o.say.length > 2 && o.marks.length > 2, o.name); assert.equal(o.line.length, raw.length);
    for (const p of [o.line, ...o.marks.filter((m) => !m.hide).map((m) => m.p)]) for (const [x, y] of p) assert.ok(x > 15 && x < PW - 15 && y > 15 && y < PH - 15, `${o.name} for ${s} is off the paper at ${x},${y}`); }
  assert.ok(seen.size > 28, `${seen.size} different things`); for (const raw of [[[500, 450], [501, 450]], [[10, 10], [11, 10]], [[9, 9], [991, 891]], [[500, 9], [500, 891]], [[9, 450], [991, 450]], [[300, 300], [330, 310]]]) assert.ok(pick(raw, 4), JSON.stringify(raw));
});

test("she sees what you'd see", () => {
  const S = { "62,20 44,8 22,16 24,36 44,48 58,64 50,84 26,90 10,78": "goose", "30,4 28,40 30,72 46,88 64,80 66,62": "elephant", "4,60 26,34 60,28 96,56": "whale hedgehog monday centipede", "18,92 22,40 44,8 70,14 82,50 84,94": "ghost hedgehog", "12,8! 46,90! 84,6!": "ice cream", "8,90! 48,10! 92,88!": "tent", "8,86! 16,14! 48,54! 82,12! 94,84!": "cat mountains camel", "6,14! 28,80! 50,30! 72,82! 94,12!": "king mountains", "26,6! 24,84! 86,86!": "boot", "6,20 14,60 40,80 70,76 92,50 96,18": "noodles long face boat", "4,30 30,48 60,50 96,28": "hammock boat friday centipede noodles", "50,30! 66,10 90,16 92,42 74,68 50,92! 24,66 8,40 12,16 36,10 50,29!": "heart", "50,4! 78,92! 4,36! 96,34! 22,94! 49,6!": "starfish", "50,4! 62,38! 97,38! 68,58! 80,94! 50,72! 20,94! 32,58! 3,38! 38,38! 49,5!": "starfish", "12,12! 88,14! 86,86! 14,84! 13,13!": "tv", "50,8! 92,86! 8,84! 49,9!": "pizza", "50,48! 70,30 66,10 48,6 32,14 32,32 50,48! 76,66 74,88 48,96 24,86 26,64 49,49!": "snowman", "50,50 70,28 90,32 94,52 80,70 62,64 40,36 22,28 6,42 10,64 28,70 49,51": "bow tie", "50,52 58,46 62,56 50,66 36,58 36,38 54,28 74,38 78,62 60,82 32,80 16,58 20,28 48,10 80,16": "snail bun", "2,50 14,30 24,50 14,66 10,48 26,30 38,50 28,66 24,48 40,30 52,50 42,66 38,48 54,30 66,50 56,66 52,48 68,30 80,50 72,66 68,48 84,32 98,50": "phone signature", "94,20 60,60 30,78 8,54 28,28 60,46 96,82": "fish plane kite", "2,50 14,26 28,50 42,74 56,50 70,26 84,50 96,72": "monster coaster", "4,80! 20,20! 36,78! 52,18! 68,80! 84,22! 96,78!": "mountains crocodile king", "50,8 82,20 92,52 78,82 48,92 18,80 8,48 20,18 48,8": "clock fishbowl the moon balloon photo", "2,50 50,48 98,51": "washing tightrope sea", "50,3 52,50 49,97": "flower lamp post", "8,14 50,48 94,86": "skiing", "6,90! 28,90! 28,64! 50,64! 50,40! 72,40! 72,16! 94,16!": "stairs" };
  let right = 0, n = 0; const wrong = {}; for (const [spec, ok] of Object.entries(S)) for (let s = 1; s <= 12; s++) { const o = pick(hand(spec, s), s); n++; if (ok.includes(o.name)) right++; else (wrong[ok] ||= []).push(o.name); } assert.ok(right / n > .9, `${right} of ${n}. ${JSON.stringify(wrong)}`);
});

test("it's still your line. she can move it over, and that's all", () => {
  for (let s = 1; s <= 200; s++) { const raw = wander(s); if (raw.length < 8) continue; const { line } = pick(raw, s), a = hyp(raw[0], raw.at(-1)) || 1, k = long(line) / long(raw); assert.ok(k > .4 && k < 60, `${k}`); for (let i = 0; i < raw.length; i += 5) { assert.ok(Math.abs(hyp(line[0], line[i]) - hyp(raw[0], raw[i]) * k) < 1.2 + a * .001); if (look(raw).D > 340) assert.ok(k < 1.001, "she only ever makes a big one smaller"); } }
});

test("she doesn't like doing the same one twice", () => {
  const raw = hand("62,20 44,8 22,16 24,36 44,48 58,64 50,84 26,90 10,78", 4), done = []; for (let i = 0; i < 4; i++) done.push(pick(raw, i + 1, done).name); assert.ok(new Set(done).size >= 3, done.join(", ")); assert.equal(all(raw, 3).length, new Set(all(raw, 3).map((o) => o.name)).size);
});

test("it goes in a link, comes out the same, and she'd draw the same thing round it", () => {
  let kept = 0, n = 0; for (let s = 1; s <= 260; s++) { const raw = calm(even(wander(s), 90), 1), small = tidy(raw), line = pack(small); assert.ok(line.length <= 3 * 90 && /^[\w-]+$/.test(line)); const back = unpack(line); back.forEach((q, i) => assert.ok(hyp(q, small[i]) < 1.8)); const o = pick(raw, s); n++; if (again(fair(back), s, o.name) || again(back, s, o.name)) kept++; }
  assert.ok(kept / n > .93, `${kept} of ${n}`); for (const bad of ["", null, "ab", "abcd", "<a>", "a.b", "___", "x".repeat(1803)]) assert.equal(unpack(bad), null, `${bad}`); assert.match(code, /< 380 && S\.ink\.length < 40/);
});

test("she's all there, and her squiggles stay on the paper", () => {
  assert.equal(HER.rows.length, 32); assert.ok(HER.rows.every((r) => r.length === 32)); assert.ok(HER.rows.at(-1).includes("g")); assert.equal(HER.rows[HER.tip[1]][HER.tip[0]], "a"); const kinds = new Set(); for (let s = 1; s <= 400; s++) { const p = squiggle(s); assert.equal(p.length, 90); for (const [x, y] of p) assert.ok(x > 60 && x < PW - 60 && y > 40 && y < PH - 40, `${s}: ${x},${y}`); kinds.add(Math.round(look(p).turn * 4)); } assert.ok(kinds.size > 5);
  for (const l of GUESS) { assert.ok(l.ask.length >= 3); assert.ok(l.ask.some((s) => /horse/.test(s))); for (const s of [...l.ask, l.give]) assert.ok(s === s.toLowerCase() && s.length < 46 && !/'/.test(s), s); } assert.equal(RIGHT.length, 4);
  for (const t of [...KEYED, ...ANY]) for (const s of t.say) assert.ok(s === s.toLowerCase() && s.length < 46 && /[.]$/.test(s) && !/\bhorse\b|\bmouse\b/.test(s), s); assert.ok(new Set([...KEYED, ...ANY].map((t) => t.name)).size >= 60);
});

test("the words on the page", () => {
  assert.equal(page.match(/<h1/g).length, 1); for (const s of ["You start.", "Donald Winnicott", "tore every sheet in half", "duck with webbed feet", "after work", "https://spectator.com/article/the-play-s-the-thing-18-may-2017/", "small program", "run by AIs", "CC0", "not part of Nouns DAO", 'rel="canonical" href="https://officenoun.xyz/squiggle/"']) assert.ok(page.includes(s), s);
  for (const f of ["index.html", "table.js", "things.js", "her.js"]) assert.ok(!/\$[A-Z]{4,}|\bmint\b|pump\.fun|solana/i.test(read(f)), f); assert.ok(!/—/.test(page + read("things.js") + read("her.js"))); assert.ok(!/<style|<script>|\sstyle=|\son[a-z]+=/.test(page), "nothing inline");
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".js"))) assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|document\.cookie|innerHTML|prompt\(/.test(read(f)), f);
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "her.js", "index.html", "ink.js", "line.js", "pick.js", "sound.js", "squiggle.css", "table.js", "things.js"]); assert.deepEqual(jpg("card.jpg"), [1200, 630]); assert.ok(statSync(new URL("card.jpg", dir)).size < 400000); assert.match(readFileSync(new URL("../public/genuary/genuary.js", import.meta.url), "utf8"), /\[7, "2027-01-07T00:00:00-08:00", "day-seven", "\.\.\/squiggle\/"/);
});
