import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile, stat } from "node:fs/promises";
const at = (p) => new URL("../public/" + p, import.meta.url), read = (p) => readFile(at(p), "utf8");
const html = await read("stable/index.html"), css = await read("stable/stable.css"), js = await read("stable/stable.js"), horses = await read("track/horses.js"), race = await read("track/race.js");
const track = (() => { const box = vm.createContext({ window: {} }); vm.runInContext(horses, box); vm.runInContext(race, box); return box.window; })(), H = track.HORSES, R = track.RACE;

// a page that isn't one: enough of a browser for the stable to stand up in, with a clock we hold
function barn(ms, { reduce = false } = {}) {
  let now = ms, frame = null, perf = 0; const log = [];
  const pen = () => new Proxy({ canvas: {} }, { get: (o, k) => (k in o ? o[k] : /Gradient$/.test(k) ? () => ({ addColorStop: (p, c) => assert.doesNotMatch(String(c), /NaN|undefined/) }) : (...a) => { for (const x of a) assert.ok(typeof x !== "number" || Number.isFinite(x), `${k}(${a})`); if (k === "drawImage") log.push("drawImage"); }), set: (o, k, v) => { assert.doesNotMatch(String(v), /NaN|undefined/, `${k} = ${v}`); o[k] = v; return true; } });
  const el = (tag, more = {}) => { const on = {}, set = new Set(), kids = []; let text = ""; const e = { tag, hidden: false, dataset: {}, attrs: {}, width: 0, height: 0, clientWidth: 700, style: {}, kids, on,
    classList: { add: (c) => set.add(c), remove: (c) => set.delete(c), toggle: (c, y) => (y ? set.add(c) : set.delete(c)), contains: (c) => set.has(c) }, set className(c) { set.clear(); set.add(c); }, get className() { return [...set].join(" "); },
    get textContent() { return text + kids.map((k) => (typeof k === "string" ? k : k.textContent)).join(""); }, set textContent(t) { text = t; kids.length = 0; }, append: (...k) => kids.push(...k), getContext: () => (e.pen ||= pen()),
    setAttribute: (k, v) => { e.attrs[k] = v; }, getAttribute: (k) => e.attrs[k] ?? null, addEventListener: (k, f) => { (on[k] ||= []).push(f); }, focus() {}, getBoundingClientRect: () => ({ top: 20 }), scrollIntoView() {}, querySelector: () => null, ...more }; return e; };
  const ids = Object.fromEntries(["yard", "walk", "sound", "still", "back", "say", "news", "yard-name", "yard-from", "yard-line", "yard-habit"].map((k) => [k, el("div")])); ids.yard.hidden = ids.news.hidden = true;
  const stalls = H.map((h, i) => { const canvas = el("canvas"), door = el("button"), plate = el("span"); door.dataset.horse = String(i); plate.querySelector = (q) => plate.kids.find((k) => k.className === q.slice(1)) || null; return el("li", { door, plate, querySelector: (q) => (q === ".stall-canvas" ? canvas : q === ".door" ? door : q === ".plate" ? plate : null) }); });
  const box = vm.createContext({ performance: { now: () => perf }, requestAnimationFrame: (f) => { frame = f; return 1; }, setInterval: () => 1, clearInterval() {}, Image: class { addEventListener() {} set src(x) { this.is = x; } },
    document: { getElementById: (k) => ids[k], querySelectorAll: () => stalls, createElement: (t) => el(t), addEventListener() {}, hidden: false } });
  box.window = Object.assign(box, { innerHeight: 900, matchMedia: () => ({ matches: reduce, addEventListener() {} }) });
  vm.runInContext("Date.now = () => __now()", Object.assign(box, { __now: () => now })); for (const src of [horses, race, js]) vm.runInContext(src, box);
  const go = (to) => { const step = to - now; now = to; perf += Math.max(40, step); const f = frame; frame = null; f?.(perf); };
  return { ids, stalls, go, tap: (i) => stalls[i].door.on.click.forEach((f) => f({})), log, says: () => (ids.news.hidden ? null : ids.news.textContent), label: (i) => stalls[i].door.attrs["aria-label"], away: () => stalls.map((s, i) => [i, s.door.attrs["aria-label"]]).filter(([, l]) => /At the track/.test(l)).map(([i]) => i) };
}
const sorted = (a) => [...a].sort((x, y) => x - y);

test("twelve stalls, with the same names, colors and lines as the track", () => {
  assert.equal((html.match(/<li class="stall"/g) || []).length, 12);
  H.forEach((h, i) => { const stall = html.split('<li class="stall"')[i + 1]; assert.ok(stall.includes(`data-id="${i}"`) && stall.includes(`--b:${h.body};--d:${h.dark}`) && stall.includes(`<b>${h.name}</b>`) && stall.includes(h.line), h.name); if (h.from) assert.ok(stall.includes(`<span class="from">${h.from}</span>`)); });
});
test("it's the real card: the eight that run are out while the race is on, and the four that rest are in", () => {
  for (const n of [1, 9, 50]) { const b = barn(R.start(n)), { runs, rests } = R.field(n);
    for (const [s, out] of [[2, []], [60, []], [87, []], [100, runs], [150, runs], [189, runs], [201, []], [240, []], [299, []]]) { b.go(R.start(n) + s * 1000); assert.deepEqual(sorted(b.away()), sorted(out), `race ${n}, ${s} seconds in`); }
    assert.ok(rests.every((i) => !/At the track/.test(b.label(i)))); }
});
test("it says when they run, where they are, and that they're back", () => {
  const b = barn(R.start(9)), at = (s) => { b.go(R.start(9) + s * 1000); return b.says(); };
  assert.equal(at(1), "Eight of them run in two minutes."); assert.equal(at(50), "Eight of them run in a minute."); assert.equal(at(80), "Eight of them run in less than a minute.");
  assert.equal(at(99), "Eight of them are at the track. Back in a minute and a half."); assert.equal(at(140), "Eight of them are at the track. Back in a minute."); assert.equal(at(180), "Eight of them are at the track. Back any second now.");
  const link = b.ids.news.kids[0]; assert.equal(link.href, "/track/"); assert.equal(at(205), "The eight that ran are back. Give them a minute."); assert.equal(at(260), "Eight of them run in three minutes.");
});
test("one that's at the track can't be walked. one that's out with you stays with you, and misses that race", () => {
  const n = 9, [a, z] = R.field(n).runs, b = barn(R.start(n) + 120e3); b.go(R.start(n) + 121e3); b.tap(a); assert.equal(b.ids.yard.hidden, true); assert.match(b.says(), new RegExp(`^${H[a].name} is at the track\\. Back in`));
  b.go(R.start(n) + 127e3); assert.match(b.says(), /^Eight of them are/);
  const c = barn(R.start(n) + 40e3); c.go(R.start(n) + 41e3); c.tap(z); assert.equal(c.ids.yard.hidden, false); assert.equal(c.ids["yard-name"].textContent, H[z].name); assert.match(c.label(z), /Out for a walk/);
  c.go(R.start(n) + 130e3); assert.ok(!c.away().includes(z)); assert.equal(c.away().length, 7); c.ids.back.on.click[0]({}); c.go(R.start(n) + 131e3); assert.ok(!c.away().includes(z), "it doesn't vanish when you put it back"); assert.equal(c.ids.yard.hidden, true);
});
test("hold still means everybody's in and nothing moves", () => {
  const b = barn(R.start(9) + 130e3, { reduce: true }); assert.equal(b.away().length, 0); assert.equal(b.says(), null); assert.equal(b.ids.still.attrs["aria-pressed"], "true");
});
test("every second of a race draws, and nobody's breathing jumps when they get back", () => {
  const b = barn(R.start(3)); b.tap(R.field(3).rests[0]); for (let s = 1; s < 300; s += 1) b.go(R.start(3) + s * 1000);
  assert.match(js, /const bCycle = .*EXTRA \* \(2 \* u - u \* u\)/); const EXTRA = Number(js.match(/EXTRA = (\d+)/)[1]); assert.ok(Number.isInteger(EXTRA) && EXTRA > 0, "a whole number of breaths, so it lines up at the end");
});
test("the moon's tonight's", () => {
  const phase = vm.runInNewContext(`(${js.match(/const moonPhase = (\(ms\) => \{.*\});/)[1]})`), near = (p, want) => Math.min(Math.abs(p - want), 1 - Math.abs(p - want)) < .03;
  assert.ok(near(phase(Date.UTC(2026, 11, 24, 1, 28)), .5), "full on the night of december 23 in el segundo"); assert.ok(near(phase(Date.UTC(2027, 0, 7, 20, 24)), 0), "new on january 7"); assert.ok(near(phase(Date.UTC(2026, 7, 12, 17, 37)), 0), "new on august 12, when there was an eclipse"); assert.match(html, /The moon’s tonight’s\./);
});
test("no coin, no betting, and it doesn't ask anybody else's computer for anything", () => {
  for (const [name, src] of Object.entries({ html, js, css })) { assert.doesNotMatch(src, /8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu|\$OFFICENOUN|pump\.fun|solana/i, name); assert.doesNotMatch(src, /fetch\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage|document\.cookie|drand/, name); }
  assert.match(html, /No betting, no coin, nothing to win\./); assert.doesNotMatch(html.replace("No betting, no coin", ""), /\bbet|\bcoin|\bodds\b|\bbuy\b/i);
  for (const [, src] of html.matchAll(/(?:src|href)="([^"]+)"/g)) assert.ok(/^(#|\/|\.\.\/track\/|stable\.)/.test(src), src); for (const [, u] of css.matchAll(/url\(([^)]+)\)/g)) assert.match(u, /^\.\.\/lights\/jost-/);
  assert.ok(!/new AC\(\)/.test(js.slice(0, js.indexOf("function startSound")))); assert.match(js, /soundBtn\.addEventListener\("click"/); assert.match(html, />Sound’s off</);
});
test("it can be found, and it's got a picture for when somebody shares it", async () => {
  assert.match(await read("links/index.html"), /href="\.\.\/stable\/"/); assert.match(await read("track/index.html"), /href="\/stable\/"/); const s = await stat(at("stable/card.jpg")); assert.ok(s.size > 20e3 && s.size < 500e3); assert.match(html, /og:image" content="https:\/\/officenoun\.xyz\/stable\/card\.jpg"/); assert.match(html, /og:image:alt" content="[^"]{40,}"/);
});
