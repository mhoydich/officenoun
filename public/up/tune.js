/* who's got which note, from the bottom of the building to the top, and three tunes that have been everybody's for two hundred years */
const F = { body: "slimegreen", head: "moon", glasses: "square blue" };
export const WHO = [
  { r: 4, c: 0, note: "F3", noun: F }, { r: 4, c: 1, note: "G3", noun: { body: "rust", head: "saguaro", glasses: "square yellow saturated" } }, { r: 4, c: 2, note: "A3", noun: { body: "cold", head: "crown", glasses: "square red" } }, { r: 4, c: 3, note: "Bb3", noun: { body: "bluegrey", head: "igloo", glasses: "square orange" } },
  { r: 3, c: 0, note: "C4", noun: { body: "teal light", head: "pizza", glasses: "square black" } }, { r: 3, c: 1, note: "D4", noun: { body: "darkpink", head: "wine", glasses: "square teal" } }, { r: 3, c: 2, note: "E4", noun: { body: "hotbrown", head: "washingmachine", glasses: "square red" } },
  { r: 2, c: 0, note: "F4", noun: { body: "grayscale 7", head: "chefhat", glasses: "square orange" } }, { r: 2, c: 1, note: "G4", noun: { body: "gold", head: "rabbit", glasses: "square red" } }, { r: 2, c: 2, note: "A4", noun: { body: "yellow", head: "boombox", glasses: "square red" } }, { r: 2, c: 3, note: "Bb4", noun: { body: "purple", head: "cheese", glasses: "square black" } },
  { r: 1, c: 0, note: "C5", noun: { body: "orange", head: "cat", glasses: "square blue" } }, { r: 1, c: 1, note: "D5", noun: { body: "magenta", head: "piano", glasses: "square yellow saturated" } }, { r: 1, c: 2, note: "E5", noun: { body: "blue sky", head: "dog", glasses: "square red" } }, { r: 1, c: 3, note: "F5", noun: { body: "red", head: "mug", glasses: "square blue" } },
  { r: 0, c: 0, note: "G5", noun: { body: "red", head: "tuba", glasses: "square blue" } }, { r: 0, c: 1, note: "A5", noun: { body: "computerblue", head: "mailbox", glasses: "square red" }, you: true }, { r: 0, c: 2, note: "Bb5", noun: { body: "green", head: "potato", glasses: "square yellow saturated" } }, { r: 0, c: 3, note: "C6", noun: { body: "teal", head: "bell", glasses: "square red" } },
];
export const YOU = WHO.findIndex((w) => w.you), ASLEEP = { r: 3, c: 3, noun: { body: "grayscale 8", head: "pillow", glasses: "square fullblack" } };
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const hz = (n) => { const [, a, b, o] = n.match(/^([A-G])(b?)(\d)$/); return 440 * 2 ** ((STEP[a] - (b ? 1 : 0) + (Number(o) + 1) * 12 - 69) / 12); };
export const has = (note) => WHO.findIndex((w) => w.note === note);
/* a note, how many beats it lasts, and what goes under it */
const read = (s) => s.trim().split(/\s+/).map((x) => { const [note, beats, low] = x.split(":"); return { note, beats: Number(beats), low: low ? low.split("+") : [] }; });
export const TUNES = [
  { id: "auld", name: "Auld Lang Syne", when: "words by Robert Burns, 1788", q: .43, notes: read("C4:1 F4:1.5:F3+A3 F4:.5 F4:1:C4 A4:1 G4:1.5:C4+Bb3 F4:.5 G4:1:C4 A4:1 F4:1.5:F3+A3 F4:.5 A4:1:C4 C5:1 D5:3:Bb3+F4 D5:1 C5:1.5:F3+A3 A4:.5 A4:1:C4 F4:1 G4:1.5:C4+Bb3 F4:.5 G4:1:C4 A4:1 F4:1.5:Bb3 D4:.5 D4:1:C4 C4:1:Bb3 F4:3:F3+A3+C5") },
  { id: "ode", name: "Ode to Joy", when: "Beethoven, 1824", q: .40, notes: read("A4:1:F3+C4 A4:1 Bb4:1:G3 C5:1 C5:1:A3+F4 Bb4:1 A4:1:C4 G4:1 F4:1:F3+A3 F4:1 G4:1:C4 A4:1 A4:1.5:C4+F4 G4:.5 G4:2:C4+E4 A4:1:F3+C4 A4:1 Bb4:1:G3 C5:1 C5:1:A3+F4 Bb4:1 A4:1:C4 G4:1 F4:1:F3+A3 F4:1 G4:1:C4 A4:1 G4:1.5:C4+E4 F4:.5 F4:2:F3+A3+C5") },
  { id: "star", name: "Twinkle, Twinkle", when: "a French tune, 1761", q: .42, notes: read("F4:1:F3+A3 F4:1 C5:1:A3+F4 C5:1 D5:1:Bb3+F4 D5:1 C5:2:F3+A3 Bb4:1:G3+D4 Bb4:1 A4:1:F3+C4 A4:1 G4:1:C4+E4 G4:1 F4:2:F3+A3 C5:1:F3+A3 C5:1 Bb4:1:G3 Bb4:1 A4:1:F3+C4 A4:1 G4:2:C4+E4 C5:1:F3+A3 C5:1 Bb4:1:G3 Bb4:1 A4:1:F3+C4 A4:1 G4:2:C4+E4 F4:1:F3+A3 F4:1 C5:1:A3+F4 C5:1 D5:1:Bb3+F4 D5:1 C5:2:F3+A3 Bb4:1:G3+D4 Bb4:1 A4:1:F3+C4 A4:1 G4:1:C4+E4 G4:1 F4:2:F3+A3+C5") },
];
/* when everybody plays it by themselves: seconds from the start for every note */
export const times = (t) => { let at = 0; return t.notes.map((n) => { const x = at; at += n.beats * t.q; return x; }); };
/* which window's under your finger. x and y are in the drawing's own squares */
export const COLS = 44, ROWS = 46, TOP = 31, LEFT = 4;
export const under = (x, y) => { const c = Math.floor((x - LEFT + 3) / COLS), r = Math.floor((y - TOP + 3) / ROWS); if (c < 0 || c > 3 || r < 0 || r > 4) return null; if (r === ASLEEP.r && c === ASLEEP.c) return "asleep"; return WHO.findIndex((w) => w.r === r && w.c === c); };
