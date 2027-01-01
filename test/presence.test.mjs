import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile } from "node:fs/promises";
import "../public/office-traits.js";
import "../public/office-noun.js";

const read = (rel) => readFile(new URL("../" + rel, import.meta.url), "utf8");

async function loadPresence() {
  const ctx = vm.createContext({ module: { exports: {} } });
  vm.runInContext(await read("public/presence/office-presence.js"), ctx);
  return ctx.module.exports;
}

function fakeWindow(host, search = "", pathname = "/market/floor/") {
  const store = new Map();
  let id = 0;
  const w = {
    t: 0,
    jobs: [],
    socks: [],
    visHandler: null,
    now: () => w.t,
    location: { hostname: host, search, pathname },
    sessionStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => { store.set(k, String(v)); }
    },
    document: {
      hidden: false,
      addEventListener: (ev, fn) => { if (ev === "visibilitychange") w.visHandler = fn; },
      removeEventListener: (ev) => { if (ev === "visibilitychange") w.visHandler = null; }
    }
  };
  w.setTimeout = (fn, ms) => { w.jobs.push({ id: ++id, at: w.t + ms, fn }); return id; };
  w.setInterval = (fn, ms) => { w.jobs.push({ id: ++id, at: w.t + ms, fn, every: ms }); return id; };
  w.clearTimeout = w.clearInterval = (x) => { w.jobs = w.jobs.filter((j) => j.id !== x); };
  w.run = async (ms) => {
    const end = w.t + ms;
    for (;;) {
      const next = w.jobs.filter((j) => j.at <= end).sort((a, b) => a.at - b.at)[0];
      if (!next) break;
      w.t = next.at;
      if (next.every) next.at += next.every;
      else w.clearTimeout(next.id);
      next.fn();
      await null;
    }
    w.t = end;
    await null;
  };
  w.WebSocket = class {
    constructor(url) {
      this.url = url;
      this.sent = [];
      this.closed = false;
      w.socks.push(this);
    }
    send(s) { this.sent.push(JSON.parse(s)); }
    close() { this.closed = true; }
  };
  return w;
}

test("presence: parses valid PresenceRoom broadcasts and rejects untrusted/malformed data", async () => {
  const P = await loadPresence();
  const payload = JSON.stringify({
    humans: 3,
    agents: 1,
    sessions: [
      { nounId: 42, kind: "human", currentPath: "/market/floor/", country: "US" },
      { nounId: 7, kind: "agent", currentPath: "/bots/", country: "JP" },
      { nounId: 99999, kind: "evil", currentPath: "javascript:alert(1)", country: "<img" },
      null
    ],
    waves: [
      { fromNoun: 7, toNoun: 42, emoji: "<script>", at: 1700000000000 },
      { fromNoun: 0, toNoun: 42, emoji: "👋", at: 1700000000000 }
    ]
  });
  const parsed = P.parseBroadcast(payload, 42);
  assert.equal(parsed.humans, 3);
  assert.equal(parsed.agents, 1);
  assert.equal(parsed.total, 4);
  assert.equal(parsed.sessions.length, 3);
  assert.equal(parsed.sessions[0].currentPath, "/market/floor/");
  assert.equal(parsed.sessions[1].kind, "agent");
  // Malicious fields are clamped/sanitized
  assert.equal(parsed.sessions[2].nounId, 1);
  assert.equal(parsed.sessions[2].kind, "human");
  assert.equal(parsed.sessions[2].currentPath, "/");
  assert.equal(parsed.sessions[2].country, "");
  // Waves only emit fixed safe wave emoji
  assert.equal(parsed.waves.length, 1);
  assert.equal(parsed.waves[0].emoji, "👋");

  for (const bad of ["", "{", "null", "[]", "7", undefined, null, "x".repeat(200001)]) {
    assert.equal(P.parseBroadcast(bad, 1), null);
  }
});

test("presence: avatar mapping uses canon SVGs and OfficeNoun generator when loaded", async () => {
  const P = await loadPresence();
  assert.equal(P.avatarSrc(1, "", null, false), "/nouns/calendar.svg");
  assert.equal(P.avatarSrc(4, "./public", null, false), "./public/nouns/coffee.svg");
  assert.equal(P.avatarSrc(14, "", null, false), "/nouns/coffee.svg");
  const gen = P.avatarSrc(42, ".", globalThis.OfficeNoun, true);
  assert.ok(gen.startsWith("data:image/svg+xml,"), "expected generated data URI for day > 10 when traits loaded");
  assert.equal(P.avatarLabel(14), "coffee #14");
});

test("presence: roster ordering keeps you first and formats count lines cleanly", async () => {
  const P = await loadPresence();
  const roster = P.orderRoster([
    { nounId: 7, kind: "agent", currentPath: "/bots/", country: "" },
    { nounId: 42, kind: "human", currentPath: "/", country: "US" },
    { nounId: 12, kind: "human", currentPath: "/wire/", country: "GB" }
  ], 42, "/market/floor/");
  assert.equal(roster.length, 3);
  assert.equal(roster[0].isYou, true);
  assert.equal(roster[0].nounId, 42);
  assert.equal(roster[0].country, "US");
  assert.equal(roster[1].nounId, 7);
  assert.equal(roster[2].nounId, 12);
  assert.equal(P.countLine(1, 0, 1), "1 in the office");
  assert.equal(P.countLine(3, 0, 3), "3 in the office");
  assert.equal(P.countLine(2, 1, 3), "2 in the office · 1 bot");
  assert.equal(P.countLine(2, 2, 4), "2 in the office · 2 bots");
});

test("presence: connects on officenoun.xyz, identifies, waves with rate limit, hibernates and reconnects", async () => {
  const P = await loadPresence();
  const w = fakeWindow("officenoun.xyz", "", "/market/floor/");
  const states = [];
  const pending = P.connect({ nounId: 14, state: (s) => states.push(s) }, w);
  const sock = w.socks[0];
  assert.ok(sock.url.startsWith(P.ROOM_URL + "&sid="));
  assert.equal(P.ROOM_URL, "wss://pointcast.xyz/api/room?url=%2Fofficenoun%2Ffloor");
  assert.match(new URL(sock.url).searchParams.get("sid"), /^[0-9a-z]{16}$/);

  sock.onopen();
  const api = await pending;
  assert.ok(api);
  assert.deepEqual(sock.sent[0], {
    type: "identify",
    nounId: 14,
    kind: "human",
    currentPath: "/market/floor/",
    where: "officenoun"
  });

  // Incoming state
  sock.onmessage({ data: JSON.stringify({ humans: 2, agents: 0, sessions: [{ nounId: 14, kind: "human", currentPath: "/market/floor/" }, { nounId: 3, kind: "human", currentPath: "/" }], waves: [] }) });
  assert.equal(states.length, 1);
  assert.equal(states[0].total, 2);

  // PointCast's applyWave reads patch.to and publishes {fromNoun, toNoun} in the snapshot.
  assert.equal(api.wave(14), false);
  const send = sock.send;
  sock.send = () => { throw Error("socket closing"); };
  assert.equal(api.wave(3), false);
  sock.send = send;
  assert.equal(api.wave(3), true);
  assert.equal(api.wave(3), false);
  const wave = sock.sent[1];
  assert.deepEqual(wave, { type: "wave", to: 3, emoji: "👋" });
  sock.onmessage({ data: JSON.stringify({ humans: 2, agents: 0, sessions: states[0].sessions,
    waves: [{ fromNoun: 14, toNoun: wave.to, emoji: wave.emoji, at: 1700000000000 }] }) });
  assert.equal(states.at(-1).waves[0].toNoun, 3);
  await w.run(2500);
  assert.equal(api.wave(3), false);
  await w.run(100);
  assert.equal(api.wave(3), true);

  // Switch noun re-identifies
  assert.equal(api.setNounId(99), true);
  assert.equal(sock.sent.at(-1).type, "identify");
  assert.equal(sock.sent.at(-1).nounId, 99);

  // Keepalive ping at 30s
  await w.run(30000);
  assert.ok(sock.sent.some((m) => m.type === "ping"));

  // Hibernation after 60s hidden, reconnect on visible
  w.document.hidden = true;
  w.visHandler();
  await w.run(61000);
  assert.equal(sock.closed, true);
  w.document.hidden = false;
  w.visHandler();
  assert.equal(w.socks.length, 2);

  api.close();
  assert.equal(w.jobs.length, 0);
});

test("presence: opening another page doesn't make you another person", async () => {
  const P = await loadPresence();
  const visit = (sock) => new URL(sock.url).searchParams.get("sid");
  const tab = fakeWindow("officenoun.xyz", "", "/");
  P.connect({ nounId: 14 }, tab);
  P.connect({ nounId: 14 }, tab);
  assert.match(visit(tab.socks[0]), /^[0-9a-z]{16}$/);
  assert.equal(visit(tab.socks[1]), visit(tab.socks[0]), "the next page in the same tab is the same visit");

  const other = fakeWindow("officenoun.xyz", "", "/");
  P.connect({ nounId: 14 }, other);
  assert.notEqual(visit(other.socks[0]), visit(tab.socks[0]), "another tab is another visit");

  for (const junk of ["", "short", "<script>alert(1)</script>", "ABCDEFGHIJKLMNOP", "a".repeat(17)]) {
    const w = fakeWindow("officenoun.xyz");
    w.sessionStorage.getItem = (k) => (k === "on:presence:visit" ? junk : null);
    P.connect({ nounId: 14 }, w);
    assert.match(visit(w.socks[0]), /^[0-9a-z]{16}$/);
    assert.notEqual(visit(w.socks[0]), junk);
  }

  const blocked = fakeWindow("officenoun.xyz");
  Object.defineProperty(blocked, "sessionStorage", { get() { throw Error("storage is off"); } });
  P.connect({ nounId: 14 }, blocked);
  assert.match(visit(blocked.socks[0]), /^[0-9a-z]{16}$/);
});

test("presence: says goodbye when the page closes, and comes back with the Back button", async () => {
  const P = await loadPresence();
  const w = fakeWindow("officenoun.xyz");
  const ears = {};
  w.addEventListener = (ev, fn) => { ears[ev] = fn; };
  w.removeEventListener = (ev, fn) => { if (ears[ev] === fn) delete ears[ev]; };
  const pending = P.connect({ nounId: 14 }, w);
  w.socks[0].onopen();
  const api = await pending;

  ears.pagehide({ persisted: true });
  assert.equal(w.socks[0].closed, true);
  assert.equal(w.jobs.length, 0, "nothing's left running, so it can't dial again by itself");
  assert.equal(api.wave(3), false);

  // an ordinary first showing isn't a return
  ears.pageshow({ persisted: false });
  assert.equal(w.socks.length, 1);
  ears.pageshow({ persisted: true });
  assert.equal(w.socks.length, 2);
  assert.equal(w.socks[1].url, w.socks[0].url, "the same visit as before");
  w.visHandler();
  assert.equal(w.socks.length, 2, "being shown and being looked at only dials once");
  w.socks[1].onopen();
  assert.equal(w.socks[1].sent[0].nounId, 14);

  api.close();
  assert.equal(w.jobs.length, 0);
  assert.deepEqual(Object.keys(ears), []);
});

test("presence: a page cached during its first dial has a fresh timeout on return", async () => {
  const P = await loadPresence();
  for (const connectOnReturn of [true, false]) {
    const w = fakeWindow("officenoun.xyz");
    const ears = {};
    w.addEventListener = (ev, fn) => { ears[ev] = fn; };
    const pending = P.connect({ nounId: 14 }, w);
    w.document.hidden = true;
    ears.pagehide({ persisted: true });
    assert.equal(w.jobs.length, 0, "no timeout runs while cached");
    await w.run(10000);
    ears.pageshow({ persisted: true });
    assert.equal(w.socks.length, 1, "wait for the tab to be visible");
    w.document.hidden = false;
    w.visHandler();
    assert.equal(w.socks.length, 2);
    if (connectOnReturn) {
      w.socks[1].onopen();
      const api = await pending;
      assert.equal(api.getNounId(), 14);
      api.close();
    } else {
      await w.run(8100);
      assert.equal(await pending, null, "the new attempt is still bounded");
    }
    assert.equal(w.jobs.length, 0);
  }
});

test("presence: refuses non-allowlisted hosts and fails quietly when unreachable", async () => {
  const P = await loadPresence();
  for (const [host, search, expected] of [
    ["officenoun.xyz", "", true],
    ["www.officenoun.xyz", "", true],
    ["preview.officenoun.pages.dev", "", true],
    ["localhost", "", false],
    ["localhost", "?presence=live", true],
    ["example.com", "", false],
    ["officenoun.xyz.evil.com", "", false]
  ]) {
    assert.equal(P.allowedHost({ location: { hostname: host, search } }), expected, host + search);
  }

  const dead = fakeWindow("officenoun.xyz");
  const p = P.connect({}, dead);
  await dead.run(9000);
  assert.equal(await p, null);
  assert.equal(dead.jobs.length, 0);
});

test("presence: long desk passes bounded actions on the same connection and cancels immediately", async () => {
  const P = await loadPresence(), w = fakeWindow("officenoun.xyz", "", "/");
  const ac = new AbortController(), packets = [], opens = [];
  const pending = P.connect({ abort: ac.signal, open: (e) => opens.push(e), packet: (s) => packets.push(s) }, w);
  const sock = w.socks[0];
  sock.onopen();
  const api = await pending;
  assert.equal(api, opens[0].api);
  assert.equal(opens[0].prefix, new URL(sock.url).searchParams.get("sid").slice(0, 8));
  const point = { x: 2, y: 10000, hue: 350, text: "not sent" };
  for (const event of ["fx:bell", "fx:stamp:12:2:9", "wall:12:2:9", "unstamp:9"]) assert.equal(api.signal(event, point), true);
  assert.deepEqual(sock.sent[1], { type: "signal", event: "fx:bell", x: 2, y: 10000, hue: 350 });
  for (const event of ["fx:unknown", "look:100", "fx:<script>", "away", "unstamp:-1", "wall:4:b:9"]) assert.equal(api.signal(event, point), false);
  for (const p of [{ x: -1 }, { hue: 360 }, { y: "1" }, { x: 1e9 }]) assert.equal(api.signal("fx:plane", { ...point, ...p }), false);
  sock.onmessage({ data: "{}" });
  sock.onmessage({ data: "x".repeat(200001) });
  ac.abort();
  assert.ok(sock.closed);
  sock.onmessage({ data: "stale" });
  assert.equal(api.signal("fx:bell", point), false);
  assert.deepEqual(packets, ["{}"]);
  assert.equal(w.jobs.length, 0);
  assert.equal(w.visHandler, null);
  assert.equal(await P.connect({ abort: ac.signal }, w), null);
  assert.equal(w.socks.length, 1);
});

test("presence: a background tab does not check in before it is seen", async () => {
  const P = await loadPresence(), w = fakeWindow("officenoun.xyz");
  w.document.hidden = true;
  const pending = P.connect({}, w);
  await w.run(90000);
  assert.equal(w.socks.length, 0);
  w.document.hidden = false;
  w.visHandler();
  assert.equal(w.socks.length, 1);
  w.socks[0].onopen();
  (await pending).close();
});

test("presence: switching to solo before the socket opens cancels even a pending retry", async () => {
  const P = await loadPresence(), w = fakeWindow("officenoun.xyz"), ac = new AbortController();
  const pending = P.connect({ abort: ac.signal }, w);
  ac.abort();
  assert.equal(await pending, null);
  w.socks[0].onopen();
  await w.run(60000);
  assert.equal(w.socks.length, 1);
  assert.equal(w.socks[0].closed, true);
  assert.equal(w.socks[0].sent.length, 0);
  assert.equal(w.jobs.length, 0);
});

test("presence: the dock clears a wave without CSS animation or another room update", async () => {
  const P = await loadPresence(), w = fakeWindow("officenoun.xyz", "", "/arcade/");
  function element() {
    return {
      children: [], setAttribute() {}, addEventListener() {},
      appendChild(child) { this.children.push(child); child.parentNode = this; },
      get firstChild() { return this.children[0]; },
      removeChild(child) { this.children.splice(this.children.indexOf(child), 1); child.parentNode = null; },
      remove() { this.parentNode?.removeChild(this); }
    };
  }
  Object.assign(w.document, { body: element(), createElement: element, getElementById: () => null });
  const waves = (node) => [...node.children.flatMap(waves), node]
    .filter((item) => item.className === "on-presence__wave");
  w.sessionStorage.setItem("on:presence:noun", "14");
  P.mount(w);
  const sock = w.socks[0];
  sock.onopen();
  await w.run(0);
  const packet = { data: JSON.stringify({
    humans: 2, agents: 0, sessions: [{ nounId: 14 }, { nounId: 3 }],
    waves: [{ fromNoun: 3, toNoun: 14, at: 1700000000000 }]
  }) };
  sock.onmessage(packet);
  assert.equal(waves(w.document.body).length, 1);
  await w.run(1000);
  sock.onmessage(packet);
  assert.equal(waves(w.document.body).length, 1);
  await w.run(1300);
  assert.equal(waves(w.document.body).length, 0, "a redraw must not extend a greeting forever");
});

test("presence: static security invariants and template wiring", async () => {
  const js = await read("public/presence/office-presence.js");
  const css = await read("public/presence/office-presence.css");
  const tpl = await read("src/index.template.html");
  assert.doesNotMatch(js, /innerHTML|insertAdjacentHTML|document\.write|localStorage|eval\(/);
  const hosts = [...new Set([...js.matchAll(/wss?:\/\/([^/"'\s]+)/g)].map((m) => m[1]))];
  assert.deepEqual(hosts, ["pointcast.xyz"]);
  assert.match(css, /\.on-presence__desk/);
  assert.match(tpl, /presence\/office-presence\.css/);
  assert.match(tpl, /presence\/office-presence\.js/);
});

test("one person is one person, and nobody's told where anybody lives", async () => {
  const presence = await loadPresence();
  let dialled = 0; const frame = { location: { hostname: "officenoun.xyz", pathname: "/track/", search: "" }, document: { body: {}, getElementById: () => null }, WebSocket: function () { dialled++; } };
  frame.self = frame; frame.top = {}; assert.equal(presence.mount(frame), null); assert.equal(dialled, 0, "a page inside a page doesn't check in");
  assert.doesNotMatch(presence.peerTitle({ nounId: 3, kind: "human", currentPath: "/", country: "US" }), /US/);
});

test("pages that promise nobody's counting are left alone when the site's built", async () => {
  const build = await readFile(new URL("../scripts/build.mjs", import.meta.url), "utf8"), list = new Set(JSON.parse(`[${/const UNSEEN = new Set\(\[([\s\S]*?)\]\)/.exec(build)[1]}]`)), promise = new RegExp(/const PROMISE = \/(.*?)\/i;/.exec(build)[1], "i");
  for (const p of ["kit/passport", "open", "tv", "settle", "just-now", "ducks", "useful", "grievances", "privacy"]) { const html = await readFile(new URL(`../public/${p}/index.html`, import.meta.url), "utf8"); assert.ok(list.has(p) || promise.test(html), p); }
  assert.match(await readFile(new URL("../public/privacy/index.html", import.meta.url), "utf8"), /small dock in the corner/);
});

test("a page can borrow the room without the dock, and the gallery does", async () => {
  const js = await read("public/presence/office-presence.js"), run = (quiet) => { let asked = 0; const w = { location: { hostname: "officenoun.xyz", pathname: "/", search: "" }, setTimeout, clearTimeout, document: { readyState: "complete", body: {}, currentScript: { hasAttribute: (a) => quiet && a === "data-quiet", getAttribute: () => "" }, getElementById: () => { asked++; return {}; } } }; w.window = w; vm.runInContext(js, vm.createContext(w)); return [asked, typeof w.OfficePresence?.connect]; };
  assert.deepEqual(run(true), [0, "function"]); assert.equal(run(false)[0], 1);
  assert.match(await read("public/live/walls/walls.js"), /dataset\.quiet/); assert.match(await read("public/live/walls/index.html"), /whoever else has this page open right now/);
});

test("cookie-free page counts respect quiet pages, strict-CSP pages, and the privacy page", async () => {
  const build = await read("scripts/build.mjs");
  const headers = await read("public/_headers");
  const privacy = await read("public/privacy/index.html");
  assert.match(build, /https:\/\/pointcast\.xyz\/visits\.js" defer><\/script>/);
  const skip = new Set(JSON.parse(`[${/const VISITS_SKIP = new Set\(\[([\s\S]*?)\]\)/.exec(build)[1]}]`));
  for (const m of headers.matchAll(/^\/([\w/-]+)\/\*\r?\n(?:[ \t]+.+\r?\n)*?[ \t]+Content-Security-Policy:[^\n]*script-src 'self'/gm)) {
    assert.ok(skip.has(m[1]), `strict script-src 'self' route /${m[1]}/* must be in VISITS_SKIP`);
  }
  assert.doesNotMatch(privacy, /no analytics/i);
  assert.match(privacy, /plain daily page count at <a href="https:\/\/pointcast\.xyz\/privacy">pointcast\.xyz<\/a>/);
  try {
    const home = await read("dist/index.html");
    assert.equal((home.match(/https:\/\/pointcast\.xyz\/visits\.js/g) || []).length, 1);
    for (const p of ["privacy", "settle", "just-now", "interns", "pocket", "greenhouse", "day", "clubs"]) {
      const html = await read(`dist/${p}/index.html`);
      assert.doesNotMatch(html, /pointcast\.xyz\/visits\.js/, `dist/${p}/index.html must stay uncounted`);
    }
    const report = await read("dist/annual-report/index.html");
    assert.doesNotMatch(report, /office-presence\.(js|css)/, "keep save and share clear of the floating dock");
    assert.equal((report.match(/https:\/\/pointcast\.xyz\/visits\.js/g) || []).length, 1);
  } catch (err) {
    if (err.code !== "ENOENT") throw err;
  }
});

test("the dock starts folded on a phone and on the channel's page, and after that it's up to you", async () => {
  const { startsTucked } = await loadPresence();
  assert.equal(startsTucked(null, 390, "/wall/"), true); assert.equal(startsTucked(null, 1280, "/wall/"), false);
  for (const p of ["/live/", "/live", "/live/roll-call/"]) assert.equal(startsTucked(null, 1280, p), true, p);
  assert.equal(startsTucked(null, 1280, "/lively/"), false);
  assert.equal(startsTucked("0", 1280, "/live/"), false); assert.equal(startsTucked("0", 390, "/wall/"), false); assert.equal(startsTucked("1", 1280, "/wall/"), true);
});
