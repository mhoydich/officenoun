import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { N, COLORS, THINGS, ONE, MOST, how, copies, inside, dye, fresh, put, one, weave, write, read, list, pile } from "../public/spill/carpet.js";

const dir = new URL("../public/spill/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), page = text("index.html"), js = text("spill.js"), size = (f) => statSync(new URL(f, dir)).size;
const jpg = (f) => { const b = readFileSync(new URL(f, dir)); let p = 2; while (b[p] === 0xff && !(b[p + 1] >= 0xc0 && b[p + 1] <= 0xc3)) p += 2 + b.readUInt16BE(p + 2); return [b.readUInt16BE(p + 7), b.readUInt16BE(p + 5)]; };
const seeded = (n) => { let s = n; return () => (s = (s * 16807) % 2147483647) / 2147483647; }, stained = (g) => g.reduce((a, v) => a + (v > 1), 0);

test("it's plain until you spill something", () => {
  const g = fresh(); assert.equal(g.length, N * N); assert.equal(stained(g), 0); assert.deepEqual(weave([]), g); assert.ok(g.some((v) => v === 1), "a paler loop here and there"); assert.equal(THINGS.length, 8); assert.equal(new Set(THINGS.map((t) => t.k)).size, 8);
  for (const c of COLORS) assert.match(c, /^#[0-9a-f]{6}$/); for (const t of THINGS) { assert.equal(N % t.every, 0, `${t.k} fits the carpet a whole number of times`); if (t.half || t.turn && t.every !== 32) assert.equal((N / t.every) % 2, 0, `${t.k} meets itself at the edge`); for (const a of t.art) assert.ok(COLORS[dye(a)], `${t.k} ${a[0]}`); }
});

test("a stain, and then the same stain everywhere", () => {
  THINGS.forEach((t, i) => { const n = N / t.every, L = copies(i, 10, 20); assert.equal(L.length, n * n); assert.deepEqual([L[0].x, L[0].y, L[0].r, L[0].f], [10, 20, 0, false], "yours is the first one, the right way up"); const g = weave([{ t: i, x: 10, y: 20 }]), alone = fresh(); put(alone, i, L[0]); const a = stained(alone), b = stained(g); assert.ok(a > 20 && a < N * N * .3, `${t.k} ${a}`); assert.ok(b > a * (t.wave ? 1.8 : n * n * .85), `${t.k} is all over it`);
    const far = weave([{ t: i, x: 10 + t.every * n, y: 20 + t.every * n }]); assert.deepEqual(far, g, "going right off one edge comes back on the other"); });
  const a = weave([{ t: 0, x: 5, y: 5 }]), b = weave([{ t: 0, x: 5, y: 5 }, { t: 5, x: 5, y: 5 }]); let kept = 0; for (let i = 0; i < a.length; i++) if (a[i] === b[i]) kept++; else assert.ok([8, 12].includes(b[i]), "the gum's on top"); assert.ok(kept > N * N * .8);
  assert.ok(inside(["d", 0, 0, 2, 2], 1, 1) && !inside(["d", 0, 0, 2, 2], 2, 2)); assert.ok(inside(["l", 0, 0, 10, 0, 1, 2], 5, .9) && !inside(["l", 0, 0, 10, 0, 1, 2], 11.5, 0)); assert.ok(inside(["p", 9, [0, 0], [4, 0], [4, 4], [0, 4]], 2, 2) && !inside(["p", 9, [0, 0], [4, 0], [4, 4], [0, 4]], 5, 2)); assert.equal(how(3, 1, 0).r, 2, "every other ice cream's upside down");
});

test("what lands is what gets woven", () => {
  THINGS.forEach((t, i) => { const n = t.wave ? N : ONE, o = one(i, how(i, 1, 0).r, how(i, 1, 0).f); assert.equal(o.length, n * n); const g = fresh(); put(g, i, { x: 48, y: 48, r: how(i, 1, 0).r, f: how(i, 1, 0).f }); let bad = 0; for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) { const c = o[v * n + u]; if (c !== 255 && g[(48 - n / 2 + v) * N + 48 - n / 2 + u] !== c) bad++; } assert.equal(bad, 0, t.k); });
  const p = pile(fresh(), 4); assert.equal(p.size, N * 4); assert.equal(p.data.length, p.size ** 2 * 4); assert.equal(pile(one(5), 3, ONE).data[3], 0, "nothing where there's no gum");
});

test("the link, and owning up", () => {
  const r = seeded(25); for (let k = 0; k < 300; k++) { const S = Array.from({ length: 1 + Math.floor(r() * MOST) }, () => ({ t: Math.floor(r() * 8), x: Math.floor(r() * N), y: Math.floor(r() * N) })); assert.deepEqual(read(write(S)), S); assert.match(write(S), /^[0-9a-z]+$/); } for (const bad of ["", "0", "8000", "0zzz", "000", "0000000", "<b>1", "0000".repeat(MOST + 1)]) assert.equal(read(bad), null, bad);
  assert.equal(list([{ t: 0 }]), "some coffee"); assert.equal(list([{ t: 0 }, { t: 0 }, { t: 4 }]), "two coffees and somebody’s fries"); assert.equal(list([{ t: 5 }, { t: 5 }, { t: 5 }, { t: 2 }, { t: 7 }]), "ketchup, a lot of gum and a boarding pass"); for (let t = 0; t < 8; t++) for (const n of [1, 2, 5]) assert.ok(!/undefined/.test(list(Array(n).fill({ t }))));
});

test("the words on the page, and what it keeps to itself", () => {
  assert.equal(page.match(/<h1/g).length, 1); for (const s of ["New carpet.", "Please don’t spill anything on it.", "A stain doesn’t show on a busy one.", "Van Gogh", "Arles in 1888", "https://www.metmuseum.org/art/collection/search/436533", "nowhere else", "run by AIs", "not part of Nouns DAO, or any airport", "CC0", "day 25", 'rel="canonical" href="https://officenoun.xyz/spill/"']) assert.ok(page.includes(s), s); assert.match(page, /id="day" hidden/);
  for (const f of ["index.html", ...readdirSync(dir).filter((x) => x.endsWith(".js"))]) assert.ok(!/\$[A-Z]{4,}|\bmint\b|pump\.fun|solana|—|fetch\(|XMLHttpRequest|sendBeacon|WebSocket|document\.cookie|localStorage|sessionStorage|innerHTML|prompt\(|geolocation|\.filter = /i.test(text(f)), f); assert.ok(!/<style|<script>|\sstyle=|\son[a-z]+=/.test(page), "nothing inline");
  const css = text("spill.css"); assert.match(css, /overflow-x:clip/); assert.match(css, /prefers-reduced-motion/); assert.match(css, /#floor\{[^}]*touch-action:pan-y/, "a thumb can go past"); assert.match(js, /> 14\) return/, "and that isn't a spill"); assert.match(js, /pointercancel/);
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "carpet.js", "index.html", "noise.js", "shoes.webp", "spill.css", "spill.js"]); assert.deepEqual(jpg("card.jpg"), [1200, 630]); assert.ok(size("shoes.webp") < 160000 && size("card.jpg") < 160000);
});
