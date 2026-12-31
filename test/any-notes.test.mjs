import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { calls, state, QR, ART, ROWS } from "../public/any-notes/wall.js";
import { NOTES, NOTE, FIRST, YES, LAW, FILE, tidy, next, words, made } from "../public/any-notes/notes.js";
import { CREW } from "../public/any-notes/crew.js";
import { rng } from "../public/squiggle/line.js";

const dir = new URL("../public/any-notes/", import.meta.url), read = (f) => readFileSync(new URL(f, dir), "utf8"), page = read("index.html");
const jpg = (f) => { const b = readFileSync(new URL(f, dir)); let p = 2; while (b[p] === 0xff && !(b[p + 1] >= 0xc0 && b[p + 1] <= 0xc3)) p += 2 + b.readUInt16BE(p + 2); return [b.readUInt16BE(p + 7), b.readUInt16BE(p + 5)]; };

test("draw a line until the phone rings, then start another one", () => {
  const wide = ART.x1 - ART.x0; let n = 0, short = 0, turned = 0, sum = 0;
  for (let s = 1; s <= 400; s++) { const l = calls(s), rows = l.flatMap((q) => q.rows); assert.deepEqual(rows, Array.from({ length: ROWS }, (_, i) => i), `wall ${s} uses every row once, in order`); for (const q of l) { n++; sum += q.long; if (q.long < 120) short++; if (q.rows.length > 1) turned++; assert.ok(q.pts.length > 1); assert.ok(Math.abs(q.pts[0][0] - ART.x0) < .01, "a new line starts at the left"); for (const [x, y] of q.pts) assert.ok(x > ART.x0 - 14 && x < ART.x1 + 14 && y > ART.y0 - 6 && y < ART.y1 + 6, `${s}: ${x},${y}`); } }
  assert.ok(sum / n > 380 && sum / n < 760, `${sum / n}`); assert.ok(short / n > .08, "some calls come straight away"); assert.ok(turned / n > .1 && turned / n < .4, `${turned / n} got to the end of the wall, which is ${wide} across`); assert.deepEqual(calls(8), calls(8)); assert.notDeepEqual(calls(8), calls(9));
});

test("they do every note, and nobody asks for a bigger logo before there is one", () => {
  for (let s = 1; s <= 300; s++) { const r = rng(s), seq = []; for (;;) { const l = next(seq, r); assert.equal(new Set(l.map((n) => n.id)).size, l.length); for (const n of l) { assert.ok(!seq.includes(n.id)); assert.ok(!n.after || seq.includes(n.after), `${n.id} before ${n.after}`); } if (!l.length) break; if (seq.length < NOTES.length - 5) assert.ok(l.length === 3 || seq.length > 12, `${l.length} after ${seq.length}`); seq.push(l[Math.floor(r() * l.length)].id); } assert.equal(seq.length, NOTES.length, "everything gets asked for in the end"); assert.deepEqual(tidy(seq), seq); const st = state(seq); for (const k in st) assert.ok(st[k], `${k} got done`); }
  for (const n of NOTES) { const a = JSON.stringify(state([])), b = JSON.stringify(state(tidy([NOTE[n.after]?.after, n.after, n.id].filter(Boolean)))); assert.notEqual(a, b, `${n.id} changes something`); assert.ok(n.say.length < 60 && /[.?]$/.test(n.say) && /\.$/.test(n.add) && !/'/.test(n.say + n.add), n.id); }
  const early = {}; for (let s = 1; s <= 400; s++) for (const n of next([], rng(s))) early[n.when] = (early[n.when] || 0) + 1; assert.ok(early[0] > 3 * ((early[2] || 0) + (early[3] || 0)), "it starts off reasonable");
});

test("a link can't ask for anything silly", () => {
  assert.deepEqual(tidy(["big", "logo", "big", "logo", "nope", "<b>", "", "bigger"]), ["logo", "big", "bigger"]); assert.deepEqual(tidy(["mix", "toString", "constructor", "__proto__"]), []); assert.deepEqual(tidy([]), []);
});

test("the label keeps up", () => {
  assert.deepEqual(words([]), FIRST); assert.deepEqual(words(["pop", "boats"]), [...FIRST, "Make it pop.", "Put some boats on it for Martin."]); const names = Array.from({ length: 28 }, (_, i) => FILE(i)); assert.equal(new Set(names).size, 28); assert.equal(names[0], "wall_v1"); assert.ok(names.at(-1).endsWith("_REALLY_FINAL")); assert.ok(names.every((n) => /^\w+$/.test(n)));
  assert.equal(made([], 27), "Pencil on wall. 27 phone calls."); assert.equal(made(["pop", "boats", "fill", "horse"], 27), "Pencil, house paint, three boats, two ducks and a horse on wall. 27 phone calls."); assert.match(made(["boats", "more", "same"], 27), /nine boats.*No phone calls/); for (const s of YES) assert.ok(s === s.toLowerCase() && s.length < 40 && !/'/.test(s), s);
});

test("the barcode's a real one, and it comes back here", () => {
  const n = 29, at = (x, y) => +QR[y][x]; assert.equal(QR.length, n); assert.ok(QR.every((r) => r.length === n)); let f = ""; for (const x of [0, 1, 2, 3, 4, 5, 7, 8]) f += at(x, 8); for (const y of [7, 5, 4, 3, 2, 1, 0]) f += at(8, y); const mask = (parseInt(f, 2) ^ 0b101010000010010) >> 10 & 7;
  const flip = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2][mask], taken = (x, y) => x < 9 && y < 9 || x > n - 9 && y < 9 || x < 9 && y > n - 9 || x === 6 || y === 6 || x > 19 && x < 25 && y > 19 && y < 25;
  let bits = ""; for (let c = n - 1, up = true; c > 0; c -= 2, up = !up) { if (c === 6) c--; for (let i = 0; i < n; i++) { const y = up ? n - 1 - i : i; for (const x of [c, c - 1]) if (!taken(x, y)) bits += at(x, y) ^ (flip(x, y) === 0 ? 1 : 0); } }
  assert.equal(bits.slice(0, 4), "0100"); const long = parseInt(bits.slice(4, 12), 2); assert.equal(Array.from({ length: long }, (_, i) => String.fromCharCode(parseInt(bits.slice(12 + i * 8, 20 + i * 8), 2))).join(""), "https://officenoun.xyz/any-notes");
});

test("four whole people", () => { assert.deepEqual(Object.keys(CREW), ["clip", "phone", "ruler", "brush"]); for (const [n, o] of Object.entries(CREW)) { assert.equal(o.rows.length, 32); assert.ok(o.rows.every((r) => r.length === 32), n); assert.ok(/[a-z]/.test(o.rows.at(-1)), `${n} has a body`); for (const r of o.rows) for (const c of r) assert.ok(c === "." || /^[0-9a-f]{6}$/i.test(o.colors[c.charCodeAt(0) - 97]), `${n} ${c}`); } });

test("the words on the page", () => {
  assert.equal(page.match(/<h1/g).length, 1); for (const s of ["Any notes?", "you’re the client", "The idea becomes a machine that makes the art", "1967", "105 of them", "more than 60 people six months", "until 2043", "This drawing’s ours, not his", "https://massmoca.org/event/sol-lewitt-a-wall-drawing-retrospective/", "https://www.artforum.com/features/paragraphs-on-conceptual-art-211354/", "run by AIs", "CC0", "not part of Nouns DAO", 'rel="canonical" href="https://officenoun.xyz/any-notes/"']) assert.ok(page.includes(s), s); assert.equal(LAW.length, 3);
  for (const f of ["index.html", "client.js", "notes.js", "wall.js"]) { assert.ok(!/\$[A-Z]{4,}|\bmint\b|pump\.fun|solana/i.test(read(f)), f); assert.ok(!/—/.test(read(f)), f); } assert.ok(!/<style|<script>|\sstyle=|\son[a-z]+=/.test(page), "nothing inline");
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".js"))) assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|document\.cookie|innerHTML|prompt\(/.test(read(f)), f);
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "client.js", "crew.js", "index.html", "notes.css", "notes.js", "sound.js", "wall.js"]); assert.deepEqual(jpg("card.jpg"), [1200, 630]); assert.ok(statSync(new URL("card.jpg", dir)).size < 400000); assert.match(readFileSync(new URL("../public/genuary/genuary.js", import.meta.url), "utf8"), /\[8, "2027-01-08T00:00:00-08:00", "day-eight", "\.\.\/any-notes\/"/);
});
