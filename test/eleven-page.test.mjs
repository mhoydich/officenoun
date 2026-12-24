import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile, stat } from "node:fs/promises";
const read = (p) => readFile(new URL("../public/" + p, import.meta.url), "utf8"), html = await read("eleven/index.html"), js = await read("eleven/eleven.js"), solve = await read("eleven/solve.js"), stored = await read("eleven/answer.js");
const box = { window: {} }; vm.runInNewContext(solve, box); vm.runInNewContext(stored, box);
const D = box.window.Desks, A = JSON.parse(JSON.stringify(box.window.ANSWER));
const plain = (x) => JSON.parse(JSON.stringify(x));

// the side, worked out from the polynomial and not from anything on the page
const poly = (u) => 5 * u ** 8 - 10 * u ** 7 - 2 * u ** 6 + 14 * u ** 5 + 12 * u ** 4 - 6 * u ** 3 + 2 * u ** 2 + 2 * u - 1;
let lo = 0.36, hi = 0.37; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (poly(lo) * poly(m) <= 0) hi = m; else lo = m; }
const EXACT = (6 * lo + 4) / (1 + 2 * lo - lo * lo), TILT = (2 * Math.atan(lo) * 180) / Math.PI;

// a second opinion on overlaps: corners, and every edge tried as a dividing line
const corners = ([x, y, a]) => [[0.5, 0.5], [-0.5, 0.5], [-0.5, -0.5], [0.5, -0.5]].map(([u, v]) => [x + Math.cos(a) * u - Math.sin(a) * v, y + Math.sin(a) * u + Math.cos(a) * v]);
function overlap(P, Q) {
  let least = Infinity;
  for (const R of [P, Q]) for (let k = 0; k < 4; k++) {
    const nx = R[k][1] - R[(k + 1) % 4][1], ny = R[(k + 1) % 4][0] - R[k][0], on = (S) => S.map(([x, y]) => nx * x + ny * y), a = on(P), b = on(Q);
    least = Math.min(least, Math.min(Math.max(...a) - Math.min(...b), Math.max(...b) - Math.min(...a)));
  }
  return least;
}

test("the stored answer is eleven squares, none on top of another, all inside, and exactly as small as it says", () => {
  assert.ok(Math.abs(EXACT - 3.87708359002281) < 1e-12);
  assert.equal(A.sq.length, 11); assert.ok(Math.abs(A.side - EXACT) < 1e-6, String(A.side));
  const P = A.sq.map(corners);
  for (const p of P) for (const [x, y] of p) assert.ok(x > -1e-6 && y > -1e-6 && x < A.side + 1e-6 && y < A.side + 1e-6);
  for (let i = 0; i < 11; i++) for (let j = i + 1; j < 11; j++) assert.ok(overlap(P[i], P[j]) < 1e-6, `${i} and ${j}`);
  const tilts = A.sq.map(([, , a]) => (((a * 180) / Math.PI) % 90 + 90) % 90).filter((t) => Math.min(t, 90 - t) > 1);
  assert.equal(tilts.length, 5); for (const t of tilts) assert.ok(Math.abs(t - TILT) < 0.01, String(t));
});
test("the same seed goes the same way, nothing beats the best there is, and a handful of tries is quick", () => {
  const began = Date.now(), seeds = [1, 2, 3, 29, 31, 32], got = seeds.map((s) => plain(D.run(s)));
  assert.deepEqual(plain(D.run(29)), got[3]);
  for (const r of got) {
    assert.ok(r.side >= 3.87708, String(r.side));
    const P = r.sq.map(corners);
    for (const p of P) for (const [x, y] of p) assert.ok(x > -1e-6 && y > -1e-6 && x < r.side + 1e-6 && y < r.side + 1e-6);
    for (let i = 0; i < 11; i++) for (let j = i + 1; j < 11; j++) assert.ok(overlap(P[i], P[j]) < 1e-6);
  }
  assert.ok(got[3].side < 3.8772, "seed 29 finds it");
  assert.ok(Date.now() - began < 20000);
  assert.doesNotMatch(solve, /3\.877|40\.18|ANSWER|document|Math\.random/);
});
test("the facts on the page are the ones we checked", () => {
  for (const words of ["four across", "found in 1979 by Walter Trump", "3.877084", "tilted 40.18 degrees", "On September 29, 2026, Manasseh Ahmed published a computer-assisted proof that nothing smaller works", "marked as solved", "On October 7, 2026", "Yohei Nakajima", "about 3.75% of tries", "We gave it 2,000 tries and 572 of them found it", "Nouns are CC0, and so’s this. Not affiliated with Nouns DAO."]) assert.ok(html.includes(words), words);
  assert.match(html, /href="https:\/\/yohei\.me\/"/); assert.match(html, /href="https:\/\/squaremath\.org\/cases\/11\.html"/);
});
test("it asks nobody for anything, writes words as text and has no coin on it", () => {
  assert.doesNotMatch(js + solve + stored, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|fetch\(|sendBeacon|cookie|https?:/);
  assert.doesNotMatch(html + js + solve + stored, /0x[0-9a-fA-F]{40}|\b(tz[1-3]|KT1)[1-9A-HJ-NP-Za-km-z]{33}\b|\$[A-Z]{2,}|\bbuy\b|\bprize|\bbet\b|jackpot/);
  assert.match(js, /try \{ localStorage\.setItem/); assert.match(html, /<noscript>/);
});
test("it's on the links page, and what it needs is there and isn't heavy", async () => {
  assert.match(await read("links/index.html"), /href="\.\.\/eleven\/"/);
  for (const [f, most] of [["card.jpg", 3e5], ["nouns.png", 2e4], ["solve.js", 3e4], ["eleven.js", 2e4], ["eleven.css", 1e4]]) { const z = (await stat(new URL("../public/eleven/" + f, import.meta.url))).size; assert.ok(z > 300 && z < most, `${f} is ${z}`); }
  const card = await readFile(new URL("../public/eleven/card.jpg", import.meta.url)), at = card.indexOf(Buffer.from([0xff, 0xc0]));
  const sof = at > 0 ? at : card.indexOf(Buffer.from([0xff, 0xc2]));
  assert.deepEqual([card.readUInt16BE(sof + 7), card.readUInt16BE(sof + 5)], [1200, 630]);
});
