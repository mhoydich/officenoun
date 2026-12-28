import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as R from "../public/returns/rules.js";
import { STAFF, everybody } from "../public/returns/staff.js";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const data = (() => { const w = {}; new Function("window", read("../public/billion/data.js"))(w); return w.OfficeStaffData; })();
const rand = (seed) => () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/* a random list, with own things, doubles, ids that don't exist and ties in time */
function crowd(seed, n = 2 + seed % 30) {
  const r = rand(seed), id = (i) => "m_" + String(i).padStart(5, "0");
  return Array.from({ length: n }, (_, i) => ({ id: id(i), at: Math.floor(r() * n), name: "n" + i, thing: "a thing", points: Array.from({ length: Math.floor(r() * 6) }, () => id(Math.floor(r() * (n + 3)))), anyone: r() < 0.25 }));
}
const shuffle = (list, seed) => { const r = rand(seed), a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* the rules, written out the slow and obvious way */
function slow(list) {
  let in_ = list.slice().sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
  const out = { circles: [], keeping: [] };
  for (;;) {
    const here = new Set(in_.map((x) => x.id)), to = new Map();
    for (const p of in_) { const t = p.points.find((x) => x !== p.id && here.has(x)); if (t) to.set(p.id, t); }
    const real = new Map(to), gone = [];
    for (const p of in_) if (!to.has(p.id)) { if (!p.anyone) gone.push(p.id); else { const f = in_.find((q) => real.get(q.id) === p.id); if (f) to.set(p.id, f.id); } }
    const found = [], done = new Set();
    for (const p of in_) {
      const path = []; let x = p.id;
      while (x && !path.includes(x) && !done.has(x)) { path.push(x); x = to.get(x); }
      if (x && path.includes(x)) found.push(path.slice(path.indexOf(x)));
      path.forEach((y) => done.add(y));
    }
    if (!found.length && !gone.length) return { ...out, waiting: in_.map((x) => x.id) };
    out.keeping.push(...gone);
    const order = in_.map((x) => x.id);
    for (const c of found) { const low = c.reduce((a, b) => order.indexOf(a) < order.indexOf(b) ? a : b), i = c.indexOf(low); out.circles.push(c.slice(i).concat(c.slice(0, i))); }
    const left = new Set([...gone, ...found.flat()]); in_ = in_.filter((x) => !left.has(x.id));
  }
}

test("returns: a few hundred random lists keep the rules", () => {
  let made = 0;
  for (let seed = 1; seed <= 500; seed++) {
    const list = crowd(seed), got = R.circles(list), by = new Map(list.map((x) => [x.id, x]));
    const all = [...got.circles.flat(), ...got.keeping, ...got.waiting];
    assert.equal(all.length, new Set(all).size, `seed ${seed}: nobody twice`);
    assert.equal(all.length, list.length, `seed ${seed}: nobody lost`);
    for (const ring of got.circles) {
      made++;
      assert.ok(ring.length > 1, "no circles of one");
      const given = ring.map((_, i) => ring[(i + 1) % ring.length]);
      assert.equal(new Set(given).size, ring.length, "every thing goes to one person");
      ring.forEach((id, i) => assert.ok(by.get(id).points.includes(given[i]) || by.get(id).anyone, `seed ${seed}: ${id} never asked for ${given[i]}`));
    }
    assert.deepEqual(R.circles(shuffle(list, seed * 7)), got, `seed ${seed}: any order, same answer`);
    const s = slow(list), key = (c) => c.map((x) => x.join()).sort();
    assert.deepEqual(key(got.circles), key(s.circles), `seed ${seed}: matches the slow way`);
    assert.deepEqual(got.keeping.slice().sort(), s.keeping.slice().sort());
  }
  assert.ok(made > 500, "the random lists do make circles");
});
test("returns: not fussy takes whoever's been pointing longest", () => {
  const p = (id, at, points = [], anyone = false) => ({ id, at, points, anyone });
  assert.deepEqual(R.circles([p("a", 1, [], true), p("c", 3, ["a"]), p("b", 2, ["a"])]).circles, [["a", "b"]]);
  assert.deepEqual(R.circles([p("a", 1, [], true), p("b", 2, [], true)]), { circles: [], keeping: [], waiting: ["a", "b"] });
  assert.deepEqual(R.circles([p("a", 1, ["b"]), p("b", 2)]), { circles: [], keeping: ["b", "a"].sort(), waiting: [] });
  assert.deepEqual(R.circles([p("a", 1, ["a", "zz", "b", "b"]), p("b", 2, ["a"])]).circles, [["a", "b"]]);
});
test("returns: five hundred people, quickly", () => {
  for (const seed of [3, 4, 5]) {
    const list = everybody(crowd(seed, 500).map((x, i) => ({ ...x, at: 100 + i })));
    R.circles(list);
    const t = performance.now(); R.circles(list); const ms = performance.now() - t;
    assert.ok(ms < 60, `circles took ${ms} ms`);
  }
});
test("returns: hints for three hundred, quickly, and honest", () => {
  const list = everybody([...crowd(9, 300).map((x, i) => ({ ...x, at: 100 + i })), { id: "m_me", at: 9999, name: "me", thing: "a candle", points: [], anyone: false }]);
  R.hints(list, "m_me");
  let t = performance.now(); const h = R.hints(list, "m_me"); t = performance.now() - t;
  assert.ok(t < 150, `hints took ${t} ms`);
  assert.equal(Object.keys(h).length, list.length - 1);
  for (let seed = 1; seed <= 100; seed++) {
    const l = crowd(seed), me = l[seed % l.length];
    for (const [id, size] of Object.entries(R.hints(l, me.id))) {
      const ring = R.circles(l.map((x) => x === me ? { ...x, points: [id, ...x.points.filter((y) => y !== id)] } : x)).circles.find((c) => c.includes(me.id));
      assert.equal(size, ring && ring[(ring.indexOf(me.id) + 1) % ring.length] === id ? ring.length : 0);
    }
  }
});
test("returns: hints follow both branches after a first choice leaves", () => {
  const p = (id, points, anyone = false) => ({ id, at: 1, points, anyone });
  const list = [p("me", ["b"], true), p("a", ["gone", "me"]), p("b", ["a"]), p("c", ["a"]), p("d", ["b"]), p("gone", [])];
  const before = structuredClone(list);
  assert.deepEqual(R.hints(list, "me"), { a: 2, b: 3, c: 3, d: 4, gone: 0 });
  assert.deepEqual(R.hints(list, "missing"), {});
  assert.deepEqual(list, before);
  assert.deepEqual(R.circles(list).circles, [["a", "me", "b"]]);
});
test("returns: a direct swap goes to the first in line even when it opens on a later round", () => {
  const p = (id, points, anyone = false) => ({ id, at: 1, points, anyone });
  const list = [p("c", []), p("b", ["x"]), p("x", ["gone"], true), p("a", []), p("gone", [])];
  assert.equal(R.hints(list, "a").x, 2);
  assert.equal(R.hints(list, "c").x, 0);
  assert.deepEqual(R.circles(list).circles, [["b", "x"]]);
});
test("returns: our twelve make the circles they're meant to", () => {
  assert.equal(STAFF.length, 12);
  assert.equal(new Set(STAFF.map((s) => s.id)).size, 12);
  assert.ok(STAFF.every((s) => s.id.startsWith("s_") && s.at < 12));
  assert.equal(STAFF.filter((s) => s.anyone && !s.points.length).length, 4);
  const me = { id: "m_me", at: 5e12, name: "kale", thing: "a candle", points: [], anyone: false };
  const h = R.hints(everybody([me]), "m_me");
  for (const s of STAFF.filter((x) => x.anyone)) assert.equal(h[s.id], 2, s.id);
  assert.equal(h.s_printer, 6); assert.equal(h.s_cactus, 2); assert.equal(h.s_gavel, 9);
  assert.deepEqual(R.circles(everybody([])).circles, []);
  assert.ok(R.loose(everybody([])).length > 3, "something half finished on the string");
  const last = everybody([{ ...me, id: "m_old", at: 100 }, me]).find((s) => s.id === "s_cactus");
  assert.deepEqual(last.points, ["m_me", "m_old"]);
  const pool = R.pools(data);
  for (const s of STAFF) for (const [k, v] of Object.entries(s.noun)) assert.ok(pool[k].includes(v), `${s.id} ${k} ${v}`);
});
test("returns: everybody's noun is whole, official, and the same every time", () => {
  const pool = R.pools(data);
  for (const b of R.BANNED) assert.ok(!pool.head.includes(b) && !pool.head.includes(b.replace(/-/g, " ")), b);
  assert.equal(pool.head.length, data.images.heads.length - R.BANNED.length);
  assert.deepEqual(R.nounFor(pool, "m_abc123"), R.nounFor(pool, "m_abc123"));
  assert.notDeepEqual(R.nounFor(pool, "m_abc123"), R.nounFor(pool, "m_abc124"));
});
test("returns: where you stand, said plainly", () => {
  const p = (id, at, points = [], anyone = false) => ({ id, at, points, anyone });
  assert.deepEqual(R.story([p("a", 1, ["b"]), p("b", 2, ["a"])], "b"), { state: "circle", circle: ["b", "a"] });
  assert.deepEqual(R.story([p("a", 1, ["b"]), p("b", 2, ["c"]), p("c", 3)], "a"), { state: "open", chain: ["a", "b", "c"] });
  assert.equal(R.story([p("a", 1), p("b", 2)], "a").state, "nothing");
  assert.equal(R.story([p("a", 1, [], true), p("b", 2)], "a").state, "waiting");
  assert.equal(R.story([p("a", 1, ["b"]), p("b", 2, ["c"]), p("c", 3, ["b"])], "a").state, "taken");
});
test("returns: what we take and what we don't", () => {
  for (const [thing, name] of [["a candle", "kale"], ["一套茶杯", "林"], ["a jigsaw, 999 pieces", "o'neil"], ["a mug that says boss", "Zoë"]]) assert.equal(R.check(thing, name).why, "", thing);
  for (const thing of ["ab", "x".repeat(61), "see my.shop.com", "https://x.y", "ask @somebody", "mail me a@b.co", "call 310 555 0142", "0x" + "a1".repeat(20), "tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb", "my seed phrase", "apple brave chair delta eagle fancy grape honey igloo jolly kite lemon", "a $PEPE bag", "a token of thanks", "some crypto"]) assert.ok(R.check(thing, "kale").why, thing);
  for (const name of ["", "x".repeat(25), "@kale", "Collator", "kale.com"]) assert.equal(R.check("a candle", name).field, "name", name);
  assert.doesNotMatch(R.check("@somebody's hat", "kale").why, /!/);
});
test("returns: the note on the loom, written and read back", () => {
  const body = R.words({ thing: "a candle that smells of linen", points: ["s_owl", "m_1a2b3c", "m_9z8y7x"], anyone: true });
  assert.equal(body, "returning: a candle that smells of linen\npoints at: s_owl m_1a2b3c m_9z8y7x\nnot fussy: yes\nhttps://officenoun.xyz/returns/");
  assert.equal(R.words({ thing: "a hat", points: [] }), "returning: a hat\nhttps://officenoun.xyz/returns/");
  const m = (o) => ({ id: "m_aaaa1", at: "2026-12-26T17:00:00.000Z", from: { name: "kale", kind: "human" }, body, ...o });
  assert.deepEqual(R.read([m()]), [{ id: "m_aaaa1", at: Date.parse("2026-12-26T17:00:00Z"), name: "kale", thing: "a candle that smells of linen", points: ["s_owl", "m_1a2b3c", "m_9z8y7x"], anyone: true }]);
  for (const o of [{ hidden: true }, { parent: "m_x" }, { from: { name: "Collator", kind: "robot" } }, { body: "hello" }, { body: "returning: visit evil.com" }, { id: "nope" }]) assert.equal(R.read([m(o)]).length, 0, JSON.stringify(o));
  assert.equal(R.read([m()], ["m_aaaa1"]).length, 0);
  assert.equal(R.read([m({ body: "returning: a hat\npoints at: m_aaaa1 <b> s_owl s_owl s_mug s_fan s_gavel s_mouse s_toaster" })])[0].points.join(), "s_owl,s_mug,s_fan,s_gavel,s_mouse");
});
test("returns: the words for the circle", () => {
  assert.equal(R.circleOf(4), "a circle of four"); assert.equal(R.num(29), "twenty-nine");
  assert.equal(R.tweet(4, "an alarm clock"), "a circle of four at the returns desk. i got an alarm clock.");
  assert.equal(R.tweet(2, "a scarf. it's paper."), "a circle of two at the returns desk. i got a scarf. it's paper.");
  assert.equal(new URL(R.composeUrl(4, "a & b")).searchParams.get("url"), R.HOME);
  assert.deepEqual([...R.swapped([{ circles: [[{ id: "s_owl" }, { id: "m_abcd" }]] }])], ["m_abcd"]);
});
test("returns: the pretend forty are the fixture, and they hang together", () => {
  assert.equal(read("../public/returns/pretend.json"), read("./fixtures/returns.json"));
  const list = JSON.parse(read("./fixtures/returns.json"));
  assert.equal(list.length, 40);
  const ids = new Set([...STAFF, ...list].map((x) => x.id));
  for (const v of list) { assert.equal(R.check(v.thing, v.name).why, "", v.thing); assert.ok(v.points.every((x) => ids.has(x)), v.id); }
});

test("returns: closing time adds the day once, and what swapped is off the shelf", async () => {
  const { close, closing, officialPools, baked } = await import("../scripts/returns.mjs");
  assert.equal(new Date(closing("2026-12-26")).toISOString(), "2026-12-27T02:00:00.000Z");
  const pool = await officialPools(), v = JSON.parse(read("./fixtures/returns.json")).map((x) => ({ ...x, at: Date.parse(x.at) }));
  const one = close({ days: [] }, "2026-12-26", v, pool);
  assert.ok(one.added);
  const d = one.data.days[0];
  assert.deepEqual(d.circlesOf, d.circles.map((c) => c.length)); assert.equal(d.handedIn, 40);
  assert.ok(d.circles.flat().every((x) => x.name && x.thing && x.gets && x.noun.head));
  for (const c of d.circles) c.forEach((x, i) => assert.equal(x.gets, c[(i + 1) % c.length].thing));
  assert.deepEqual(close(one.data, "2026-12-26", v, pool), { data: one.data, added: false });
  const two = close(one.data, "2026-12-27", v, pool), before = R.swapped(one.data.days);
  assert.ok(two.data.days[1].circles.flat().every((x) => !before.has(x.id)));
  assert.equal(two.data.days[1].handedIn, 40 - before.size);
  assert.equal(close({ days: [] }, "2026-12-26", [{ ...v[0], at: closing("2026-12-26") + 1 }], pool).data.days[0].handedIn, 0, "after six is tomorrow");
  assert.throws(() => close({ days: [] }, "2026-12-25", v, pool));
  assert.equal(baked().match(/<li/g).length, 12);
});
test("returns: the command closes from a file and is safe to run twice", async () => {
  const { execFileSync } = await import("node:child_process"), { mkdtempSync, writeFileSync } = await import("node:fs"), { tmpdir } = await import("node:os"), { fileURLToPath } = await import("node:url");
  const file = mkdtempSync(tmpdir() + "/returns-") + "/returns.json", at = (p) => fileURLToPath(new URL(p, import.meta.url));
  writeFileSync(file, '{"days":[]}');
  const go = () => execFileSync(process.execPath, [at("../scripts/returns.mjs"), "--close", "2026-12-26", "--from", at("./fixtures/returns.json"), "--data", file]).toString();
  assert.match(go(), /closed 2026-12-26/); const once = readFileSync(file, "utf8");
  assert.match(go(), /nothing changed/); assert.equal(readFileSync(file, "utf8"), once);
});
test("returns: what's kept survives a full room, takes edits, and lets go of what's taken back", async () => {
  const { keep, close, officialPools } = await import("../scripts/returns.mjs"), { execFileSync } = await import("node:child_process"), { mkdtempSync, writeFileSync } = await import("node:fs"), { tmpdir } = await import("node:os"), { fileURLToPath } = await import("node:url");
  const line = (id, thing, at = "2026-12-26T17:00:00.000Z") => ({ id, at, from: { name: "kale", kind: "human" }, body: R.words({ thing, points: [] }) });
  const room = (messages, hidden = []) => ({ messages, ops: hidden.map((id) => ({ op: "hide", id })) });
  const one = keep({ days: [] }, room([line("m_aaaa1", "a candle"), line("m_bbbb1", "a hat")]));
  assert.equal(one.added, 2); assert.ok(one.changed);
  assert.equal(keep(one.data, room([line("m_aaaa1", "a candle"), line("m_bbbb1", "a hat")])).changed, false, "safe to run again");
  /* the first line has dropped off the end of the room, the second was changed, and there's a new one */
  const later = room([line("m_bbbb1", "a better hat"), line("m_cccc1", "a mug")]);
  assert.deepEqual(keep(one.data, later).data.kept.map((v) => v.thing), ["a candle", "a better hat", "a mug"]);
  assert.deepEqual(R.merge(one.data.kept, later).map((v) => v.id), ["m_aaaa1", "m_bbbb1", "m_cccc1"], "the page shows both, once each");
  assert.deepEqual(keep(one.data, room([], ["m_aaaa1"])).data.kept.map((v) => v.id), ["m_bbbb1"], "taken back");
  assert.deepEqual(R.merge(one.data.kept, {}, ["m_bbbb1"]).map((v) => v.id), ["m_aaaa1"], "taken down");
  assert.equal(close(one.data, "2026-12-26", one.data.kept, await officialPools()).data.kept.length, 2, "closing doesn't drop them");
  const dir = mkdtempSync(tmpdir() + "/keep-"), file = dir + "/returns.json", from = dir + "/room.json", script = fileURLToPath(new URL("../scripts/returns.mjs", import.meta.url));
  writeFileSync(file, '{"days":[]}'); writeFileSync(from, JSON.stringify(room([line("m_aaaa1", "a candle")])));
  const go = (...a) => execFileSync(process.execPath, [script, ...a, "--from", from, "--data", file]).toString();
  assert.match(go("--keep"), /kept: 1 new/); assert.match(go("--keep"), /nothing new/);
  writeFileSync(from, JSON.stringify(room([])));
  assert.match(go("--close", "2026-12-26"), /closed/); assert.equal(JSON.parse(readFileSync(file, "utf8")).days[0].handedIn, 1, "gone from the room, still counted at closing");
});
test("returns: the page keeps its promises", () => {
  const html = read("../public/returns/index.html"), js = read("../public/returns/desk.js"), words = html + read("../public/returns/staff.js") + read("../public/returns/art.js");
  for (const s of ["the returns desk.", "you got something you don't want. so did everybody.", "nobody posts anything to anybody. it's pretend.", "Shapley and Scarf", "1974"]) assert.ok(html.includes(s), s);
  assert.doesNotMatch(words, /\u2014|\b(coins?|tokens?|prices?|wallet|tez|invest|buy|sell)\b/i);
  assert.doesNotMatch(js, /insertAdjacentHTML|outerHTML|document\.write/);
  assert.equal(js.match(/\.innerHTML = /g).length, 4, "only our own drawings go in as markup");
  assert.match(js, /p\.innerHTML = art\.svg/); assert.match(js, /f\.innerHTML = x\.art\.svg/); assert.match(js, /\$\("clerk"\)\.innerHTML = nounSvg/);
});
test("returns: registered where the others are, and past swaps are words", async () => {
  assert.match(read("../src/index.template.html"), /\/returns\/">the returns desk/); assert.match(read("../scripts/discovery.mjs"), /absolute\("returns\/"\)/);
  assert.match(read("../scripts/build.mjs"), /await buildReturns/);
  const { bakedDays } = await import("../scripts/returns.mjs"), { statSync } = await import("node:fs");
  assert.match(bakedDays([{ day: "2026-12-26", circles: [[{ name: "<b>", gets: "a hat." }]] }]), /&lt;b&gt; got a hat\./);
  assert.ok(statSync(new URL("../public/returns/card.jpg", import.meta.url)).size < 250_000);
});
/* a canvas that only remembers where the Nouns' pixels went */
function pad(dpr = 1) {
  let m = { a: dpr, d: dpr, e: 0, f: 0 }, raw = false; const stack = [], pixels = [];
  const ctx = new Proxy({
    getTransform: () => ({ ...m }), save: () => stack.push([{ ...m }, raw]), restore: () => { [m, raw] = stack.pop(); },
    setTransform: (a, b, c, d, e, f) => { m = { a, d, e, f }; raw = stack.length > 0 && a === 1 && d === 1 && !e && !f; },
    translate: (x, y) => { m.e += x * m.a; m.f += y * m.d; }, scale: (x, y) => { m.a *= x; m.d *= y; },
    measureText: (s) => ({ width: [...s].length * 12 }),
    fillRect(x, y, w, h) { if (raw) pixels.push([x, y, w, h]); }
  }, { get: (t, k) => k in t ? t[k] : () => {}, set: () => true });
  return { ctx, pixels };
}
test("returns: a Noun is only ever drawn on whole pixels, at a whole scale", async () => {
  globalThis.window = { OfficeStaffData: data, devicePixelRatio: 1 };
  const A = await import("../public/returns/art.js"), pool = R.pools(data);
  const whole = (pixels, what) => {
    assert.ok(pixels.length > 100, what);
    for (const [x, y, w, h] of pixels) assert.ok([x, y, w, h].every(Number.isInteger) && h >= 1 && w % h === 0, `${what}: ${[x, y, w, h]}`);
  };
  const members = (n, long) => Array.from({ length: n }, (_, i) => ({ noun: R.nounFor(pool, "m_" + i), name: long ? "bartholomew-fitzwilliam" : "kale", thing: long ? "an extremely long novelty draught excluder, sausage dog" : "a candle" }));
  for (const n of [2, 3, 4, 5, 6, 7, 8, 9, 20]) for (const long of [false, true]) {
    const p = pad(), canvas = { getContext: () => p.ctx };
    A.picture(canvas, members(n, long), n);
    whole(p.pixels, `picture of ${n}`);
    assert.ok(p.pixels.every(([, y, , h]) => y >= 0 && y + h <= 1010), `picture of ${n} stays above the words`);
  }
  for (const dpr of [1, 1.5, 2, 2.625, 3]) {
    const p = pad(dpr); window.devicePixelRatio = dpr;
    A.ringCanvas({ getContext: () => p.ctx, style: {} }, members(5), 343);
    whole(p.pixels, `ring at ${dpr}x`);
  }
  window.devicePixelRatio = 1;
  for (const [width, most] of [[210, 12], [328, 20], [358, 20], [820, 20]]) for (let n = 2; n <= most; n++) {
    const words = most !== 12 && n <= (width < 560 ? 6 : 8), canvas = { getContext: () => pad().ctx, style: {} };
    A.ringCanvas(canvas, members(n, false), width, { words });
    assert.ok(canvas.height < 1100, `ring of ${n} at ${width} is ${canvas.height} tall`);
  }
  delete globalThis.window;
  assert.doesNotMatch(read("../public/returns/art.js"), /ctx\.scale\(/);
});
