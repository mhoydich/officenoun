import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as R from "../public/2027/rules.js";

const json = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const world = json("../public/2027/world.json"), words = json("../public/2027/words.json");
const at = (s) => Date.parse(s);

test("2027: all thirty-seven midnights, a second before, on it and after", () => {
  assert.equal(world.zones.length, 37);
  world.zones.forEach((z, i) => {
    const t = at(z.at);
    assert.equal(t, Date.UTC(2027, 0, 1) - z.offset * R.HOUR, z.places[0]);
    assert.equal(R.now(t - 1000, world).happened, i, `before ${z.places[0]}`);
    for (const x of [t, t + 1000]) { const s = R.now(x, world); assert.equal(s.happened, i + 1); assert.equal(s.last, z); assert.equal(s.share, z.sofar); assert.equal(s.next, world.zones[i + 1] || null); }
  });
  for (const [when, place] of [["2026-12-31T10:15:00Z", "the chatham islands"], ["2026-12-31T18:15:00Z", "kathmandu"], ["2026-12-31T18:30:00Z", "delhi"], ["2027-01-01T09:30:00Z", "the marquesas"]]) assert.equal(R.now(at(when), world).last.places[0], place);
  const start = R.now(at("2026-12-23T00:00:00Z"), world), end = R.now(at("2027-01-01T11:00:00Z"), world);
  assert.ok(start.nobody && !start.everybody && start.last === null);
  assert.ok(end.everybody && end.next === null);
  assert.ok(!R.now(at("2027-01-01T10:59:59Z"), world).everybody);
});
test("2027: the big word", () => {
  const word = (w) => R.big(R.now(at(w), world));
  assert.deepEqual(word("2026-12-27T00:00:00Z"), { word: "nobody" });
  assert.deepEqual(word("2026-12-31T10:00:00Z"), { word: "afew" });
  assert.deepEqual(word("2026-12-31T13:00:00Z"), { percent: 0.3 });
  assert.deepEqual(word("2026-12-31T16:05:00Z"), { percent: 23 });
  assert.deepEqual(word("2026-12-31T18:31:00Z"), { percent: 50 });
  assert.deepEqual(word("2027-01-01T08:00:01Z"), { percent: 99.9 });
  assert.deepEqual(word("2027-01-01T10:30:00Z"), { percent: 99.9 }, "not everybody yet");
  assert.deepEqual(word("2027-01-01T11:00:00Z"), { word: "everybody" });
});
test("2027: how long, at every edge", () => {
  const { MINUTE: m, HOUR: h, DAY: d } = R, is = (ms, en, two) => assert.equal(R.howLong(ms, "en", two), en, String(ms));
  is(-5, "1 second"); is(0, "1 second"); is(999, "1 second"); is(1000, "1 second"); is(1999, "1 second"); is(2000, "2 seconds");
  is(40000, "40 seconds"); is(m - 1, "59 seconds"); is(m, "1 minute"); is(2 * m - 1, "1 minute"); is(12 * m, "12 minutes"); is(h - 1, "59 minutes");
  is(h, "1 hour"); is(2 * h - 1, "1 hour"); is(7 * h, "7 hours"); is(d - 1, "23 hours"); is(d, "1 day"); is(2 * d - 1, "1 day"); is(8 * d + h, "8 days");
  is(7 * d + 3 * h + 5 * m, "7 days, 3 hours", true); is(7 * d + 59 * m, "7 days", true); is(h + m, "1 hour, 1 minute", true); is(m + 1000, "1 minute, 1 second", true); is(5000, "5 seconds", true);
  for (const lang of ["en", "zh"]) for (const [one, many, ms] of [["day", "days", d], ["hour", "hours", h], ["minute", "minutes", m], ["second", "seconds", 1000]]) {
    assert.equal(R.howLong(ms, lang), words[lang][one]); assert.equal(R.howLong(ms * 3, lang), words[lang][many].replace("{n}", 3));
  }
  assert.equal(R.howLong(d + h, "zh", true), "1天" + words.zh.and + "1小时");
});
test("2027: the square for a browser's zone", () => {
  assert.deepEqual(R.spotOf("Asia/Kolkata", 5.5, world), R.spotOf("Asia/Calcutta", 5.5, world));
  assert.equal(R.spotOf("America/Los_Angeles", -8, world).town, "los angeles");
  for (const [old, name] of Object.entries(world.old)) if (world.spots[name]) assert.deepEqual(R.spotOf(old, 0, world), R.spotOf(name, 0, world), old);
  for (const z of world.zones) {
    const s = R.spotOf("Mars/Olympus", z.offset, world);
    assert.equal(s.offset, z.offset, z.places[0]); assert.ok(world.rows[s.row], z.places[0]);
  }
  assert.equal(R.spotOf("constructor", 9, world).offset, 9);
  assert.equal(R.spotOf(undefined, undefined, world).offset, 0);
  assert.equal(R.spotOf("Nowhere/Atall", 4.25, world).offset % 0.5, 0);
});
test("2027: the squares, and which way they light", () => {
  assert.ok(world.rows.length === 89 && world.rows.every((r) => r.length === 240));
  for (const r of world.rows) for (const c of r) assert.ok(R.zoneOf(c) >= -1 && R.zoneOf(c) < 37, c);
  let n = 0;
  world.zones.forEach((z, i) => { const cells = R.sweep(world, i); assert.ok(cells.length, z.places[0]); n += cells.length; });
  assert.equal(n, world.rows.join("").replace(/\./g, "").length);
  const china = R.sweep(world, world.zones.findIndex((z) => z.offset === 8));
  assert.ok(china[0][0] > china.at(-1)[0], "east first");
});
test("2027: every line is in both languages, and the copies are the originals", () => {
  assert.deepEqual(Object.keys(words.en), Object.keys(words.zh));
  for (const z of world.zones) for (const p of z.places) assert.ok(words.places_zh[p], p);
});

const lines = json("../public/2027/lines.json"), pool = R.pools((() => { const w = {}; new Function("window", readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"))(w); return w.OfficeStaffData; })());
const line = (id, body, when, edited) => ({ id, at: when, ...(edited ? { editedAt: edited } : {}), from: { name: "kale", kind: "human" }, body });
const kale = { name: "kale", where: "pune", zone: "Asia/Kolkata", note: "loud. bring a coat." };
const read = (l, t = "2027-01-02T00:00:00Z") => R.read(l, at(t), world, pool);

test("2027: the line, exactly", () => {
  assert.equal(R.words(kale, false), "waiting for 2027: kale, in pune\ntime zone: Asia/Kolkata\nhttps://officenoun.xyz/2027/");
  assert.equal(R.words(kale, true), "in 2027: kale, in pune\ntime zone: Asia/Kolkata\nwhat it's like: loud. bring a coat.\nhttps://officenoun.xyz/2027/");
});
test("2027: nobody writes from 2027 while they're in 2026", () => {
  const body = R.words(kale, true);
  const [early] = read([line("m_aaaa1", body, "2026-12-31T18:29:59Z")]);
  assert.equal(early.note, "", "too early by a second"); assert.equal(early.offset, 5.5);
  assert.equal(read([line("m_aaaa1", body, "2026-12-31T18:30:00Z")])[0].note, kale.note);
  const [edit] = read([line("m_aaaa1", body, "2026-12-28T00:00:00Z", "2026-12-31T18:45:00Z")]);
  assert.equal(edit.note, kale.note, "the edit's time counts"); assert.equal(edit.noteAt, at("2026-12-31T18:45:00Z")); assert.equal(edit.at, at("2026-12-28T00:00:00Z"));
  assert.equal(read([line("m_aaaa1", body, "2026-12-28T00:00:00Z", "2026-12-31T18:45:00Z")], "2026-12-31T12:00:00Z")[0].note, "", "not while looking from before it");
  assert.equal(read([line("m_aaaa1", R.words(kale, false), "2026-12-31T19:00:00Z")])[0].note, "");
  const [odd] = read([line("m_aaaa1", body.replace("Asia/Kolkata", "Mars/Olympus"), "2027-01-01T10:59:59Z")]);
  assert.equal(odd.offset, -11); assert.equal(odd.note, "", "a zone nobody's heard of waits for the last midnight");
  assert.equal(read([line("m_aaaa1", body.replace("Asia/Kolkata", "Asia/Calcutta"), "2026-12-31T18:30:00Z")])[0].note, kale.note);
  assert.equal(read([line("m_aaaa1", body.replace("Asia/Kolkata", "constructor"), "2027-01-01T11:00:00Z")])[0].offset, -11);
});
test("2027: what we take and what we don't", () => {
  assert.equal(R.check("kale", "pune").why, ""); assert.equal(R.check("张伟", "成都", "很安静").why, "");
  assert.equal(R.check("", "pune").why, "name_short"); assert.equal(R.check("x".repeat(25), "pune").why, "name_long"); assert.equal(R.check("x".repeat(24), "y".repeat(30), "z".repeat(80)).why, "");
  for (const w of ["a", "y".repeat(31)]) assert.equal(R.check("kale", w).why, "where_bad");
  for (const n of ["a", "z".repeat(81), ""]) assert.equal(R.check("kale", "pune", n).why, "note_bad");
  for (const [n, why] of [["ask @somebody", "handle"], ["see evil.com", "link"], ["ring 310 555 0134", "private"], ["a@b.co", "private"]]) assert.equal(R.check("kale", "pune", n).why, why, n);
  assert.equal(R.check("a, in b", "pune").name, "a in b");
  const l = line("m_aaaa1", R.words(kale, true), "2027-01-01T12:00:00Z");
  for (const o of [{ hidden: true }, { parent: "m_x" }, { from: { name: "x", kind: "robot" } }, { body: "hello" }, { id: "nope" }]) assert.equal(read([{ ...l, ...o }]).length, 0, JSON.stringify(o));
  assert.equal(R.read([l], Infinity, world, pool, ["m_aaaa1"]).length, 0);
  assert.ok(read([l])[0].noun.head);
});
test("2027: keeping what's in the room", async () => {
  const { keep, bakedOrder } = await import("../scripts/2027.mjs"), { execFileSync } = await import("node:child_process"), { mkdtempSync, writeFileSync } = await import("node:fs"), { tmpdir } = await import("node:os"), { fileURLToPath } = await import("node:url");
  const a = line("m_aaaa1", R.words(kale, false), "2026-12-28T00:00:00Z"), b = line("m_bbbb1", R.words({ ...kale, name: "lin" }, false), "2026-12-28T01:00:00Z"), edited = { ...b, body: R.words({ ...kale, name: "lin" }, true), editedAt: "2027-01-01T00:00:00Z" };
  const one = keep({ kept: [] }, { messages: [a, b, line("m_cccc1", "hello", "2026-12-28T02:00:00Z")] }, world);
  assert.equal(one.added, 2); assert.equal(keep(one.data, { messages: [a, b] }, world).changed, false);
  const later = keep(one.data, { messages: [edited] }, world).data.kept;
  assert.deepEqual(later.map((m) => m.id), ["m_aaaa1", "m_bbbb1"], "a line the room has let go of stays"); assert.equal(later[1].editedAt, edited.editedAt);
  assert.deepEqual(keep(one.data, { messages: [], ops: [{ op: "hide", id: "m_aaaa1" }] }, world).data.kept.map((m) => m.id), ["m_bbbb1"]);
  const dir = mkdtempSync(tmpdir() + "/sofar-"), file = dir + "/2027.json", from = dir + "/room.json";
  writeFileSync(file, '{"kept":[]}'); writeFileSync(from, JSON.stringify({ messages: [a] }));
  const go = () => execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/2027.mjs", import.meta.url)), "--keep", "--from", from, "--data", file]).toString();
  assert.match(go(), /kept: 1 new/); assert.match(go(), /nothing new/);
  assert.equal(bakedOrder(world).match(/<li/g).length, 37);
});
test("2027: a line or two for every midnight", () => {
  for (const z of world.zones) for (const lang of ["en", "zh"]) assert.ok(lines[String(z.offset)]?.[lang]?.[0], z.places[0] + lang);
  const say = (w) => R.aside(at(w), lines, "en", world);
  assert.equal(say("2026-12-30T00:00:00Z"), "");
  assert.equal(say("2026-12-31T16:29:59Z"), lines["8"].en[0]); assert.equal(say("2026-12-31T16:30:00Z"), lines["8"].en[1], "the second from halfway");
  assert.equal(say("2027-01-01T23:00:00Z"), lines["-11"].en[0]);
});
test("2027: the pretend forty are the fixture and all read", () => {
  const fixture = readFileSync(new URL("./fixtures/so-far.json", import.meta.url), "utf8");
  assert.equal(readFileSync(new URL("../public/2027/pretend.json", import.meta.url), "utf8"), fixture);
  assert.equal(read(JSON.parse(fixture).messages).length, 40);
});
test("2027: the page keeps its promises and is listed", async () => {
  const file = (p) => readFileSync(new URL(p, import.meta.url), "utf8"), { statSync } = await import("node:fs");
  const js = file("../public/2027/desk.js") + file("../public/2027/page.js"), seen = file("../public/2027/index.html") + js + file("../public/2027/words.json") + file("../public/2027/lines.json");
  assert.doesNotMatch(seen.replace(/coin: "[^"]*",?|k === "coin"/g, ""), /\u2014|\b(coins?|prices?|wallet|invest|buy|sell)\b/i);
  assert.doesNotMatch(js, /insertAdjacentHTML|outerHTML|document\.write/);
  assert.equal(js.match(/\.innerHTML = /g).length, 2, "only our own drawings go in as markup");
  assert.match(file("../src/index.template.html"), /data-from="2026-12-27[^\n]*\/2027\/"/); assert.match(file("../scripts/discovery.mjs"), /absolute\("2027\/"\)/); assert.match(file("../scripts/build.mjs"), /await buildSoFar/);
  const page = file("../public/2027/index.html");
  const card = new URL(page.match(/property="og:image" content="([^"]+)"/)[1]);
  const still = page.match(/<img class="still" src="([^"]+)"[^>]* alt="([^"]+)"/);
  assert.equal(card.href, new URL(still[1], R.HOME).href);
  assert.ok(statSync(new URL("../public" + card.pathname, import.meta.url)).size < 150_000);
  for (const alt of [still[2], page.match(/property="og:image:alt" content="([^"]+)"/)[1]]) {
    assert.ok(alt.includes(world.zones.length + " midnights"));
    assert.doesNotMatch(alt, /nobody|everybody/i);
  }
});
