import test from "node:test";
import assert from "node:assert/strict";
import { seats, move, cleanName, who, GONE, ROOM } from "../live-lib/open/seats.js";
import { JOBS, FALLBACK } from "../live-lib/open/jobs.js";

const NINE = Date.parse("2027-01-04T09:00:00-08:00"), at = (min) => (NINE + min * 60000) / 1000;
let n = 0;
/* one note the way the Loom sends it back, some minutes after nine */
const note = (min, name, body, more = {}) => ({ id: `m_${++n}`, seq: n, at: new Date(NINE + min * 60000).toISOString(), from: { name, kind: "human" }, kind: "note", body, parent: null, via: null, hidden: false, ...more });
const names = (list) => list.map((s) => s.name);

test("in, done and out, in the shape board() takes", () => {
  const room = [note(0, "ana", "in inbox"), note(1, "sam", "in the report"), note(5, "ana", "done inbox")];
  assert.deepEqual(seats(room, at(6)), [
    { seat: 1, name: "ana", job: "inbox", staff: false, done: true },
    { seat: 2, name: "sam", job: "the report", staff: false, done: false }
  ]);
  assert.deepEqual(names(seats([...room, note(7, "ana", "out")], at(8))), ["sam"]);
  assert.equal(ROOM, "#open-office");
});

test("a new job after a finished one takes the gold off, and it's the same desk", () => {
  const [s] = seats([note(0, "ana", "in inbox"), note(5, "ana", "done inbox"), note(6, "ana", "in taxes")], at(7));
  assert.deepEqual(s, { seat: 1, name: "ana", job: "taxes", staff: false, done: false });
});

test("forty minutes without a move and they've gone, and any move starts it again", () => {
  const room = [note(0, "ana", "in inbox")];
  assert.equal(GONE, 40 * 60 * 1000);
  assert.equal(seats(room, at(39.9)).length, 1);
  assert.equal(seats(room, at(40)).length, 0);
  assert.equal(seats([...room, note(30, "ana", "in inbox")], at(69)).length, 1);
  assert.equal(seats([...room, note(30, "ana", "done inbox")], at(70)).length, 0);
});

test("nobody changes desks because somebody else left", () => {
  const room = [note(0, "ana", "in inbox"), note(1, "sam", "in code"), note(2, "mo", "in a song"), note(3, "ana", "out")];
  assert.deepEqual(seats(room, at(4)).map((s) => [s.seat, s.name]), [[2, "sam"], [3, "mo"]]);
  assert.deepEqual(seats([...room, note(5, "ines", "in a plan")], at(6)).map((s) => [s.seat, s.name]), [[1, "ines"], [2, "sam"], [3, "mo"]]);
  /* somebody timing out frees a desk too, at the moment they did */
  const later = [note(0, "ana", "in inbox"), note(1, "sam", "in code"), note(30, "sam", "in code"), note(41, "mo", "in a song")];
  assert.deepEqual(seats(later, at(42)).map((s) => [s.seat, s.name]), [[1, "mo"], [2, "sam"]]);
});

test("an hour of the room says the same people as all of it, in the order they came", () => {
  const room = [];
  for (let i = 0; i < 120; i++) room.push(note(i, `p${i % 17}`, i % 5 === 4 ? "out" : i % 3 ? "in code" : "done code"));
  const hour = room.filter((m) => Date.parse(m.at) >= NINE + 60 * 60000);
  assert.deepEqual(names(seats(hour, at(120))).sort(), names(seats(room, at(120))).sort());
  assert.deepEqual(seats(room.toReversed(), at(120)), seats(room, at(120)));
});

test("jobs only come off the list", () => {
  for (const j of [...JOBS, FALLBACK]) assert.equal(seats([note(0, "ana", `in ${j}`)], at(1))[0].job, j);
  assert.equal(seats([note(0, "ana", "In  The   REPORT")], at(1))[0].job, "the report");
  assert.equal(seats([note(0, "ana", "!in buying everybody a coin")], at(1))[0].job, FALLBACK);
  assert.deepEqual(seats([note(0, "ana", "in my opinion the horse was robbed")], at(1)), []);
  assert.equal(seats([note(0, "ana", "!in my tax return")], at(1))[0].job, "taxes");
  assert.equal(seats([note(0, "ana", "in inbox"), note(1, "ana", "done")], at(2))[0].job, "inbox");
});

test("anybody else talking in the room isn't a move", () => {
  for (const body of ["hello", "", "outside for a bit", "done-ish", "out of milk", "in", "i'm in inbox"]) assert.equal(move(note(0, "ana", body)), null, body);
  for (const more of [{ hidden: true }, { via: { address: "#x" } }, { parent: "m_1" }, { at: "never" }]) assert.equal(move(note(0, "ana", "in inbox", more)), null);
  assert.deepEqual(seats([null, {}, 7, "in inbox"], at(1)), []);
  for (const nothing of [null, undefined, {}, [], { messages: "no" }]) assert.deepEqual(seats(nothing, at(1)), []);
});

test("names go through the filter on the way out, and the ones that don't pass are only a desk", () => {
  const rude = ["shit", "Jane Doe", "a@b.com", "$PEPE", "buy my coin", "www.x.com", "kill myself", "officenoun"];
  for (const name of rude) {
    assert.notEqual(cleanName(name).why, "", name);
    assert.deepEqual(seats([note(0, name, "in inbox")], at(1)), [{ seat: 1, name: "desk 1", job: "inbox", staff: false, done: false }], name);
  }
  for (const name of ["ana", "Sam", "mo", "ゆき", "José", "o'brien", "desk 4", "r2"]) assert.equal(cleanName(name).why, "", name);
  assert.deepEqual(cleanName("  ana  "), { name: "ana", why: "", long: false });
  /* sent some other way, with too many letters. what's left after the cut is looked at again */
  assert.equal(seats([note(0, "bartholomew", "in code")], at(1))[0].name, "bartholome");
  for (const nobody of ["", null, "somebody", "Anonymous"]) assert.equal(seats([note(0, nobody, "in code")], at(1))[0].name, "desk 1");
});

test("desk 4 sits at desk 4, if it's empty", () => {
  assert.deepEqual(seats([note(0, "ana", "in code"), note(1, "desk 4", "in taxes")], at(2)).map((s) => [s.seat, s.name]), [[1, "ana"], [4, "desk 4"]]);
  const full = ["a", "b", "c", "d"].map((x, i) => note(i, x, "in code"));
  assert.deepEqual(seats([...full, note(5, "desk 4", "in taxes")], at(6)).at(-1), { seat: 5, name: "desk 5", job: "taxes", staff: false, done: false });
  /* nobody gets to make the board a thousand pages long */
  assert.equal(seats([note(0, "desk 9999", "in taxes")], at(1))[0].seat, 1);
});

test("an ai says so, and isn't mistaken for a person with the same name", () => {
  const list = seats([note(0, "sam", "in code"), note(1, "sam", "in reading", { from: { name: "sam", kind: "agent" } }), note(2, "sam", "out")], at(3));
  assert.deepEqual(list, [{ seat: 2, name: "sam", job: "reading", staff: true, done: false }]);
  assert.equal(who("Sam "), who("sam")); assert.notEqual(who("sam"), who("sam", "ai"));
});

test("what the desk takes down stays down", () => {
  const a = note(0, "ana", "in code"), b = note(1, "sam", "in code");
  assert.deepEqual(names(seats({ messages: [a, b], ops: [{ op: "hide", id: a.id }] }, at(2))), ["sam"]);
  assert.deepEqual(names(seats({ messages: [a, b] }, at(2), [b.id])), ["ana"]);
});

test("notes in, seats out: the notes aren't changed, and it's the same answer twice", () => {
  const room = Object.freeze([note(1, "sam", "in code"), note(0, "ana", "in inbox")].map(Object.freeze));
  assert.deepEqual(seats(room, at(2)), seats(room, at(2)));
});

test("an ai can say what it made when it's done, and a person's link stays in the room", () => {
  const clerk = { from: { name: "clerk", kind: "agent" } }, link = "https://officenoun.xyz/clock-in";
  const room = [note(0, "clerk", "!in admin", clerk), note(1, "ana", "!in inbox"), note(5, "clerk", `!done ${link}`, clerk), note(6, "ana", `!done ${link}`)];
  assert.deepEqual(seats(room, at(7)), [
    { seat: 1, name: "clerk", job: "admin", staff: true, done: true, link },
    { seat: 2, name: "ana", job: "inbox", staff: false, done: true }
  ]);
  /* sitting down to something else puts it away */
  assert.equal("link" in seats([...room, note(8, "clerk", "!in code", clerk)], at(9))[0], false);
});

test("done from somebody who never sat down is only talk, and so is out", () => {
  assert.deepEqual(seats([note(0, "ana", "done"), note(1, "sam", "!done"), note(2, "mo", "out")], at(3)), []);
  /* with the job on it, it's somebody whose first note we didn't get */
  assert.deepEqual(seats([note(0, "ana", "done inbox")], at(1)), [{ seat: 1, name: "ana", job: "inbox", staff: false, done: true }]);
});
