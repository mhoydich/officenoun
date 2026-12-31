/* what you tapped, turned into something nine birds can sing. nothing in here touches the page */
export const STEP = [0, 2, 4, 5, 7, 9, 11, 12, 1], MAX = 48, DUCK = 8;
export const hz = (b, up = 0) => 261.626 * 2 ** ((STEP[b] + up) / 12);
/* a note's one beat, unless you waited a good while longer than usual. then it's two, or three */
export function beats(taps) {
  const t = taps.slice(0, MAX), gaps = t.slice(1).map((x, i) => x.t - t[i].t), few = gaps.filter((g) => g < 1800).sort((a, b) => a - b), unit = few.length ? Math.min(620, Math.max(130, few[Math.floor(few.length * .3)])) : 340;
  return t.map((x, i) => ({ b: x.b, n: i === gaps.length ? 3 : gaps[i] > unit * 2.6 ? 3 : gaps[i] > unit * 1.6 ? 2 : 1 }));
}
/* for the link: a digit for each bird, then - if it's two beats and = if it's three */
export const write = (score) => score.map((x) => `${x.b + 1}${["", "", "-", "="][x.n]}`).join("");
export function read(s) { if (!/^(?:[1-9][-=]?){1,48}$/.test(s)) return null; return s.match(/[1-9][-=]?/g).map((m) => ({ b: +m[0] - 1, n: m[1] === "-" ? 2 : m[1] === "=" ? 3 : 1 })); }
const CHORDS = { C: [0, 4, 7], F: [5, 9, 0], G: [7, 11, 2, 5], Am: [9, 0, 4], Dm: [2, 5, 9], Em: [4, 7, 11] }, ROOT = { C: 0, F: 5, G: 7, Am: 9, Dm: 2, Em: 4 };
const SAY = ["", "Quack.", "Quack, quack.", "Quack, quack, quack."];
/* where each note falls */
export function lay(score) { let t = 0; return score.map((x, i) => { const o = { ...x, i, t }; t += x.n; return o; }); }
/* one chord a bar: whichever one most of the notes are already in */
export function chords(score) {
  const L = lay(score), bars = Math.ceil(L.reduce((a, x) => a + x.n, 0) / 3), out = [];
  for (let i = 0; i < bars; i++) { let best = "C", top = -99; for (const [k, c] of Object.entries(CHORDS)) { let s = k === "C" ? .5 : k === "Em" ? -.4 : 0; if (k === out[i - 1]) s -= .35; for (const x of L) { const a = Math.max(x.t, i * 3), b = Math.min(x.t + x.n, i * 3 + 3); if (b > a && x.b !== DUCK) s += (b - a) * (a === i * 3 ? 2 : 1) * (c.includes(STEP[x.b] % 12) ? 1 : -.7); } if (s > top) { top = s; best = k; } } out.push(best); }
  return out;
}
/* and the whole piece. it starts with whoever you tapped first, and by the end it's everybody */
export function arrange(score) {
  const L = lay(score), C = chords(score), bars = C.length, ev = [], words = [], add = (k, t, o = {}) => ev.push({ k, t, ...o }), quiet = L.filter((x) => x.b === DUCK), hush = (t) => quiet.some((x) => t >= x.t && t < x.t + x.n);
  for (const x of L) add("sing", x.t, { b: x.b, d: x.n, i: x.i, lead: true });
  for (let i = 0; i < bars; i++) {
    const t = i * 3, c = C[i], tones = CHORDS[c], here = L.filter((x) => x.t >= t && x.t < t + 3), full = i / bars >= .5 && i > 2;
    if (here.length) words.push({ t, s: here.length === 1 && here[0].n > 1 ? here[0].n === 3 ? "Quaaaaaack." : "Quaaaack." : SAY[here.length], duck: here.some((x) => x.b === DUCK) });
    if (i && !hush(t)) add("pluck", t, { s: ROOT[c] - 12 });
    if (i > 1) for (const k of [1, 2]) if (!hush(t + k)) { add("fiddle", t + k, { s: tones.slice(0, 3), d: .42 }); add("ting", t, { g: full ? .8 : .4 }); }
    if (full && !hush(t)) { add("drum", t, { s: ROOT[c] - 12 }); const busy = L.some((x) => x.t <= t && x.t + x.n > t) ? L.find((x) => x.t <= t && x.t + x.n > t).b : -1; [0, 1, 2, 3, 4, 5, 6, 7].filter((b) => b !== busy && tones.includes(STEP[b] % 12)).slice(0, 3).forEach((b) => add("sing", t, { b, d: 1.5 })); }
  }
  /* however it went, they know how to finish */
  const z = bars * 3; words.push({ t: z, s: SAY[3] }, { t: z + 3, s: "Quaaaaaaaaack.", all: true });
  [4, 5, 6].forEach((b, k) => { add("sing", z + k, { b, d: 1 }); add("sing", z + k, { b: [1, 3, 3][k], d: 1 }); add("fiddle", z + k, { s: [7, 11, 14], d: .5 }); }); add("pluck", z, { s: -5 }); add("roll", z + 1.4, { d: 1.6, s: -5 });
  const e = z + 3; for (const b of [0, 2, 4, 7]) add("sing", e, { b, d: 4 }); for (const b of [1, 3, 5, 6]) add("mime", e, { b, d: 4 }); add("fiddle", e, { s: [0, 4, 7, 12, 16], d: 4 }); add("pluck", e, { s: -12 }); add("drum", e, { s: -12 }); add("drum", e, { s: 0 }); add("crash", e); add("clap", e + 5); add("what", e + 9);
  return { ev: ev.sort((a, b) => a.t - b.t), words, end: e, last: e + 13, bars: bars + 2 };
}
