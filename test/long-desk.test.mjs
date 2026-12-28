// Test the generated homepage bundle without a network connection or browser.
import { fileURLToPath } from "node:url";
import { readFile } from "node:fs/promises";
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import "../public/office-traits.js";
import "../public/office-noun.js";
import { buildLongDesk } from "../scripts/long-desk.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const { script, template } = await buildLongDesk(root);
const home = await readFile(new URL("../src/index.template.html", import.meta.url), "utf8");
const beforeMount = script.indexOf("/* Enhance the home portrait");
assert.ok(beforeMount > 0);
const data = new Map();
let now = 1000;
const env = vm.createContext({
  OfficeNoun: globalThis.OfficeNoun, AbortController,
  performance: { now: () => now },
  window: { localStorage: { setItem: (key, value) => data.set(key, value), getItem: (key) => data.get(key) } },
  document: { hidden: false, createElement: () => ({}) },
  setTimeout, clearTimeout, setInterval, clearInterval,
});
const { BAR_KEYS, THINGS, TUNES, TRAY, ADMITTED, CARVED, Duet, StampLayer, OfficeRoom, dayOf, gridOf } =
  vm.runInContext(script.slice(0, beforeMount) + "\nreturn ({ BAR_KEYS, THINGS, TUNES, TRAY, ADMITTED, CARVED, Duet, StampLayer, OfficeRoom, dayOf, gridOf }); })()", env);

test("the home desk shares the existing connection and has a static alternative", () => {
  assert.match(home, /id="long-desk" hidden/);
  assert.match(home, /data-office-noun/);
  assert.match(home, /presence\/office-presence\.js[^>]*data-quiet defer/);
  assert.equal(home.match(/presence\/office-presence\.js/g).length, 1);
  assert.match(template, /href="#explore"/);
  assert.match(template, /data-who="solo"/);
  assert.match(script, /OfficePresence\.connect/);
  assert.doesNotMatch(script + template, /front-door-test|pretend|demo|new WebSocket|innerHTML|document\.write/i);
});

test("all eight keys, twelve stamp designs and the daily portrait are ready", () => {
  assert.equal(TRAY.length, 12);
  assert.equal(new Set(TRAY).size, 12);
  assert.equal(CARVED[ADMITTED].n, "THE OFFICE");
  assert.deepEqual(Array.from(THINGS, (t) => t.id), Array.from(BAR_KEYS));
  for (const key of BAR_KEYS) assert.equal(TUNES[key].length, 4);
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 18, 42, 127, 1000]) {
    const { grid } = gridOf(n);
    assert.equal(grid.length, 32);
    assert.ok(grid.every((row) => row.length === 32));
    assert.ok(grid.flat().filter(Boolean).length > 100);
  }
});

test("every shared desk stamp draws without the pad or any loaded images", () => {
  const printed = [];
  const brush = new Proxy({
    measureText: () => ({ width: 15 }),
    fillText: text => printed.push(text),
  }, { get: (target, key) => target[key] ?? (() => {}) });
  for (const k of [...TRAY, ADMITTED]) CARVED[k].draw(brush, { d: 0 });
  assert.ok(printed.includes("JAN 1, 1970"));
  assert.doesNotMatch(script, /StampArchive|StampFaces|STAMP_MAKERS/);
});

test("a duet takes two different players in a five-second window", () => {
  const duet = new Duet({}), pairs = [];
  duet.play = (a, b) => pairs.push([a.key, b.key]);
  const hit = (key, after) => { now += after; return duet.heard({ key, id: "bell" }); };
  assert.equal(hit("a", 0), false);
  assert.equal(hit("a", 500), false);
  assert.equal(hit("b", 5001), false);
  assert.equal(hit("c", 5000), true);
  assert.deepEqual(pairs, [["b", "c"]]);
  duet.until = now + 5000;
  assert.equal(hit("d", 1), false);
  duet.reset();
  assert.equal(hit("a", 20), false);
});

test("the date stamp follows Pacific midnight, in both winter and summer", () => {
  for (const iso of ["2026-12-28T08:00Z", "2026-07-15T07:00Z"]) {
    const at = Date.parse(iso);
    assert.equal(dayOf(at), dayOf(at - 1) + 1);
    assert.equal(dayOf(at), Math.floor(at / 86400000));
  }
});

test("phone and desktop stamp anchors round-trip across the portrait", () => {
  const unit = [0, .3, .7, 1];
  for (const pixels of [[0, 64, 256, 320], [0, 424, 776, 1200]]) {
    for (let i = 0; i <= 100; i++) {
      const x = i / 100, pos = StampLayer.slide(x, unit, pixels);
      assert.ok(Math.abs(StampLayer.slide(pos, pixels, unit) - x) < 1e-9);
    }
  }
});

test("saved impressions are bounded, validated and contain no room identity", () => {
  const layer = new StampLayer({}, {}), key = "on:desk:prints";
  const p = { k: TRAY[0], ink: 2, turn: 7, day: 20000, x: .75, y: .5 };
  data.set(key, "not JSON");
  assert.equal(layer.kept().length, 0);
  data.set(key, JSON.stringify([null, 1, { ...p, k: -1 }, { ...p, ink: 9 }, { ...p, y: 20 }, { ...p, day: -2 }, p]));
  assert.equal(layer.kept().length, 1);
  layer.keep(Array.from({ length: 83 }, (_, n) => ({ ...p, by: "participant", n })));
  assert.equal(layer.kept().length, 40);
  assert.deepEqual(JSON.parse(data.get(key))[0], p);
  const restored = [];
  layer.add = (mark) => restored.push(mark);
  layer.bringBack();
  assert.equal(new Set(restored.map((mark) => mark.n)).size, restored.length, "repeated impressions are distinct");
});

test("undo wins over a delayed or replayed stamp, scoped to its sender", () => {
  const layer = new StampLayer({}, { append() {} });
  layer.draw = () => {};
  layer.takeBack("guestA", 42);
  assert.equal(layer.add({ by: "guestA", n: 42 }), null);
  assert.ok(layer.add({ by: "guestB", n: 42 }));
  assert.equal(layer.add({ by: "guestB", n: 42 }), null);
  assert.equal(layer.prints.length, 1);
});

function fixture() {
  const events = [];
  const on = Object.fromEntries(["people", "status", "press", "wave", "wall", "unstamp"]
    .map((name) => [name, (...args) => events.push([name, ...args])]));
  const room = Object.assign(Object.create(OfficeRoom.prototype), {
    first: true, me: 20, short: "mine1234", on, seen: new Set(), waves: new Set(), handoffs: new Map(), sent: [],
  });
  return { room, events };
}
test("server snapshots distinguish bots, preserve separate seats and never echo prior actions", () => {
  const { room, events } = fixture();
  const sessions = [null, { nounId: 20, joinedAt: "a" }, { nounId: 20, joinedAt: "b" }, { nounId: 4, kind: "agent", joinedAt: "c" }];
  const signal = { id: "old", event: "fx:bell", fromNoun: 20, sid: "guest111" };
  const packet = (signals) => JSON.stringify({ sessions, you: { joinedAt: "a" }, signals });
  room.read(packet([signal]));
  assert.equal(events.filter(([name]) => name === "press").length, 0);
  const people = events.find(([name]) => name === "people")[1];
  assert.deepEqual(Array.from(people, (p) => p.kind), ["person", "person", "bot"]);
  const next = packet([signal, { ...signal, id: "mine", sid: room.short }, { ...signal, id: "new" }]);
  room.read(next); room.read(next);
  assert.equal(events.filter(([name]) => name === "press").length, 1);
});
test("untrusted signals are bounded, only tray designs enter a room", () => {
  const { room, events } = fixture();
  const input = (event, more = {}) => room.heard({ event, fromNoun: 4, sid: "guest111", ...more });
  for (const bad of ["fx:fog", "wall:0:0", "wall:" + ADMITTED + ":0:1", "fx:stamp:-1:0:12", "fx:stamp:" + TRAY[0] + "::3", "fx:stamp:" + TRAY[0] + ":5:3", "unstamp:-1"]) input(bad);
  input("fx:bell", { sid: {} });
  input("fx:plane", { fromNoun: 0 });
  assert.equal(events.length, 0);
  input("wall:" + TRAY[1] + ":1:123", { x: -3, y: 12345, hue: 183 });
  assert.equal(events.length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(events[0][1])), { by: "guest:guest111", k: TRAY[1], ink: 1, n: 123, x: 0, y: 1, turn: 3 });
});
test("presses leave room for undo, undo cancels a pending handoff", () => {
  const { room } = fixture(), sent = [];
  room.first = false;
  room.api = { signal(event) { sent.push(event); return true; } };
  for (let i = 0; i < 80; i++) room.signal("wall:1:2:3", {}, 10);
  assert.equal(sent.length, 12);
  room.handOver([{ by: "me", shared: true, n: 19 }]);
  assert.ok(room.handoffs.has(19));
  assert.ok(room.unstamp(19));
  assert.ok(!room.handoffs.has(19));
  assert.equal(sent.at(-1), "unstamp:19");
  for (let i = 0; i < 40; i++) room.signal("fx:bell");
  assert.equal(sent.length, 22);
});

test("stamps stay local before joining and only deliberately shared prints reach a later arrival", () => {
  const { room, events } = fixture();
  room.api = { signal() { return true; } };
  const mark = { id: "stamp", x: .45, y: .67, hue: 170, more: [TRAY[0], 1, 6] };
  assert.equal(room.press(mark), false);
  room.read('{"sessions":[]}');
  assert.equal(room.press(mark), true);
  room.handOver([{ by: "kept", n: 2 }, { by: "me", shared: false, n: 3 }, { by: "me", shared: true, n: 6 }]);
  assert.deepEqual([...room.handoffs.keys()], [6]);
  room.offline();
  assert.equal(room.press(mark), false);
  room.heard({ event: "wall:" + TRAY[0] + ":0:3", sid: "me", fromNoun: 8 });
  assert.equal(events.at(-1)[1].by, "guest:me", "a sender prefix cannot impersonate local ink on the visitor card");
});

test("solo mode seats only this visitor and never connects", () => {
  const { events, room: { on } } = fixture();
  const solo = new OfficeRoom(41, on, false);
  assert.equal(events.length, 2);
  assert.equal(events[0][1].length, 1);
  assert.equal(events[0][1][0].nounId, 41);
  assert.deepEqual(events[1], ["status", "solo"]);
  assert.equal(solo.press({ id: "bell" }), false);
  solo.close();
});

test("disconnect clears seats and reconnect starts with a quiet first snapshot", () => {
  const { room, events } = fixture();
  const raw = JSON.stringify({ sessions: [{ nounId: 55, joinedAt: "b" }], signals: [] });
  room.read(raw);
  room.handOver([{ by: "me", shared: true, n: 7 }]);
  assert.equal(room.handoffs.size, 1);
  room.offline();
  assert.equal(room.handoffs.size, 0);
  assert.equal(events.at(-2)[1].length, 1);
  assert.equal(events.at(-1)[1], "out");
  room.read(raw);
  assert.equal(events.at(-1)[2], true);
  assert.equal(events.at(-1)[1].length, 2);
});
