import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { createHash } from "node:crypto";
import { readdir, readFile, stat } from "node:fs/promises";
const at = (p) => new URL("../public/track/" + p, import.meta.url), read = (p) => readFile(at(p), "utf8"), FILES = ["horses", "race", "calls", "track"];
const src = Object.fromEntries(await Promise.all([...FILES, "page"].map(async (f) => [f, await read(f + ".js")]))), html = await read("index.html"), css = await read("track.css");
const open = (more = {}) => { const box = vm.createContext({ window: {}, Intl, URL, ...more }); for (const f of FILES) vm.runInContext(src[f], box); return box.window; };
const { RACE: R, CALLS: C, TRACK: T, HORSES: H, HORSE_MAPS: M } = open(), number = (k) => createHash("sha256").update("a made-up number " + k).digest("hex"), plain = (x) => JSON.parse(JSON.stringify(x));

test("the clock says which race it is, and it's the same for everybody", () => {
  const two = Date.UTC(2026, 11, 24, 22, 0, 0); assert.equal(R.EPOCH, two);
  assert.equal(T.raceNumber(two), 1); assert.equal(T.raceNumber(two + 299999), 1); assert.equal(T.raceNumber(two + 300000), 2); assert.equal(T.raceNumber(two + 288 * 300000), 289); assert.equal(T.raceNumber(two - 1), 0);
  const scene = (t, n = 9) => T.at(R.start(n) + t * 1000, { [n]: number(1) }).scene; assert.deepEqual([0, 69, 71, 99, 101, 114, 120].map((t) => scene(t)), ["card", "card", "parade", "parade", "ground", "ground", "ground"]); assert.equal(scene(150), "wide"); assert.equal(scene(172), "ground"); assert.equal(scene(299), "five");
  for (const [t, left] of [[0, 115], [114, 1], [116, 299], [299, 116]]) assert.equal(Math.round(T.at(R.start(4) + t * 1000).next), left); const early = T.at(two - 3600e3); assert.equal(early.n, 1); assert.equal(early.scene, "card"); assert.equal(Math.round(early.next), 3715);
  assert.equal(C.clock(two), "2:00 pm"); assert.deepEqual([T.W, T.H], [1280, 720]);
});
test("the number's the first one drand puts out at or after 113 seconds, and that's before the off", () => {
  for (const n of [1, 2, 77, 4000]) { const secs = R.start(n) / 1000 + 113, r = R.round(n); assert.equal(r, Math.ceil((secs - 1692803367) / 3) + 1); assert.ok(R.roundTime(r) >= secs * 1000 && R.roundTime(r - 1) < secs * 1000 && R.roundTime(r) < R.start(n) + 115000); }
  assert.equal(R.round(1), 35115450); assert.equal(R.round(2), 35115550);
});
test("eight run and four rest. everybody runs two in three, and true copper's in race 1", () => {
  assert.equal(H.length, 12); assert.equal(H[0].name, "true copper"); assert.ok(R.field(1).runs.includes(0));
  for (let b = 0; b < 200; b++) { const seen = Array(12).fill(0); for (const n of [1, 2, 3]) { const { runs, rests } = R.field(b * 3 + n); assert.equal(new Set([...runs, ...rests]).size, 12); assert.equal(runs.length, 8); for (const h of runs) seen[h]++; } assert.deepEqual(seen, Array(12).fill(2)); }
});
test("the same number gives the same race, on any machine, and another number doesn't", () => {
  const again = open(), look = (w, n, hex) => plain([310, 520].map((x) => x / 4 + 60).concat(118, 150, 190, 250).map((t) => w.TRACK.at(w.RACE.start(n) + t * 1000, { [n]: hex })));
  for (let n = 1; n < 12; n++) { assert.deepEqual(look({ TRACK: T, RACE: R }, n, number(n)), look(again, n, number(n))); assert.deepEqual([...R.run(n, number(n)).T], [...again.RACE.run(n, number(n)).T]); }
  assert.notDeepEqual([...R.run(5, number(1)).T], [...R.run(5, number(2)).T]); assert.notDeepEqual([...R.run(5, number(1)).T], [...R.run(6, number(1)).T]);
  assert.doesNotMatch(src.race, /Math\.(random|sin|cos|tan|pow|exp|log|sqrt|hypot)|\*\*|Date\.now/); for (const f of FILES) assert.doesNotMatch(src[f], /Math\.random|Date\.now|performance\.|new Date\(\)/, f);
});
test("2,000 numbers: nobody's got a better chance than anybody else, and they're always home in time", () => {
  const first = Array(12).fill(0), stall = Array(8).fill(0); let tight = 0;
  for (let n = 1; n <= 2000; n++) { const x = R.run(n, number("fair" + n)), t = R.after(x); assert.ok(x.first > 60 && x.first < 78, `race ${n} took ${x.first}`); assert.ok(x.last < 80 && t.photo + 10 === t.board && t.five < 260); first[R.field(n).runs[x.order[0]]]++; stall[x.order[0]]++; if (x.T[x.order[1]] - x.T[x.order[0]] < .05) tight++; for (let k = 1; k < 8; k++) assert.ok(x.T[x.order[k]] >= x.T[x.order[k - 1]]); }
  for (const k of first) assert.ok(k > 167 - 55 && k < 167 + 55, `firsts: ${first}`); for (const k of stall) assert.ok(k > 250 - 65 && k < 250 + 65, `stalls: ${stall}`); assert.ok(tight > 60, "some of them ought to be close");
});
test("nobody goes backwards, with a number, without one, or when it turns up late", () => {
  for (let n = 1; n <= 60; n++) for (const x of [R.run(n, number(n)), R.loose(n)]) for (let i = 0; i < 8; i++) for (let t = 0, was = 0; t < 100; t += .1) { const p = x.pos(i, t); assert.ok(p >= was - 1e-9, `race ${n}, stall ${i + 1}, ${t}`); was = p; }
  for (const late of [118, 124, 140, 160, 166]) for (let n = 1; n < 9; n++) { const seen = R.start(n) + late * 1000; let was = null; for (let t = 116; t < 184; t += .05) { const ms = R.start(n) + t * 1000, now = T.at(ms, ms < seen ? {} : { [n]: { hex: number(n), seen } }).horses.map((h) => h.x); if (was) now.forEach((x, i) => assert.ok(x > was[i] - .01 && x - was[i] < 55, `late by ${late - 115}, race ${n}, at ${t}`)); was = now; } }
});
test("nobody can tell who's first before the number's out, and that includes us", () => {
  for (let n = 1; n < 40; n++) for (const t of [0, 30, 64, 80, 104, 112, 113.9]) { const ms = R.start(n) + t * 1000; assert.deepEqual(plain({ ...T.at(ms, { [n]: number(n) }), then: 0, first: 0 }), plain({ ...T.at(ms, {}), then: 0, first: 0 })); }
  const ask = (t) => T.at(R.start(3) + t * 1000, { 3: number(3) }); assert.equal(ask(113.9).hex, null); assert.equal(ask(114).hex, number(3)); assert.equal(ask(130).result, undefined); assert.equal(ask(230).result.order.length, 8);
});
test("no number, nobody first. it says so, and it doesn't make one up", () => {
  for (const bad of [undefined, null, "", "abc", number(1).slice(1), number(1).toUpperCase() + "!", { hex: "nope", seen: 1 }]) { const s = T.at(R.start(6) + 200e3, { 6: bad }); assert.equal(s.scene, "nobody"); assert.equal(s.known, false); assert.equal(s.result, undefined); }
  assert.ok(C.script(6, null).some((l) => l.text === "we couldn’t get the number, so nobody won that one.")); assert.deepEqual([...new Set(T.at(R.start(6) + 184.7e3, {}).horses.map((h) => Math.round(h.x)))].length, 1);
  assert.equal(T.at(R.start(6) + 270e3, { 5: number(5) }).five[0].id, null); assert.notEqual(T.at(R.start(6) + 270e3, { 5: number(5) }).five[1].id, null); assert.equal(T.at(R.start(1) + 270e3, {}).five[1], null);
});
test("nothing's said twice in one race, there's plenty to say, and none of it's about money", () => {
  const all = [...Object.values(C.SAY).flat().map((l) => (typeof l === "string" ? l : l[0])), ...C.OWN.flatMap((o) => [...o.in, o.lead, o.back, o.up, ...o.first])]; assert.equal(new Set(all).size, all.length); assert.ok(all.length > 200);
  for (let n = 1; n <= 700; n++) for (const hex of [number("said" + n), null]) { const s = C.script(n, hex), t = s.map((l) => l.text); assert.equal(new Set(t).size, t.length, `race ${n}`); s.forEach((l, i) => { assert.ok(!i || l.t >= s[i - 1].t); assert.ok(l.text.length < 112 && !/undefined|NaN|[{}]/.test(l.text), l.text); assert.doesNotMatch(l.text, /bet|odds|win big|\bwin\b|\bbuy\b|price|!|—|–|'/i, l.text); assert.ok(l.who.every((id) => R.field(n).runs.includes(id)), l.text); }); }
});
test("what's said is what's happening", () => {
  for (let n = 1; n <= 250; n++) { const hex = number("true" + n), x = R.run(n, hex), runs = R.field(n).runs; for (const l of C.script(n, hex)) { const now = [0, 1, 2, 3, 4, 5, 6, 7].sort((a, b) => x.pos(b, l.t - 114.2) - x.pos(a, l.t - 114.2) || a - b).map((i) => H[runs[i]].name); if (["early", "bend", "far", "half", "turn", "home"].includes(l.kind) && /leads|in front|, and it’s |^halfway around|out first|got the best/.test(l.text) && !l.text.startsWith("eight")) assert.ok(l.text.includes(now[0]), `${l.text} / ${now[0]}`); if (/^\S.* last[.,]/.test(l.text) && l.kind === "any") assert.ok(l.text.includes(now[7]), `${l.text} / ${now[7]}`); if (l.kind === "line" && l.who.length) assert.equal(H[l.who[0]].name, H[runs[x.order[0]]].name); } }
});
test("every bit of it draws, at every hour, with a number and without", () => {
  const said = [], pen = () => new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === "measureText" ? (t) => ({ width: String(t).length * 12 }) : (...a) => { if (k === "fillText") said.push(a[0]); for (const v of a) if (typeof v === "number") assert.ok(Number.isFinite(v), `${String(k)}(${a})`); }), set: (o, k, v) => ((o[k] = v), true) });
  const w = open({ document: { createElement: () => ({ getContext: pen }) } }), c = pen(), seen = new Set(); for (let k = 0; k < 24; k++) for (const hex of [number(k), null]) for (let t = 0; t < 300; t += 12.35) { const n = 5 + k * 12, s = w.TRACK.at(R.start(n) + t * 1000, { [n]: hex, [n - 1]: number(7) }); w.TRACK.draw(c, s); seen.add(s.scene); } w.TRACK.draw(c, w.TRACK.at(R.EPOCH - 5e6, {}));
  assert.deepEqual([...seen].sort(), ["card", "five", "ground", "nobody", "parade", "photo", "result", "wide"]); assert.ok(said.length > 5000 && said.every((t) => !/undefined|NaN/.test(t)));
  const { up, down } = T.sunTimes(Date.UTC(2026, 11, 24, 20)); assert.ok(Math.abs(up - 414) < 3 && Math.abs(down - 1009) < 3, `the sun's up at ${up} and down at ${down}`);
});
test("the horses are drawn from maps, and a gallop's got eight pictures in it", () => {
  assert.deepEqual([M.run.length, M.walk.length, M.stand.length], [8, 6, 1]); for (const f of [...M.run, ...M.walk, ...M.stand]) { const rows = f.map.split("\n").slice(1); assert.equal(rows.length, 34); assert.ok(rows.every((r) => r.length <= 56 && /^[.bdsmhe]*$/.test(r))); assert.equal(f.map.split("e").length, 2); } assert.equal(new Set(M.run.map((f) => f.map)).size, 8);
});
test("the page says what it is, and what it isn't", () => {
  assert.match(html, /<h1>The track<\/h1>/); assert.match(html, /No betting\. There’s nothing to win and nothing to pay\./); assert.match(html, /that includes us/); assert.match(html, /Not affiliated with Nouns DAO\./); assert.match(html, /<noscript>/);
  assert.equal(html.split("The address on the scoreboard is our memecoin’s. We made it, we hold some, and it doesn’t do anything here.").length, 2); assert.doesNotMatch(html + css + src.page, /[1-9A-HJ-NP-Za-km-z]{43,44}(?![\w+/=])|pump\.fun|dexscreener|\$[A-Z]{3,}/); assert.equal(Object.values(src).join("").split("8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu").length, 2);
  const twelve = [...html.matchAll(/data-horse="(\d+)"[^>]*aria-label="[^"]{30,}"><\/canvas><h3>([^<]+)<\/h3><p class="hue">([^<]+)<\/p><p>([^<]+)<\/p>/g)].map((m) => m.slice(1)); assert.deepEqual(twelve, plain(H.map((h, i) => [String(i), h.name, h.hue, h.line])));
  const plates = html.match(/<ul id="plates">([\s\S]*?)<\/ul>/)[1]; assert.equal(plates.split("<li>").length, 20); assert.match(plates, /<b>thousand oaks sun<\/b><span>mhoydich<\/span>/); assert.match(plates, /<b>true copper<\/b><span>el segundo team racing<\/span>/); assert.doesNotMatch(html.replace(/<style>.*?<\/style>/g, "").replace(/<[^>]+>/g, ""), /'|—|!(?!doctype)/);
});
test("words are only ever words, nothing's kept, and the only thing it asks for is the number and the time", () => {
  const js = Object.values(src).join("\n"); assert.doesNotMatch(js, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|sendBeacon|cookie|XMLHttpRequest|WebSocket|localStorage|sessionStorage|indexedDB|geolocation/);
  assert.deepEqual([...js.matchAll(/https?:\/\/[^"`\s]+/g)].map((m) => m[0]), ["https://api.drand.sh", "https://api2.drand.sh", "https://api3.drand.sh", "https://drand.cloudflare.com"]); assert.equal(js.split("fetch(").length, 3); assert.match(src.page, /credentials: "omit"/); assert.match(src.page, /prefers-reduced-motion/);
  assert.doesNotMatch(html, /<script(?! src="[a-z]+\.js" defer>)/); assert.doesNotMatch(css, /https?:/);
});
test("it's on the links page, and it's light", async () => {
  assert.match(await readFile(new URL("../public/links/index.html", import.meta.url), "utf8"), /href="\.\.\/track\/"/); let all = 0; for (const f of await readdir(at("."))) { const z = (await stat(at(f))).size; if (f === "card.jpg") assert.ok(z > 2e4 && z < 3e5, `card.jpg is ${z}`); else all += z; } for (const f of ["500", "700"]) all += (await stat(new URL(`../public/lights/jost-latin-${f}-normal.woff2`, import.meta.url))).size; assert.ok(all < 4e5, `it's ${all}`);
});
test("new year's day has two heats of its own, with sixteen different horses, and no tickets", async () => {
  const box = vm.createContext({ window: {}, Intl, URL }), guests = await read("guests.js"); for (const s of [src.horses, guests, src.race]) vm.runInContext(s, box); const w = box.window, D = w.DAY_RACES, pst = (n) => new Date(w.RACE.start(n)).toISOString();
  assert.equal(pst(2317), "2027-01-01T23:00:00.000Z"); assert.equal(pst(2329), "2027-01-02T00:00:00.000Z"); const all = [...D[2317].runs, ...D[2329].runs]; assert.equal(new Set(all).size, 16); assert.equal(pst(2338), "2027-01-02T00:45:00.000Z"); assert.equal(new Set(D[2338].runs).size, 8); assert.equal(D[2338].runs.filter((h) => D[2317].runs.includes(h)).length, 4); assert.ok(D[2338].runs.every((h) => all.includes(h))); assert.ok(all.every((h) => w.HORSES[h].guest));
  for (const n of Object.keys(D)) { assert.ok(!w.GUEST_RACES[n]); assert.deepEqual(plain(w.RACE.field(Number(n)).runs), plain(D[n].runs)); assert.equal(w.RACE.field(Number(n)).rests.length, 12); }
  for (const n of [2316, 2318, 2328, 2330]) assert.deepEqual(plain(w.RACE.field(n)), plain(R.field(n)));
});
test("a guest race has the horses people brought, ours keep the other stalls warm, and nothing else changes", async () => {
  const box = vm.createContext({ window: {}, Intl, URL }), guests = await read("guests.js"); for (const s of [src.horses, guests, src.race, src.calls, src.track]) vm.runInContext(s, box); const w = box.window, G = w.GUEST_RACES;
  assert.equal(w.CALLS.clock(w.RACE.start(877) + 120000), "3:02 pm"); assert.equal(new Date(w.RACE.start(877)).toISOString(), "2026-12-27T23:00:00.000Z");
  for (const [n, g] of Object.entries(G)) { const { runs, rests } = w.RACE.field(Number(n)); assert.equal(new Set(runs).size, 8); assert.ok(runs.every((h) => w.HORSES[h])); assert.ok(rests.length >= 4 && rests.every((h) => h < 12 && !runs.includes(h))); assert.ok(g.name); }
  for (const n of [1, 2, 876, 878, 5000]) assert.deepEqual(plain(w.RACE.field(n)), plain(R.field(n)));
  for (const h of w.HORSES.slice(12)) { assert.match(h.body + h.dark, /^(#[0-9a-f]{6}){2}$/); assert.ok(h.name.length <= 24 && Number.isInteger(h.rider) && h.rider >= 0 && h.rider < 59 && h.from && h.line); assert.equal(h.say.in.length, 3); assert.equal(h.say.first.length, 2); assert.match(html, new RegExp(`<b>${h.name}</b><span>${h.from}</span>`)); }
  let won = 0; for (let k = 0; k < 800; k++) { const x = w.RACE.run(877, number(k)); if (w.RACE.field(877).runs[x.order[0]] === 12) won++; } assert.ok(won > 70 && won < 130, `it was first ${won} times in 800`);
  const heard = Array.from({ length: 40 }, (_, k) => w.CALLS.script(877, number(k)).map((c) => c.text)).flat(); assert.ok(heard.some((t) => /thousand oaks sun/.test(t))); assert.ok(heard.every((t) => !/undefined|NaN|[{}]/.test(t)));
});
