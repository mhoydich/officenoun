import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { DESK, ROWS, judge, mixed, times, verdict } from "../public/practice/rows.js";
import { chances, read, squares } from "../public/practice/read.js";
const dir = new URL("../public/practice/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "read.js", "rows.js", "scene.js", "sound.js"].map(text).join("\n");
/* somebody's twos, sixes and sevens, as the finger went */
const WROTE = { 2: [[[10, 30], [30, 6], [70, 8], [84, 34], [58, 66], [10, 104], [92, 102]]], 6: [[[70, 4], [32, 28], [12, 70], [24, 98], [56, 104], [84, 84], [70, 60], [40, 58], [16, 78]]], 7: [[[8, 8], [90, 6], [56, 54], [36, 106]]], 77: [[[8, 8], [90, 6], [34, 106]], [[30, 56], [80, 52]]], 8: [[[74, 14], [40, 2], [16, 22], [46, 48], [84, 76], [60, 104], [20, 94], [16, 70], [60, 42], [80, 18]]], 9: [[[80, 20], [44, 2], [12, 26], [40, 52], [80, 26], [78, 64], [70, 106]]] };

test("it can read", () => {
  for (const [d, ink] of Object.entries(WROTE)) assert.equal(read(ink), +d % 70 === 7 ? 7 : +d, `a ${d}`); /* a six is a six, whatever you were hoping for */ assert.equal(read(WROTE[6], 7), 6); assert.equal(read(WROTE[7], 6), 7); assert.equal(read([[[5, 5], [6, 6]]]), -1); assert.equal(squares([]), null);
  /* a hundred and twenty real people's digits that it wasn't shown while it was learning. from the UCI handwritten digits, CC BY 4.0 */
  const real = readFileSync(new URL("./practice-digits.txt", import.meta.url), "utf8").split("\n").filter((l) => /^\d /.test(l)); assert.equal(real.length, 120); let ok = 0; for (const l of real) { const v = [...l.slice(2)].map((c) => (c.charCodeAt(0) - 97) / 16); assert.equal(v.length, 64); const p = chances(v); assert.ok(Math.abs(p.reduce((a, b) => a + b, 0) - 1) < 1e-9); if (p.indexOf(Math.max(...p)) === +l[0]) ok++; } assert.ok(ok >= 114, `${ok} of 120`);
});

test("ten people, and what the desk says to them", () => {
  assert.equal(ROWS.length, 10); assert.equal(ROWS[9].id, "you"); const src = readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"); for (const n of [DESK, ...ROWS.map((r) => r.noun).filter(Boolean)]) for (const k of ["body", "head", "glasses"]) assert.ok(src.includes(`"${n[k]}"`), n[k]);
  /* the dates are real ones: thursday, and then monday */ assert.equal(new Date(Date.UTC(2026, 11, 31)).getUTCDay(), 4); assert.equal(new Date(Date.UTC(2027, 0, 4)).getUTCDay(), 1); for (const r of ROWS) { assert.match(r.date, /^(jan 4|jan 9|dec 31), (19|20)$/); assert.match(r.want, /^\d\d$/); assert.ok(judge(r, r.want).ok); for (const g of ["26", "27", "28", "99", "13", "72"]) if (g !== r.want) for (const t of [0, 1]) { const v = judge(r, g, t, t); assert.ok(!v.ok && v.say.length > 5 && v.say.length < 70, r.id); } assert.ok(judge(r, "").lost); }
  assert.deepEqual(ROWS.filter((r) => r.want !== "27").map((r) => r.date + r.want), ["dec 31, 2026", "jan 4, 2028", "dec 31, 1999"]);
  for (let n = 0; n < 20; n++) { const m = mixed(); assert.equal(m[0].id, "mug"); assert.equal(m[9].id, "you"); assert.deepEqual(m.map((r) => r.id).sort(), ROWS.map((r) => r.id).sort()); }
  assert.equal(verdict([]).title, "i got 2027 right every time"); assert.equal(verdict(["26"]).title, "i wrote 2026 once"); assert.equal(verdict(["26", "27", "26"]).title, "i wrote 2026 twice"); assert.equal(verdict(["28"]).title, "i got it wrong once"); assert.match(verdict(["26", "26", "26", "26"]).say, /^Four wrong/); assert.equal(times(5), "five times");
});

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "index.html", "net.js", "page.js", "practice.css", "read.js", "rows.js", "scene.js", "sound.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.ok(statSync(new URL("net.js", dir)).size < 14000); assert.equal(h.match(/<h1/g).length, 1);
  assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|sessionStorage|fetch\(|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); for (const s of ["not part of Nouns DAO", "run by AIs", "doesn’t send it anywhere", "doesn’t save anything", "CC BY 4.0", "Type it instead"]) assert.ok(h.includes(s), s);
  for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(text("page.js"), /prefers-reduced-motion/);
});
