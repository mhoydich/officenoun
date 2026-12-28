import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

async function loadPresence(extra = {}) {
  const code = await readFile(new URL("../public/kit/presence.js", import.meta.url), "utf8");
  assert.doesNotMatch(code, /innerHTML|insertAdjacentHTML|document\.write|\beval\(/);
  const store = new Map();
  const target = new EventTarget();
  const sandbox = {
    crypto,
    URL,
    CustomEvent,
    Date,
    Math,
    Number,
    String,
    Object,
    Array,
    JSON,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    location: { hostname: "officenoun.xyz", pathname: "/open/" },
    sessionStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
    },
    addEventListener: target.addEventListener.bind(target),
    dispatchEvent: target.dispatchEvent.bind(target),
    ...extra,
  };
  sandbox.window = sandbox;
  vm.runInNewContext(code, sandbox);
  return sandbox.TownPresence;
}

class FakeWebSocket extends EventTarget {
  constructor(url) {
    super();
    this.url = url;
    this.readyState = 0;
    this.sent = [];
    FakeWebSocket.last = this;
  }
  open() {
    this.readyState = 1;
    this.dispatchEvent(new Event("open"));
  }
  receive(obj) {
    const ev = new Event("message");
    ev.data = JSON.stringify(obj);
    this.dispatchEvent(ev);
  }
  send(raw) {
    this.sent.push(JSON.parse(raw));
  }
  close() {
    this.readyState = 3;
    this.dispatchEvent(new Event("close"));
  }
}

test("presence normalizes PointCast live snapshots and formats calm room lines", async () => {
  const P = await loadPresence();
  const st = P._test.normalizeState({
    humans: 3,
    agents: 2,
    sessions: [{ nounId: 453, kind: "human", mood: "curious", currentPath: "/", country: "US" }],
    rooms: [{ site: "officenoun.xyz", room: "/open", label: "the open office", humans: 2, agents: 1 }],
    tug: { humanPulls: 61, machinePulls: 19, knot: 0 },
  });
  assert.equal(st.humans, 3);
  assert.equal(st.agents, 2);
  assert.equal(st.rooms[0].url, "https://officenoun.xyz/open");
  assert.equal(
    P.formatLine(st, { site: "officenoun.xyz", room: "/open" }),
    "3 people here · 2 agents on shift · 3 in the open office",
  );
  assert.equal(P.formatLine({ humans: 0, agents: 0, sessions: [], rooms: [] }), "quiet right now");
});

test("presence connects cleanly, upgrades auth in-band after hello, and enforces typed frames", async () => {
  const P = await loadPresence();
  const seenStates = [];
  const seenPulses = [];
  const client = P.connect({
    hub: "wss://pointcast.xyz/api/presence",
    site: "officenoun.xyz",
    room: "/open",
    WebSocket: FakeWebSocket,
    authProvider: async ({ site, room, nonce }) => ({
      type: "badge",
      did: "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
      name: "mike",
      sig: `${site}:${room}:${nonce}`,
    }),
  });
  client.onState((s) => seenStates.push(s));
  client.onPulse((p) => seenPulses.push(p));

  const ws = FakeWebSocket.last;
  const parsedUrl = new URL(ws.url);
  assert.equal(parsedUrl.origin + parsedUrl.pathname, "wss://pointcast.xyz/api/presence");
  assert.equal(parsedUrl.searchParams.get("site"), "officenoun.xyz");
  assert.equal(parsedUrl.searchParams.get("room"), "/open");
  assert.equal(parsedUrl.searchParams.get("token"), null);

  ws.open();
  ws.receive({ type: "hello", nonce: "n-42" });
  await new Promise((r) => setTimeout(r, 10));
  assert.ok(ws.sent.some((m) => m.type === "badge" && m.sig === "officenoun.xyz:/open:n-42"));

  // Snapshot message updates state
  ws.receive({ humans: 4, agents: 1, sessions: [{ nounId: 12, kind: "human" }] });
  assert.equal(seenStates.at(-1).humans, 4);
  assert.equal(seenStates.at(-1).agents, 1);

  // Typed pulses & rate limit
  assert.equal(client.pulse("wave", 1), true);
  assert.equal(client.pulse("wave", 1), false); // rate-limited
  assert.equal(client.pulse("evil-kind", 1), false); // rejected

  // Incoming pulse
  ws.receive({ type: "pulse", kind: "wave", value: 1, from: "mike", nounId: 453 });
  assert.equal(seenPulses.length, 1);
  assert.equal(seenPulses[0].kind, "wave");

  // State update sanitizes visibility
  assert.equal(client.setState({ activity: "inbox", seat: 2, done: true, visible: "name" }), true);
  assert.ok(ws.sent.some((m) => m.type === "state" && m.activity === "inbox" && m.seat === 2 && m.done === true && m.visible === "name"));

  client.close();
  assert.equal(client.getMode(), "closed");
});

test("presence falls back to HTTP snapshot when WebSocket is unavailable", async () => {
  const P = await loadPresence({ WebSocket: undefined });
  const client = P.connect({
    snapshot: "https://pointcast.xyz/api/presence/snapshot",
    fetch: async () => Response.json({ humans: 2, agents: 1, sessions: [] }),
    pollMs: 60_000,
  });
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(client.getMode(), "poll");
  assert.equal(client.getState().humans, 2);
  assert.equal(client.getState().agents, 1);
  client.close();
});

test("safeWsUrl rejects non-wss on public hosts and allows ws on localhost", async () => {
  const P = await loadPresence();
  assert.equal(P._test.safeWsUrl("wss://pointcast.xyz/api/presence"), "wss://pointcast.xyz/api/presence");
  assert.equal(P._test.safeWsUrl("ws://pointcast.xyz/api/presence"), "");
  assert.equal(P._test.safeWsUrl("javascript:alert(1)"), "");

  const LocalP = await loadPresence({ location: { hostname: "localhost", pathname: "/" } });
  assert.equal(LocalP._test.safeWsUrl("ws://localhost:8788/api/presence"), "ws://localhost:8788/api/presence");
});

test("the floor is opt-in, uses an ephemeral Noun and never upgrades or polls another room", async () => {
  const doc = new EventTarget();
  doc.readyState = "complete";
  doc.querySelectorAll = sel => { assert.match(sel, /:not\(\[data-manual\]\)/); return []; };
  let signed = 0, fetched = 0;
  let clock = 1_800_000_000_000;
  const P = await loadPresence({ document: doc, Date: { now: () => clock }, TownPassport: { signPresenceFor() { signed++; } } });
  const opts = { floor: true, WebSocket: FakeWebSocket, authProvider() { signed++; }, fetch() { fetched++; } };
  const client = P.connect(opts);
  try {
    const ws = FakeWebSocket.last, u = new URL(ws.url);
    assert.equal(u.origin + u.pathname, "wss://pointcast.xyz/api/room");
    assert.equal(u.searchParams.get("url"), "/officenoun/floor");
    assert.deepEqual([...u.searchParams.keys()].sort(), ["sid", "url"]);
    ws.open();
    const identify = ws.sent[0];
    assert.deepEqual(identify, { type: "identify", kind: "human", nounId: identify.nounId, where: "officenoun", currentPath: "/kit/passport/" });
    assert.ok(identify.nounId > 0 && identify.nounId <= 1000);
    ws.receive({ type: "hello", nonce: "ignore" });
    assert.equal(signed, 0);
    assert.equal(client.setState({ visible: "name" }), false);
    assert.equal(client.pulse("wave"), false);
    const peer = identify.nounId === 7 ? 8 : 7;
    const waves = [];
    client.onPulse(p => waves.push(p.nounId));
    const state = { humans: 3, sessions: [identify, { kind: "human", nounId: 14 }, { kind: "human", nounId: peer }],
      waves: [{ fromNoun: 3333, toNoun: identify.nounId, at: clock },
        { fromNoun: peer, toNoun: 3333, at: clock },
        { fromNoun: peer, toNoun: identify.nounId, at: clock }] };
    ws.receive(state);
    ws.receive(state);
    assert.deepEqual(waves, [peer]);
    const send = ws.send;
    ws.send = () => { throw Error("socket closing"); };
    assert.equal(client.pulse("wave"), false);
    ws.send = send;
    assert.equal(client.pulse("wave"), true);
    assert.deepEqual(ws.sent.at(-1), { type: "wave", to: peer, emoji: "👋" });
    clock += 2500;
    assert.equal(client.pulse("wave"), false);
    clock += 100;
    assert.equal(client.pulse("wave"), true);
    doc.hidden = true;
    doc.dispatchEvent(new Event("visibilitychange"));
    assert.equal(ws.readyState, 3);
    assert.equal(client.getState(), null);
    doc.hidden = false;
    doc.dispatchEvent(new Event("visibilitychange"));
    const next = FakeWebSocket.last;
    assert.notEqual(next, ws);
    ws.receive({ humans: 99, sessions: [] });
    assert.equal(client.getState(), null);
    await client.refresh();
    assert.equal(fetched, 0);
    client.close();
    assert.equal(next.readyState, 3);
    const another = P.connect(opts);
    assert.notEqual(new URL(FakeWebSocket.last.url).searchParams.get("sid"), u.searchParams.get("sid"));
    another.close();
  } finally { client.close(); }
});
