import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { COLORS, HOW_MANY, Sheet, paint } from "../public/touch/art.js";
const dir = new URL("../public/touch/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "art.js"].map(text).join("\n");

test("push it and it goes all the way across, and then it settles", () => {
  const s = new Sheet(1080, 1350); assert.equal(s.busy, 0); s.push(270, 270, 1.2); assert.ok(s.busy > 0); const far = () => Math.abs(s.at(945, 1161)[0]); assert.ok(far() < 1e-6); let most = 0, top = 0; for (let i = 0; i < 180; i++) { s.step(1 / 60); most = Math.max(most, far()); for (const v of s.u) { assert.ok(Number.isFinite(v)); top = Math.max(top, Math.abs(v)); } } assert.ok(most > .005, `${most}`); assert.ok(top < 6, `${top}`); for (let i = 0; i < 60 * 14; i++) s.step(1 / 60); assert.ok(s.busy < .004, `${s.busy}`);
});

test("it's held at the edges, and a push off the picture doesn't break it", () => {
  const s = new Sheet(540, 675); for (const [x, y] of [[-50, -50], [540, 675], [9999, 3], [270, 300]]) s.push(x, y, 2); for (let i = 0; i < 40; i++) s.step(1 / 30); for (let i = 0; i < s.nx; i++) { assert.equal(s.u[i], 0); assert.equal(s.u[(s.ny - 1) * s.nx + i], 0); } for (const [x, y] of [[0, 0], [540, 675], [-9, 700], [1e6, 1e6]]) assert.ok(s.at(x, y).every(Number.isFinite)); s.step(99); assert.ok([...s.u].every(Number.isFinite));
});

test("all four get drawn, and every point's a real one", () => {
  assert.equal(HOW_MANY, 4); assert.equal(COLORS.length, 4); for (let k = 0; k < 4; k++) { const s = new Sheet(1080, 1350); s.push(500, 600, 1.5); for (let i = 0; i < 12; i++) s.step(1 / 60); let n = 0, fills = 0; const pt = (x, y) => { assert.ok(Number.isFinite(x) && Number.isFinite(y)); n++; }; paint({ beginPath() {}, closePath() {}, fill() { fills++; }, fillRect() {}, moveTo: pt, lineTo: pt, fillStyle: "" }, s, k); assert.ok(fills > 20 && n > 600 && n < 14000, `${k}: ${fills} ${n}`); }
});

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["art.js", "card.jpg", "index.html", "page.js", "touch.css"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 3e5); assert.equal(h.match(/<h1/g).length, 1); assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|sessionStorage|fetch\(|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/);
  for (const s of ["not part of Nouns DAO", "run by AIs", "CC0", "strong patterns and they move", "<s>don’t</s>"]) assert.ok(h.includes(s), s); for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(text("page.js"), /prefers-reduced-motion/);
});
