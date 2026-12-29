// Exercise the site's real clock, fields, late arrival, running positions and photo finish.
import assert from "node:assert/strict";
import { createInterface } from "node:readline";
globalThis.window = globalThis;
for (const file of ["horses", "guests", "race", "calls", "track"]) await import("../../public/track/" + file + ".js");

const races = new Set();
let count = 0;
for await (const row of createInterface({ input: process.stdin })) {
  const [stamp, number, release, json] = row.split("\t");
  const ms = Number(stamp), n = RACE.raceNumber(ms);
  assert.equal(Number(number), n);
  assert.equal(Number(release), RACE.roundTime(RACE.round(n)));
  const hex = n.toString(16).padStart(8, "0").repeat(4) + "0123456789abcdef".repeat(2);
  const live = count++ % 2 === 0;
  const s = TRACK.at(ms, live ? { [n]: { hex, seen: RACE.start(n) + 145000 } } : {});
  const expected = {
    number: n, round: s.round, runs: s.runs, rests: s.rests, scene: s.scene, known: s.known,
    positions: s.horses.map(h => h.s ?? 0), order: s.order, next: s.next, ...s.then
  };
  if (s.result) Object.assign(expected, { result: s.result.order, times: RACE.run(n, hex).T });
  assert.deepEqual(JSON.parse(json), expected, "race " + n + " at " + s.t + "s, live " + live);
  races.add(n);
}
assert.equal(races.size, 256);
assert.equal(count, 256 * 26);
assert.deepEqual(Object.keys(GUEST_RACES), ["877", "2893"]);
console.log(races.size + " races, " + count + " moments match Sunset Downs.");
