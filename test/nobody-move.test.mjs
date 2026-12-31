import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { PEOPLE } from "../public/nobody-move/people.js";
import { WIN, ORDER } from "../public/nobody-move/tower.js";
import { ROOMS } from "../public/nobody-move/rooms.js";
import { PATH, burst, tube } from "../public/nobody-move/stage.js";
import { HIRO } from "../public/nobody-move/hiro.js";
import { feel, patience, QUIET, STILL, MOVED } from "../public/nobody-move/sensor.js";

const dir = new URL("../public/nobody-move/", import.meta.url), read = (f) => readFileSync(new URL(f, dir), "utf8"), page = read("index.html");
const jpg = (f) => { const b = readFileSync(new URL(f, dir)); let p = 2; while (b[p] === 0xff && !(b[p + 1] >= 0xc0 && b[p + 1] <= 0xc3)) p += 2 + b.readUInt16BE(p + 2); return [b.readUInt16BE(p + 7), b.readUInt16BE(p + 5)]; };
/* a hand, or a table, or somebody walking: what the phone would feel for three seconds */
const three = (shake, turn, o = {}) => { const s = {}; let top = 0, k = 7; const r = () => ((k = k * 16807 % 2147483647) / 2147483647 - .5) * 2; for (let i = 0; i < 180; i++) { const a = [r() * shake, r() * shake, r() * shake], t = [r() * turn, r() * turn, r() * turn], v = feel(s, { acceleration: o.old ? null : { x: a[0], y: a[1], z: a[2] }, accelerationIncludingGravity: { x: a[0], y: 9.81 + a[1], z: a[2] }, rotationRate: o.old ? null : { alpha: t[0], beta: t[1], gamma: t[2] } }); if (i > 12) top = Math.max(top, v); } return top; };

test("a hand can hold it still enough, and a pocket can't", () => {
  assert.ok(QUIET < .6 && STILL.shake < MOVED.shake && STILL.turn < MOVED.turn);
  assert.equal(three(0, 0), 0, "lying on a table"); for (const old of [false, true]) { assert.ok(three(.12, 2.5, { old }) < QUIET, `held in a hand ${old} ${three(.12, 2.5, { old })}`); assert.ok(three(2.4, 60, { old }) > 1, `walking ${old} ${three(2.4, 60, { old })}`); }
  assert.ok(three(.30, 8) < QUIET, `a hand that shakes ${three(.30, 8)}`); assert.ok(three(.52, 14) < patience(9), `one that shakes a lot, once it has been trying a while ${three(.52, 14)}`); assert.equal(patience(0), QUIET); assert.ok(patience(5) > QUIET && patience(1e6) < 1, "it never gets so patient that moving counts as still"); assert.ok(three(.05, 45) > 1, "tipping it to look"); assert.equal(feel({}, { acceleration: null, accelerationIncludingGravity: null, rotationRate: null }), null, "a laptop that says it's got one and hasn't"); assert.equal(feel({}, { acceleration: { x: null }, accelerationIncludingGravity: { x: null } }), null);
});

test("twelve people, a room each, and every one of them whole", () => {
  assert.equal(WIN.length, 12); assert.deepEqual(Object.keys(PEOPLE).sort(), [...ORDER].sort()); assert.deepEqual(Object.keys(ROOMS).sort(), [...ORDER].sort());
  for (const w of WIN) { const p = PEOPLE[w.name]; assert.equal(p.rows.length, 32); assert.ok(p.rows.every((r) => r.length === 32 && [...r].every((c) => c === "." || (c >= "a" && c.charCodeAt(0) - 97 < p.colors.length)))); assert.ok(p.colors.every((c) => /^[0-9a-f]{6}$/.test(c)) && /^[0-9a-f]{6}$/.test(p.arm)); const x = ROOMS[w.name].x; const cols = p.rows.flatMap((r) => [...r].map((c, i) => c === "." ? -1 : i).filter((i) => i >= 0)); assert.ok(x + Math.min(...cols) * 4 >= 0 && x + (Math.max(...cols) + 1) * 4 <= 204, `${w.name} fits in the window facing right`); assert.ok(x + 128 - (Math.max(...cols) + 1) * 4 >= 0, `${w.name} fits facing left`); assert.ok(w.x >= 344 && w.x + 204 <= 1080 && w.y + 172 < 1658); }
});

test("his rocket goes up, over and down, and his sparks are where he put them", () => {
  const y = PATH.p.map((q) => q[1]), top = y.indexOf(Math.min(...y)); assert.ok(y[0] > 1100 && Math.min(...y) < 200 && y[y.length - 1] > 700, "off the bridge, up near the top, half way down again"); assert.ok(top > 20 && top < y.length - 15); assert.ok(PATH.p.every(([x]) => x > 150 && x < 560)); assert.equal(PATH.l.length, PATH.p.length); assert.ok(PATH.l.every((v, i) => !i || v > PATH.l[i - 1]));
  assert.equal(HIRO.stars.length, 43); assert.ok(HIRO.stars.every(([a, b]) => a > 500 && a < 1080 && b >= 0 && b < 640), "all in the sky, up on the right"); const a = burst({ his: 1, seed: 4 }), b = burst({ his: 1, seed: 4 }); assert.deepEqual(a.S, b.S); assert.equal(a.S.length, 43);
  for (let s = 1; s < 40; s++) { const q = burst({ x: 0, y: 0, R: 150, seed: s }).S; assert.ok(q.length >= 18, `${s}: ${q.length}`); for (let i = 0; i < q.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(q[i].x - q[j].x, q[i].y - q[j].y) >= 150 * .27); }
});

test("a light coming on doesn't flash", () => {
  let up = 0, was = 0; for (let t = 0; t < 1; t += .005) { const v = tube(t); if (v - was > .1) up++; was = v; } assert.ok(up <= 3 && up >= 1, `${up}`); assert.equal(tube(-1), 0); assert.equal(tube(2), 1); let flashes = 0, high = false; for (let t = 0; t < 1; t += .005) { const v = tube(t); if (!high && v > .5) { high = true; flashes++; } if (high && v < .3) high = false; } assert.ok(flashes <= 2, `${flashes} in a second`);
  assert.match(read("move.js"), /prefers-reduced-motion/); assert.match(read("move.js"), /calm \? clamp\(\(t - p\.on\) \* 3\) : tube/);
});

test("the words on the page", () => {
  assert.equal(page.match(/<h1/g).length, 1); for (const s of ["Nobody move.", "on a motion sensor", "Turn it on", "Just show me", "Utagawa Hiroshige", "Fireworks at Ryōgoku", "from 1858", "https://clevelandart.org/art/1940.986", "Cleveland Museum of Art", "That stays on your phone", "run by AIs", "CC0", "not part of Nouns DAO", 'rel="canonical" href="https://officenoun.xyz/nobody-move/"']) assert.ok(page.includes(s), s);
  const js = readdirSync(dir).filter((f) => f.endsWith(".js")); for (const f of ["index.html", ...js]) { assert.ok(!/\$[A-Z]{4,}|\bmint\b|pump\.fun|solana|—/i.test(read(f)), f); } for (const f of js) assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|document\.cookie|localStorage|innerHTML|prompt\(/.test(read(f)), f); assert.ok(!/<style|<script>|\sstyle=|\son[a-z]+=/.test(page), "nothing inline"); assert.match(read("move.css"), /overflow-x:clip/);
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "grain.png", "hiro.js", "index.html", "move.css", "move.js", "people.js", "print.jpg", "rooms.js", "sensor.js", "sound.js", "sparks.png", "stage.js", "tower.js"]); assert.deepEqual(jpg("card.jpg"), [1200, 630]); assert.deepEqual(jpg("print.jpg"), [1080, 1658]); assert.ok(statSync(new URL("print.jpg", dir)).size < 470000); assert.ok(statSync(new URL("card.jpg", dir)).size < 400000);
});
