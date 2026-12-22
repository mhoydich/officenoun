import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const read = (p) => readFile(new URL("../public/" + p, import.meta.url), "utf8");
for (const f of ["greenhouse/garden.js", "clubs/club.js"]) vm.runInThisContext(await read(f));
const C = globalThis.OfficeClub, G = globalThis.OfficeGarden, SITE = "https://officenoun.xyz", T0 = Date.parse("2026-12-22T12:00:00Z"), DAY = 864e5;
const who = (c) => "tz1" + c.repeat(33), ANA = who("a"), BEN = who("b"), CAL = who("c"), DEE = who("d");

/* the pocket has its own tests; here a signature is "real" when sig says so */
let nonce = 0;
const verify = async (s, w) => { const p = JSON.parse(s.text); return s.sig === "real" && p.site === w.site ? p : null; };
const signed = (address, use, body, over = {}) => ({ text: JSON.stringify({ site: SITE, use, chain: "tezos", address, at: new Date(T0).toISOString(), nonce: String(++nonce), body, ...over }), pub: "p".repeat(43), sig: "real" });
function club(slug = "walkers") {
  const log = [];
  const put = (s, at = T0) => { log.push({ id: "m_" + String(log.length).padStart(8, "0"), seq: log.length, at: new Date(at).toISOString(), body: C.note("x", s) }); return log.at(-1).id; };
  return { log, put, act: (a, name, o = {}, at = T0) => put(signed(a, "club", C.write(name, slug, o), { at: new Date(at).toISOString() }), at), build: (now = T0) => C.build(slug, log, verify, SITE, now) };
}
const found = (k, door = "open") => k.act(ANA, "found", { name: "walkers", about: "we walk", door, by: "ana" });

test("an open door lets anyone in; a guest list needs a member", async () => {
  const o = club(); found(o); o.act(BEN, "join", { by: "ben" });
  assert.equal((await o.build()).size, 2);
  const l = club(); found(l, "list"); l.act(BEN, "join", { by: "ben" }); l.act(BEN, "admit", { who: BEN });
  let c = await l.build(); assert.equal(c.size, 1); assert.equal(c.asking[BEN].name, "ben");
  l.act(ANA, "admit", { who: BEN }); c = await l.build();
  assert.equal(c.members[BEN].via, ANA); assert.deepEqual(c.asking, {});
});

test("forged, replayed, stale and wrong-club notes don't count", async () => {
  const k = club(); found(k);
  const join = signed(BEN, "club", C.write("join", "walkers", { by: "ben" }));
  k.put({ ...join, sig: "fake" }); k.put(signed(BEN, "club", C.write("join", "talkers", { by: "ben" })));
  k.put(signed(BEN, "club", C.write("join", "walkers", { by: "ben" })), T0 + 3 * DAY);
  k.put(signed(BEN, "certificate", C.write("join", "walkers", { by: "ben" })));
  assert.equal((await k.build()).size, 1);
  k.put(join); k.act(BEN, "leave"); k.put(join);
  assert.equal((await k.build()).size, 1, "an old join can't be posted again after leaving");
  k.act(BEN, "found", { name: "mine now", about: "x", door: "open", by: "ben" });
  assert.equal((await k.build()).name, "walkers");
});

test("one vote each, last answer counts, late joiners and late votes don't", async () => {
  const k = club(); found(k); k.act(BEN, "join", { by: "ben" }); k.act(CAL, "join", { by: "cal" });
  const m = k.act(ANA, "motion", { ask: "grow a fern?" }); k.act(DEE, "join", { by: "dee" });
  for (const [a, s] of [[ANA, "yes"], [BEN, "no"], [BEN, "yes"], [DEE, "no"]]) k.act(a, "vote", { on: m, say: s });
  k.act(CAL, "vote", { on: m, say: "no" }, T0 + 8 * DAY);
  let v = (await k.build(T0 + DAY)).motions[0]; assert.deepEqual([v.yes, v.no, v.state], [2, 0, "open"]);
  assert.equal((await k.build(T0 + 9 * DAY)).motions[0].state, "passed");
  const q = club(); found(q); for (const [a, b] of [[BEN, "ben"], [CAL, "cal"]]) q.act(a, "join", { by: b });
  const n = q.act(ANA, "motion", { ask: "quorum?" }); q.act(ANA, "vote", { on: n, say: "yes" });
  assert.equal((await q.build(T0 + 9 * DAY)).motions[0].state, "didn't pass");
});

test("a patch takes two other members, once", async () => {
  const k = club(); found(k); for (const [a, b] of [[BEN, "ben"], [CAL, "cal"], [DEE, "dee"]]) k.act(a, "join", { by: b });
  const id = k.act(BEN, "made", { url: "https://example.com/loaf", what: "a loaf" });
  k.act(BEN, "seen", { it: id }); k.act(ANA, "seen", { it: id }); k.act(ANA, "seen", { it: id });
  assert.equal((await k.build()).members[BEN].patches, 0);
  k.act(CAL, "seen", { it: id }); k.act(DEE, "seen", { it: id });
  assert.equal((await k.build()).members[BEN].patches, 1);
  assert.throws(() => C.write("made", "walkers", { url: "javascript:alert(1)", what: "x" }), /bad-url/);
  assert.throws(() => C.write("motion", "walkers", { ask: "a\nvote: yes" }), /bad-ask/);
});

test("an x handle is a claim by a member, tied to a real looking post", async () => {
  const k = club(); found(k); const post = "https://x.com/ana/status/2135412892975722785";
  k.act(ANA, "x", { handle: "ana", post }); k.act(BEN, "x", { handle: "ben", post });
  const c = await k.build(); assert.deepEqual(c.members[ANA].x, { handle: "ana", post }); assert.equal(c.members[BEN], undefined);
  for (const p of ["https://x.com.evil.example/a/status/21354128", "http://x.com/a/status/21354128", "https://x.com/a"]) assert.throws(() => C.write("x", "walkers", { handle: "ana", post: p }), /bad-post/);
});

test("real greenhouse certificates count once, and passed seeds are noticed", async () => {
  const days = Array.from({ length: 7 }, (_, i) => `2026-12-0${i + 1}`);
  const grow = (o) => days.reduce((p, d) => G.water(p, "kind", d), G.plant(o));
  const a = grow({ seed: 77, species: "daisy" }), s = G.seeds(a)[1], b = grow({ seed: s.seed, species: s.species, gen: s.gen, parent: s.parent });
  const k = club(); found(k); k.act(BEN, "join", { by: "ben" });
  k.put(signed(ANA, "certificate", G.text(a))); k.put(signed(ANA, "certificate", G.text(a))); k.put(signed(BEN, "certificate", G.text(b))); k.put(signed(CAL, "certificate", G.text(grow({ seed: 5, species: "fern" }))));
  const c = await k.build(); assert.equal(c.blooms.length, 2); assert.equal(c.passed, 1); assert.equal(c.members[ANA].blooms, 1);
  assert.equal(C.rank([{ blooms: [], passed: 0, since: 1 }, c])[0], c);
});

test("the page has no inline script or raw html, and talks to the loom only", async () => {
  const js = await read("clubs/clubs.js"), html = await read("clubs/index.html"), h = await read("_headers");
  assert.doesNotMatch(js, /innerHTML|insertAdjacentHTML|document\.write|eval\(/);
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)/);
  assert.match(h, /\/clubs\/\*\n[^\n]*connect-src https:\/\/pointcast\.xyz;/);
});
