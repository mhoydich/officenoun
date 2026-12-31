import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { tosses, inked, filmed } from "../public/envelope/tint.js";
import { SHAPE } from "../public/envelope/shapes.js";
import { MAIL, LONG, clean, seal, unseal } from "../public/envelope/mail.js";
import { pen } from "../public/squiggle/line.js";

const dir = new URL("../public/envelope/", import.meta.url), read = (f) => readFileSync(new URL(f, dir), "utf8"), page = read("index.html");
const jpg = (f) => { const b = readFileSync(new URL(f, dir)); let p = 2; while (b[p] === 0xff && !(b[p + 1] >= 0xc0 && b[p + 1] <= 0xc3)) p += 2 + b.readUInt16BE(p + 2); return [b.readUInt16BE(p + 7), b.readUInt16BE(p + 5)]; };

test("the window covers everything that hasn't moved, and nothing that has", () => {
  for (const P of [4, 8, 12]) for (const toss of [0, 1]) for (const pic of [false, true]) { let a = 0, b = 0; for (let row = 0; row < P; row++) { if (inked(row, toss, P, pic, false)) { a++; assert.ok(filmed(row, toss, P), "ordinary ink is under the white"); } if (inked(row, toss, P, pic, true)) { b++; assert.ok(!filmed(row, toss, P), "a letter's ink isn't"); } } assert.equal(a, pic ? P / 2 : P / 4); assert.equal(a, b, "a letter's no darker than anything else"); }
});

test("you can't see it by looking", () => {
  /* print a big sheet with half of it 'letters', and count everything you could count */
  const w = 900, rows = 220, P = 4; for (let seed = 1; seed <= 12; seed++) { const t = tosses(w, rows, seed), n = [0, 0], up = [0, 0], turns = [0, 0]; for (let b = 0; b < rows; b++) for (let x = 0; x < w; x++) { const L = x > w / 2 ? 1 : 0, top = inked(0, t[b * w + x], P, false, !!L); n[L]++; if (top) up[L]++; if (x % (w / 2) > 1 && inked(0, t[b * w + x], P, false, !!L) !== inked(0, t[b * w + x - 1], P, false, !!L)) turns[L]++; }
    for (const L of [0, 1]) assert.ok(Math.abs(up[L] / n[L] - .5) < .025, `${seed}: ${up[L] / n[L]}`); assert.ok(Math.abs(turns[0] / turns[1] - 1) < .05, `${seed}: ${turns}`); }
  assert.deepEqual(tosses(300, 20, 5), tosses(300, 20, 5)); assert.notDeepEqual(tosses(300, 20, 5), tosses(300, 20, 6));
});

test("the mail", () => {
  assert.equal(MAIL.length, 18); assert.equal(new Set(MAIL.map((m) => m.shape)).size, 18); assert.equal(new Set(MAIL.map((m) => m.say)).size, 18); assert.equal(MAIL[0].say, "keep it.");
  for (const m of MAIL) { assert.ok(SHAPE[m.shape], m.shape); assert.ok(m.say === m.say.toLowerCase() && m.say.length <= LONG && /\.$/.test(m.say) && !/'/.test(m.say), m.say); assert.ok(m.from === m.from.toLowerCase()); assert.ok(m.ink.length === 3 && m.ink.reduce((a, b) => a + b) < 420, "dark enough to read"); }
  for (const [k, s] of Object.entries(SHAPE)) for (const q of [...s.f, ...s.h]) for (const [x, y] of pen(q).p) assert.ok(Math.abs(x) < 57 && Math.abs(y) < 57, `${k} ${x},${y}`);
});

test("what you hide comes out the same at the other end, and nothing silly gets through", () => {
  for (const s of ["i miss you", "see you at the usual place. bring the dog.", "te quiero, abuela", "約束の場所で", "🦩🦩🦩", "a".repeat(60), "it’s “fine”"]) for (const n of [0, 7, 17]) { const q = seal(n, s); assert.match(q, /^\d\d\.[\w-]+$/); assert.deepEqual(unseal(q), { n, say: s }); }
  assert.equal([...unseal(seal(1, "x".repeat(300))).say].length, LONG); assert.equal(clean("a\u202eb\u0007c\n\n d"), "a b c d"); assert.equal(clean("   hi"), "hi");
  for (const bad of ["", null, "0", "99.aGk", "18.aGk", "01.", "01.a", "1.aGk", "01.%3Cb%3E", "01._-_-_-", "01.gICA", "xx.aGk", `01.${"a".repeat(400)}`, seal(1, "   ")]) assert.equal(unseal(bad), null, `${bad}`);
});

test("the words on the page", () => {
  assert.equal(page.match(/<h1/g).length, 1); for (const s of ["Nobody reads the envelope.", "Slide the little window over it", "patented in 1902", "in 1903 Julius Regenstein", "a security tint", "Between 1997 and 2004", "42 stamps", "https://www.inconspicuous.info/p/a-close-look-at-security-envelopes", "https://www.mysticstamp.com/3230-34-1998-32c-bright-eyes/", "a coin toss turned over is still a coin toss", "never gets sent to us", "The mail’s made up", "run by AIs", "CC0", 'rel="canonical" href="https://officenoun.xyz/envelope/"']) assert.ok(page.includes(s), s);
  for (const f of ["index.html", "env.js", "mail.js", "tint.js"]) { assert.ok(!/\$[A-Z]{4,}|\bmint\b|pump\.fun|solana/i.test(read(f)), f); assert.ok(!/—/.test(read(f)), f); } assert.ok(!/<style|<script>|\sstyle=|\son[a-z]+=/.test(page), "nothing inline"); assert.match(read("env.css"), /overflow-x:clip/, "an envelope flying in from the side can't make the page wider than a phone");
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".js"))) assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|document\.cookie|localStorage|innerHTML|prompt\(/.test(read(f)), f);
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "env.css", "env.js", "index.html", "mail.js", "picture.js", "shapes.js", "sound.js", "tint.js"]); assert.deepEqual(jpg("card.jpg"), [1200, 630]); assert.ok(statSync(new URL("card.jpg", dir)).size < 400000); assert.match(readFileSync(new URL("../public/genuary/genuary.js", import.meta.url), "utf8"), /\[11, "2027-01-11T00:00:00-08:00", "day-eleven", "\.\.\/envelope\/"/);
});
