import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile, access } from "node:fs/promises";
const at = (p) => new URL("../public/" + p, import.meta.url), read = (p) => readFile(at(p), "utf8");
const bus = async () => { const c = vm.createContext({ module: { exports: {} } }); vm.runInContext(await read("meeting/bus.js"), c); return c.module.exports; };
const lines = async () => { const c = vm.createContext({}); c.window = c; vm.runInContext(await read("meeting/lines.js"), c); return JSON.parse(JSON.stringify(c.MeetingLines)); };
const flat = (v) => (typeof v === "string" ? [v] : Object.values(v).flatMap(flat));

test("two numbers travel, and nothing else can", async () => {
  const { ok, pack, unpack } = await bus();
  for (const [n, e] of [[1, 0], [212, 17], [1000000000, 199]]) { assert.ok(ok(n, e)); assert.deepEqual({ ...unpack(pack(n, e)) }, { n, e }); assert.match(pack(n, e), /^[a-z0-9:_-]{1,48}$/); }
  for (const [n, e] of [[0, 0], [1000000001, 0], [1.5, 0], ["7", 0], [7, -1], [7, 200], [7, "3"], [NaN, 0], [7, null]]) { assert.equal(ok(n, e), false); assert.equal(pack(n, e), null); }
  for (const s of ["late:5:3:hello", "late:05:3", "late:5:03", "late:0:3", "late:9999999999:3", "late:5:200", "late:5", "hi", "", null, 5, { n: 5, e: 3 }]) assert.equal(unpack(s), null, String(s));
});

test("an update is read once, and our own walk-in isn't news to us", async () => {
  const { read: hear } = await bus(), seen = new Set(), sig = (id, sid, event) => ({ id, sid, event, at: 1, fromNoun: 2 });
  const update = JSON.stringify({ humans: 3, agents: 1, sessions: [], signals: [sig("a", "mine1234", "late:5:1"), sig("b", "them5678", "late:212:17"), sig("c", "them5678", "yee"), sig("d", "them5678", "late:0:1"), { sid: "x" }, null] });
  const first = hear(update, "mine1234", seen); assert.equal(first.here, 3); assert.deepEqual([...first.late].map((x) => ({ ...x })), [{ n: 212, e: 17, by: "them5678" }]);
  assert.equal(hear(update, "mine1234", seen).late.length, 0);
  for (const bad of ["", "{", "null", "[]", "7", '{"humans":"9","signals":{}}', undefined, { humans: 4 }, "x".repeat(200001)]) { const r = hear(bad, "mine1234", seen); assert.equal(r.here, null); assert.equal(r.late.length, 0); }
  for (let i = 0; i < 400; i++) hear(JSON.stringify({ signals: [sig("n" + i, "them5678", "late:1:1")] }), "mine1234", seen); assert.ok(seen.size <= 300);
});

test("nobody can crowd the door", async () => {
  const { door } = await bus(), one = door(1, 3000, 3000); assert.equal(one("me", 0), true); assert.equal(one("me", 2999), false); assert.equal(one("me", 3000), true);
  const all = door(8, 10000, 2500); let let_in = 0; for (let i = 0; i < 50; i++) if (all("p" + i, i)) let_in++; assert.equal(let_in, 8); assert.equal(all("p0", 9000), false); assert.equal(all("p99", 10100), true);
  const same = door(8, 10000, 2500); assert.equal(same("a", 0), true); assert.equal(same("a", 1000), false); assert.equal(same("b", 1000), true); assert.equal(same("a", 2500), true);
});

/* a pretend window: timers run when we say so, and the sockets are kept in a list */
function office(host) {
  const w = { t: 0, jobs: [], socks: [], hears: null, now: () => w.t, location: { hostname: host }, document: { hidden: false, addEventListener: (_, f) => { w.hears = f; }, removeEventListener: () => { w.hears = null; } } }; let id = 0;
  w.setTimeout = (f, ms) => { w.jobs.push({ id: ++id, at: w.t + ms, f }); return id; }; w.setInterval = (f, ms) => { w.jobs.push({ id: ++id, at: w.t + ms, f, every: ms }); return id; };
  w.clearTimeout = w.clearInterval = (x) => { w.jobs = w.jobs.filter((j) => j.id !== x); };
  w.run = async (ms) => { const end = w.t + ms; for (;;) { const j = w.jobs.filter((x) => x.at <= end).sort((a, b) => a.at - b.at)[0]; if (!j) break; w.t = j.at; if (j.every) j.at += j.every; else w.clearTimeout(j.id); j.f(); await null; } w.t = end; await null; };
  w.WebSocket = class { constructor(url) { this.url = url; this.sent = []; this.closed = false; w.socks.push(this); } send(s) { this.sent.push(JSON.parse(s)); } close() { this.closed = true; } };
  return w;
}

test("on officenoun.xyz it uses the room, counts screens, and comes back when the line drops", async () => {
  const { connect, LINE } = await bus(), w = office("officenoun.xyz"), late = [], here = [], wait = connect({ late: (m) => { late.push({ ...m }); throw new Error("the page broke"); }, here: (n) => here.push(n) }, w), a = w.socks[0];
  assert.ok(a.url.startsWith(LINE + "&sid=")); assert.equal(LINE, "wss://pointcast.xyz/api/room?url=%2Fofficenoun%2Fmeeting"); const sid = new URL(a.url).searchParams.get("sid"); assert.match(sid, /^[0-9a-z]{16}$/);
  a.onopen(); const line = await wait; assert.equal(line.kind, "site");
  const sig = (id, who, n) => ({ id, sid: who, event: "late:" + n + ":4" }), send = (s, o) => s.onmessage({ data: JSON.stringify(o) });
  send(a, { humans: 1 }); send(a, { humans: 1 }); send(a, { humans: 2, signals: [sig("1", sid.slice(0, 8), 9), sig("2", "someone1", 212)] }); send(a, { humans: 2, signals: [sig("2", "someone1", 212), sig("3", "someone1", 213)] });
  assert.deepEqual(here, [1, 2]); assert.deepEqual(late, [{ n: 212, e: 4 }]);
  assert.equal(line.late(41, 3), true); assert.equal(line.late(41, 3), false); assert.equal(line.late(0, 3), false); assert.deepEqual(a.sent, [{ type: "signal", event: "late:41:3" }]);
  await w.run(30000); assert.deepEqual(a.sent[1], { type: "ping" }); assert.equal(line.late(42, 0), true);
  a.onclose(); assert.equal(line.late(43, 0), false); assert.equal(here.at(-1), 1); await w.run(2000); assert.equal(w.socks.length, 2); w.socks[1].onopen(); await w.run(3000); assert.equal(line.late(43, 0), true);
  w.document.hidden = true; w.hears(); await w.run(61000); assert.equal(w.socks[1].closed, true); await w.run(300000); assert.equal(w.socks.length, 2); w.document.hidden = false; w.hears(); assert.equal(w.socks.length, 3);
  line.close(); await w.run(600000); assert.equal(w.socks.length, 3); assert.equal(w.jobs.length, 0); assert.equal(line.late(44, 0), false);
});

test("if the line never opens, the page works alone and stops trying", async () => {
  const { connect } = await bus(), dead = office("officenoun.xyz"), wait = connect({}, dead); await dead.run(9000); assert.equal(await wait, null); const n = dead.socks.length; await dead.run(600000); assert.equal(dead.socks.length, n);
  const shut = office("officenoun.xyz"), no = connect({}, shut); for (let i = 0; i < 3; i++) { shut.socks.at(-1).onerror(); await shut.run(2600); } assert.equal(await no, null); assert.equal(shut.jobs.length, 0);
  const broken = office("officenoun.xyz"); broken.WebSocket = class { constructor() { throw new Error("blocked"); } }; const never = connect({}, broken); await broken.run(9000); assert.equal(await never, null);
  for (const host of ["localhost", "example.com", "officenoun.xyz.example.com", "notofficenoun.xyz"]) { const w = office(host); assert.equal(await connect({}, w), null); assert.equal(w.socks.length, 0); }
});

test("in an artifact it uses the artifact's own room", async () => {
  const { connect } = await bus(), w = office("officenoun.xyz"), sent = [], late = [], here = [], on = {}; let refuse = null;
  const room = { on: (k, f) => { on[k] = f; return () => { on[k] = null; }; }, onPeers: (f) => { on.peers = f; return () => { on.peers = null; }; }, emit: (k, d) => { sent.push([k, { ...d }]); return refuse ? Promise.reject(refuse) : Promise.resolve(); } };
  w.claude = { use: async (k) => (k === "room" ? room : null) };
  const line = await connect({ late: (m) => late.push({ ...m }), here: (n) => here.push(n) }, w); assert.equal(line.kind, "artifact"); assert.equal(w.socks.length, 0);
  on.peers({ peers: [{ kind: "viewer" }, { kind: "viewer" }, { kind: "agent" }] }); on.peers({ peers: [{ kind: "viewer" }, { kind: "viewer" }] }); assert.deepEqual(here, [2]);
  on.late({ sameTab: true, peer: "me", data: { n: 5, e: 1 } }); on.late({ sameTab: false, peer: "a", data: { n: 212, e: 17 } }); on.late({ sameTab: false, peer: "a", data: { n: 213, e: 17 } }); on.late({ sameTab: false, peer: "b", data: { n: "<b>", e: 1 } }); on.late({ sameTab: false, peer: "c" }); on.late(null);
  assert.deepEqual(late, [{ n: 212, e: 17 }]); assert.equal(line.late(7, 2), true); assert.equal(line.late(8, 2), false); assert.deepEqual(sent, [["late", { n: 7, e: 2 }]]);
  w.t = 5000; refuse = { code: "not_permitted" }; line.late(9, 2); await new Promise(setImmediate); w.t = 10000; assert.equal(line.late(10, 2), false); assert.equal(sent.length, 2); line.close(); assert.equal(on.late, null); assert.equal(on.peers, null);
  for (const use of [async () => null, async () => { throw new Error("no"); }]) { w.claude = { use }; assert.equal(await connect({}, w), null); }
});

test("the tape, the bands and the small sums", async () => {
  const c = vm.createContext({}); vm.runInContext(await read("meeting/meeting.js"), c); const { tape, band, parse, fill } = c.MeetingRoom, plain = (v) => JSON.parse(JSON.stringify(v));
  assert.deepEqual(plain(tape("12b3 9s2 9b0")), [{ t: 0, a: 1, x: 0, d: 0 }, { t: 9000, a: 0, x: 1, d: 1 }]); assert.deepEqual(plain(tape("3b1 junk 2x9")), []); assert.deepEqual(plain(tape("4b2 4b4 4s3")), [{ t: 0, a: 2, x: 1, d: 0 }]);
  assert.deepEqual([0, 0.19, 0.2, 0.59, 0.6, 0.89, 0.9, 1].map(band), ["start", "start", "mid", "mid", "late", "late", "end", "end"]);
  assert.equal(parse("1,234"), 1234); assert.equal(parse(" 7 "), 7); for (const bad of ["", "-4", "seven", "1e3", "12345678901"]) assert.ok(Number.isNaN(parse(bad)), bad);
  assert.equal(fill("{p}%", { p: 5 }), "5%"); assert.equal(fill("no. {no}", {}), "no. {no}");
});

test("everything anybody says is short, quiet and not about the price", async () => {
  const L = await lines(), all = flat(L), js = await read("meeting/meeting.js"); assert.ok(all.length > 100, "a meeting this long needs more to say");
  for (const s of all) {
    assert.ok(s.trim() && s.length <= 72, s.length + ": " + s); for (const m of s.matchAll(/\{([^}]*)\}/g)) assert.ok(["n", "p", "no", "known", "seen", "note"].includes(m[1]), s);
    const said = s.replace(/\{\w+\}/g, ""); assert.equal(said, said.toLowerCase(), s); assert.doesNotMatch(said, /[$<>]|\b(prices?|pump\w*|dump\w*|moon|tokens?|coins?|profits?|mcap|market cap|airdrops?|invest\w*|bullish|bearish|hodl|dollars?|all[- ]time high)\b/i, s);
  }
  for (const k of new Set([...js.matchAll(/\bL\.([a-zA-Z]+)/g)].map((m) => m[1]).concat("start", "mid", "late", "end"))) assert.ok(Array.isArray(L[k]) && L[k].length, "nothing written for " + k);
  assert.ok(L.excuses.length > 1 && L.excuses.length <= 200, "the door can only carry 200 excuses"); for (const s of L.excuses) assert.equal(typeof s, "string"); assert.equal(new Set(L.excuses).size, L.excuses.length);
});

test("the page says what it is, asks for nothing, and has all its parts", async () => {
  const html = await read("meeting/index.html"), js = (await read("meeting/meeting.js")) + (await read("meeting/bus.js"));
  assert.match(html, /OFFICENOUN is a memecoin that promises nothing/); assert.match(html, /You don(?:'|&#x27;|&#39;|&rsquo;|\u2019)t need the coin/); assert.match(html, /wallets, not people/); assert.match(html, /href="\/desk\/"/); assert.match(html, /not affiliated with Nouns DAO/i);
  assert.doesNotMatch(html, /\$\s?\d|market cap|mcap|backed by|guarantee|buy now/i); assert.doesNotMatch(js, /innerHTML|insertAdjacentHTML|document\.write|localStorage|sendBeacon/);
  for (const m of html.matchAll(/(?:src|href)="([a-z][\w.-]*\.(?:js|css|png|jpg))"/g)) await access(at("meeting/" + m[1])); for (const m of html.matchAll(/<script src="\/([^"]+)"/g)) await access(at(m[1]));
  const card = html.match(/property="og:image" content="https:\/\/officenoun\.xyz\/([^"]+)"/); assert.ok(card); const png = await readFile(at(card[1])); assert.equal(png.readUInt32BE(16), 1200); assert.equal(png.readUInt32BE(20), 630);
  assert.match(await readFile(new URL("../src/index.template.html", import.meta.url), "utf8"), /\/meeting\/">the meeting</); assert.match(await read("upstairs/index.html"), /href="\/meeting\/"/);
});
