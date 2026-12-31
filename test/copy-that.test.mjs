import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { PW, PH, SECS, MOST, RHINO, DESKS, rng, long, box, even, thin, again, office, said, pack, unpack, write, read } from "../public/copy-that/copy.js";
import { SEES } from "../public/copy-that/sees.js";
import { CAST } from "../public/copy-that/cast.js";

const dir = new URL("../public/copy-that/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), page = text("index.html"), js = text("copy-that.js"), size = (f) => statSync(new URL(f, dir)).size;
const jpg = (f) => { const b = readFileSync(new URL(f, dir)); let p = 2; while (b[p] === 0xff && !(b[p + 1] >= 0xc0 && b[p + 1] <= 0xc3)) p += 2 + b.readUInt16BE(p + 2); return [b.readUInt16BE(p + 7), b.readUInt16BE(p + 5)]; };
const onPaper = (d) => { const b = box(d); return b[0] >= 0 && b[1] >= 0 && b[2] <= PW && b[3] <= PH; }, scribble = (r, n = 6) => Array.from({ length: n }, () => { let x = r() * PW, y = r() * PH; return Array.from({ length: 4 + Math.floor(r() * 60) }, () => [x = Math.max(0, Math.min(PW, x + (r() - .5) * 160)), y = Math.max(0, Math.min(PH, y + (r() - .5) * 160))]); });

test("a rhinoceros, gone round by eye", () => {
  assert.ok(RHINO.length > 25 && RHINO.length < 40); assert.ok(onPaper(RHINO.map((s) => s.map(([x, y]) => [Math.max(0, x), Math.max(0, Math.min(PH, y))])))); const h = box([RHINO[2]]); assert.ok(h[0] > 900 && h[2] < 1060 && h[3] < 160, "the horn it hasn't got is on its back"); assert.equal(SECS, 10); assert.equal(MOST, 12);
});

test("a copy's never as good as the one before", () => {
  let d = RHINO; const n = []; for (let k = 0; k < 8; k++) { const e = again(d, 40 + k); assert.ok(e.length <= d.length && e.length >= 4); assert.ok(onPaper(e), "it fits on the paper"); assert.deepEqual(e, again(d, 40 + k), "the same hand twice"); n.push(e.flat().length); d = e; } assert.ok(n[7] < n[0] * .6, `${n}`); assert.deepEqual(again([], 1), []);
  const s = [[0, 0], [100, 0], [100, 100]]; assert.equal(Math.round(long(s)), 200); const e = even(s, 20); assert.equal(e.length, 11); assert.deepEqual([e[0], e[10]], [s[0], s[2]]); assert.equal(thin([[0, 0], [50, 1], [100, 0]], 5).length, 2); assert.equal(thin([[0, 0], [50, 30], [100, 0]], 5).length, 3);
});

test("everybody at the office sees a bit of themselves in it, and they all keep the horn", () => {
  assert.equal(DESKS.length, 8); for (const k of DESKS) { assert.equal(CAST[k].rows.length, 32, `${k} is whole`); assert.ok(CAST[k].rows.every((r) => r.length === 32)); }
  for (const mine of [null, scribble(rng(3)), RHINO, scribble(rng(9), 1)]) { const T = office(mine, SEES, 4); assert.equal(T.length, 8); T.forEach((t, i) => { assert.ok(t.length && t.flat().every((p) => p.every(Number.isFinite)), DESKS[i]); if (!i) return; const n = SEES[DESKS[i]].length, h = box(t.slice(n - 3, n)); assert.ok(t.length >= n, "all of it"); assert.ok(h[2] - h[0] > 60 && h[2] - h[0] < 260 && h[0] > PW * .55, `${DESKS[i]} kept the horn`); }); if (mine) assert.ok(T[1].length > SEES.couch.length, "and a bit of yours is still in there"); else assert.ok(Math.abs(box([T[0][2]])[0] - box([RHINO[2]])[0]) < 60); assert.equal(T[7].length, SEES.pizza.length); }
  assert.equal(said(1), "a copy"); assert.equal(said(3), "a copy of a copy of a copy"); assert.equal(said(9), "a copy of a copy of a copy of a copy, and so on");
});

test("the whole line's in the link", () => {
  const r = rng(30); for (let k = 0; k < 200; k++) { const d = scribble(r, 1 + Math.floor(r() * 9)), a = pack(d), b = unpack(a); assert.ok(b, a.slice(0, 80)); assert.equal(pack(b), a, "it goes on exactly as it came"); const c = unpack(pack(b.map((s) => s.slice()))); assert.ok(Math.abs(box(c)[0] - box(b)[0]) <= 60 && Math.abs(box(c)[3] - box(b)[3]) <= 60, "and it doesn't wander"); assert.equal(b.length, d.length); assert.ok(a.length < 420, `${a.length}`); }
  const L = Array.from({ length: MOST }, () => unpack(pack(scribble(r, 8)))), h = write(L); assert.deepEqual(read(h), L); assert.match(h, /^[0-9a-zA-Z_.~-]+e$/); assert.ok(h.length < 5000, `${h.length}`); const dot = unpack(pack([[[700, 500], [700.1, 500]]])); assert.equal(dot.length, 1);
  for (const bad of ["", "e", "zz", "zzze", "0", "<b>e", "000~e", "~e", `${"000~".repeat(MOST)}000e`, "0000e", null]) assert.equal(read(bad), null, String(bad));
});

test("the words on the page, and what it keeps to itself", () => {
  assert.equal(page.match(/<h1/g).length, 1); for (const s of ["Copy this.", "You’ve got ten seconds.", "He’d never seen a rhinoceros.", "The little horn on its back isn’t real.", "https://www.metmuseum.org/art/collection/search/356497", "nowhere else", "run by AIs", "not part of Nouns DAO", "CC0", "day 30", 'rel="canonical" href="https://officenoun.xyz/copy-that/"']) assert.ok(page.includes(s), s); assert.match(page, /id="day" hidden/); assert.ok(js.includes("Don’t ask what it is.") && js.includes("They all kept the horn."));
  for (const f of ["index.html", ...readdirSync(dir).filter((x) => x.endsWith(".js"))]) assert.ok(!/\$[A-Z]{4,}|\bmint\b|pump\.fun|solana|—|fetch\(|XMLHttpRequest|sendBeacon|WebSocket|document\.cookie|localStorage|sessionStorage|innerHTML|prompt\(|geolocation|\.filter = /i.test(text(f)), f); assert.ok(!/<style|<script>|\sstyle=|\son[a-z]+=/.test(page), "nothing inline");
  const css = text("copy.css"); assert.match(css, /overflow-x:clip/); assert.match(css, /prefers-reduced-motion/); assert.match(css, /#paper\{touch-action:pan-y/, "a thumb can go past it"); assert.match(css, /#shop\.on #paper\{touch-action:none\}/, "until you've pressed start");
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "cast.js", "copy-that.js", "copy.css", "copy.js", "fell.woff2", "fonts.txt", "index.html", "noise.js", "rhinocerus.webp", "sees.js"]); assert.match(text("fonts.txt"), /SIL Open Font License/i); assert.deepEqual(jpg("card.jpg"), [1200, 630]); assert.ok(size("rhinocerus.webp") < 170000 && size("card.jpg") < 190000);
});
