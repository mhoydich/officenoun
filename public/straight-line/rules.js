/* a straight line: the sums. pure, nothing here touches the page.

   a line is 48 heights, evenly spaced from the left dot to the right one. a height is how far above (+) or
   below (-) the dots it was, as a fraction of the distance between them.

   HOW IT'S SCORED. fit the best straight line through the 48 points (least squares). measure how far each
   point sits from it, square to the line, and take the root mean square of those, as a fraction of the width.
   straightness = 100 - 200 x that, never below 0. a ruler has no distance to measure, so it's 100%.
   a line that wanders by half a percent of its own length is 99%; by one and a half percent, 97%.
   tilting doesn't count against you: a tilted straight line is still straight. */

export const N = 48, REACH = .25, STEP = REACH / 127;
export const HOME = "https://officenoun.xyz/straight-line/", ROOM = "#straight-line", API = "https://pointcast.xyz/api/loom";
export const OPENS = Date.parse("2027-01-01T00:00:00-08:00");
export const HIDE = [];
export const NEAR = .08, JUMP = .12;

/* ---- 48 heights as 48 characters ----
   "1:" then one braille character for each: 256 of them in a row in unicode, so one character holds a height
   finely enough to score. the blank one (U+2800) is never used. 128 is level with the dots. */
export const pack = (ys) => "1:" + ys.map((y) => String.fromCharCode(0x2800 + 128 + Math.max(-127, Math.min(127, Math.round(y / STEP))))).join("");
export function unpack(s) {
  if (typeof s !== "string" || !/^1:[\u2801-\u28ff]{48}$/.test(s)) return null;
  return [...s.slice(2)].map((c) => (c.charCodeAt(0) - 0x2800 - 128) * STEP);
}

function off(ys) {
  const n = ys.length, xs = ys.map((_, i) => i / (n - 1));
  const mx = .5, my = ys.reduce((a, b) => a + b, 0) / n;
  let top = 0, bottom = 0;
  for (let i = 0; i < n; i++) { top += (xs[i] - mx) * (ys[i] - my); bottom += (xs[i] - mx) ** 2; }
  const m = top / bottom, k = Math.hypot(1, m);
  return ys.map((y, i) => (y - my - m * (xs[i] - mx)) / k);
}
export function score(ys) {
  const d = off(ys);
  return Math.max(0, 100 - 200 * Math.sqrt(d.reduce((a, b) => a + b * b, 0) / d.length));
}
/* to one decimal, rounding down, so nothing gets to say 100 that isn't */
export const shown = (s) => (Math.floor(s * 10 + 1e-9) / 10).toFixed(1);
export function verdict(s) {
  const v = +shown(s);
  if (v > 99.7) return "that's suspicious. are you one of us?";
  if (v > 99) return "steady. have you thought about surgery, or cakes?";
  if (v > 97) return "there's a small hill in the middle. we like the hill.";
  if (v > 93) return "it went out for a walk and came back.";
  if (v > 80) return "that's a coastline. it's a good one.";
  return "that's a mountain range. we'd hang it anywhere.";
}

/* why it can't go on the wall, or "" */
export function wrong(ys) {
  if (!Array.isArray(ys) || ys.length !== N || !ys.every(Number.isFinite)) return "shape";
  if (Math.abs(ys[0]) > NEAR) return "start";
  if (Math.abs(ys[N - 1]) > NEAR) return "end";
  for (let i = 1; i < N; i++) if (Math.abs(ys[i] - ys[i - 1]) > JUMP) return "jump";
  /* as straight as the characters can say: a script, or a ruler */
  if (off(ys).every((d) => Math.abs(d) <= STEP * .75)) return "ruler";
  return "";
}
export const good = (s) => { const ys = unpack(s); return ys && !wrong(ys) ? ys : null; };

/* a hand's points [[x, y], ...], x going 0 to 1, to 48 heights */
export function sample(points) {
  const out = []; let j = 0;
  for (let i = 0; i < N; i++) {
    const x = i / (N - 1);
    while (j < points.length - 2 && points[j + 1][0] < x) j++;
    const [x0, y0] = points[j], [x1, y1] = points[j + 1] || points[j];
    out.push(x <= x0 ? y0 : x >= x1 ? y1 : y0 + (y1 - y0) * (x - x0) / (x1 - x0));
  }
  return out;
}

/* ---- the room ---- */
export const note = (line) => ({ to: ROOM, from: { name: "somebody", kind: "human" }, kind: "note", body: line });
export function read(room, hide = HIDE) {
  const ms = Array.isArray(room?.messages) ? room.messages : [];
  return ms.filter((m) => m && !m.hidden && !m.via && !m.parent && !hide.includes(m.id) && m.from?.kind === "human" && good(m.body))
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at)).map((m) => m.body);
}
/* the kept ones, then the new ones */
export function merge(kept, fresh) {
  const out = (Array.isArray(kept) ? kept : []).filter(good), had = new Set(out);
  for (const line of fresh) if (!had.has(line)) { had.add(line); out.push(line); }
  return out;
}

/* ---- made-up hands, for looking at the wall before anybody's drawn on it ---- */
export function madeUp(count, seed = 1931) {
  let a = seed;
  const rnd = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = (t + Math.imul(t ^ t >>> 7, 61 | t)) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const bell = () => (rnd() + rnd() + rnd() - 1.5) * .9;
  const one = () => {
    const wild = rnd() < .04 ? 4 + rnd() * 3 : .35 + rnd() * rnd() * 1.6;
    const bow = bell() * .016 * wild, wave = bell() * .009 * wild, ph = rnd() * 6.3, f = 1.5 + rnd() * 3, from = bell() * .012, to = bell() * .02;
    let drift = 0;
    const ys = Array.from({ length: N }, (_, i) => {
      const x = i / (N - 1); drift += bell() * .0022 * wild; drift *= .93;
      return from + (to - from) * x + Math.sin(Math.PI * x) * bow + Math.sin(ph + x * f * 3.14) * wave * Math.sin(Math.PI * x) + drift;
    });
    return pack(ys.map((y) => Math.max(-.2, Math.min(.2, y))));
  };
  const out = [];
  while (out.length < count) { const l = one(); if (good(l)) out.push(l); }
  return out;
}

export const tally = (n) => (n === 1 ? "1 line. it isn't straight." : `${n} lines. none of them straight.`);
