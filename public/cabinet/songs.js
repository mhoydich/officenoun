/* what the office can play. each is a list of events, like any other playing */
import { N, midi } from "./rules.js";

export const drawerFor = (m) => { for (let d = 0; d < N; d++) if (midi(d) === m) return d; throw new Error("no drawer for " + m); };
const names = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const m = (s) => 12 * (+s.slice(1) + 1) + names[s[0]];

function writer(beat) {
  const events = [];
  return {
    events,
    /* at and long in beats */
    note(name, at, long) { const d = drawerFor(m(name)); events.push({ t: .3 + at * beat, d, on: 1 }, { t: .3 + (at + long) * beat - .09, d, on: 0 }); },
    open(name, at) { events.push({ t: .3 + at * beat, d: drawerFor(m(name)), on: 1 }); },
    shut(at) { events.push({ t: .3 + at * beat - .09, all: 0 }); },
    done() { return events.sort((a, b) => a.t - b.t); }
  };
}

/* erik satie, gymnopédie no. 1, 1888, public domain: the first eight bars and a place to stop.
   moved down a tone, so it's all on drawers we have */
export function gymnopedie() {
  const w = writer(.8);
  const left = [["F2", ["A3", "C4", "E4"]], ["C2", ["G3", "B3", "E4"]]];
  for (let i = 0; i < 9; i++) {
    const [bass, chord] = left[i % 2];
    w.note(bass, i * 3, 1);
    for (const n of chord) w.note(n, i * 3 + 1, 2);
  }
  ["E5", "G5", "F5", "E5", "B4", "A4", "B4", "C5"].forEach((n, i) => w.note(n, 13 + i, 1));
  w.note("G4", 21, 6);
  return w.done();
}

/* ours. it starts well */
export function endOfTheQuarter() {
  const w = writer(.46);
  const bass = ["C3", "F3", "G3"];
  const tune = [["G4", "C5", "E5", "C5"], ["A4", "C5", "F5", "C5"], ["B4", "D5", "G5", "D5"]];
  tune.forEach((bar, i) => { w.note(bass[i], i * 4, 2); w.note(bass[i], i * 4 + 2, 2); bar.forEach((n, j) => w.note(n, i * 4 + j, 1)); });
  w.note("C3", 12, 4); w.note("E5", 12, 2); w.note("C5", 14, 2);
  /* things start to pile up */
  ["C4", "E4", "G4", "C5"].forEach((n, i) => w.open(n, 16 + i)); w.shut(20);
  ["F3", "A3", "C4", "F4", "A4"].forEach((n, i) => w.open(n, 20 + i * .75)); w.shut(24);
  ["G3", "B3", "D4", "G4", "B4", "D5"].forEach((n, i) => w.open(n, 24 + i * .5)); w.shut(28);
  /* and then the last chord, all of it */
  ["C2", "C3", "G3", "C4", "E4", "G4", "C5", "E5", "G5"].forEach((n, i) => w.open(n, 29 + i * .12));
  return w.done();
}
