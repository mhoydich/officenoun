// Where every building stands, in each way of looking at them. It's only sums in here, so the tests can check them.
// A picture is a square w wide. Its building stands on a line 88% of the way down, and that line's 70% as wide as the picture.
export const GROUND = .882, LINE = .7;
const ACROSS = .84, DOWN = .93;

// Rows and columns, as big as they'll go.
export function grid(n, W, H) {
  let best = { w: 0 };
  for (let c = 1; c <= n; c++) {
    const rows = Math.ceil(n / c), w = Math.min(W / ((c - 1) * ACROSS + 1), H / ((rows - 1) * DOWN + 1));
    if (w > best.w + .5) best = { c, rows, w };
  }
  const { c, rows, w } = best, spots = [];
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / c), here = row === rows - 1 ? n - row * c : c;
    spots.push({ x: W / 2 + (i % c - (here - 1) / 2) * ACROSS * w, y: w / 2 + row * DOWN * w, w, r: 0 });
  }
  return { spots, height: w * ((rows - 1) * DOWN + 1) };
}

// One line for each kind of place, with its name at the front. A long line wraps.
export function jobs(counts, W, H) {
  const label = Math.max(92, Math.min(190, W * .16)), pad = W < 700 ? 16 : Math.max(32, (W - 1240) / 2 + 32), room = W - label - pad * 2, STEP = .76, UP = .84, GAP = .12;
  const fits = (w) => Math.max(1, Math.floor((room - (1 - STEP) * w) / (STEP * w))), lines = (w) => counts.reduce((s, k) => s + Math.ceil(k / fits(w)), 0);
  let w = Math.min(150, room);
  while (w > 24 && (lines(w) * UP + counts.length * GAP + .2) * w > H) w -= .5;
  const per = fits(w), spots = [], labels = []; let y = .1 * w;
  for (const k of counts) {
    labels.push({ x: pad, y: y + GROUND * w });
    for (let i = 0; i < k; i++) spots.push({ x: pad + label + w / 2 - .15 * w + i % per * STEP * w, y: y + w / 2 + Math.floor(i / per) * UP * w, w, r: 0 });
    y += (Math.ceil(k / per) * UP + GAP) * w;
  }
  return { spots, labels, height: y + .14 * w };
}

// Everyone at their own address, on a city 71 blocks each way. If two would stand on top of each other they shuffle along, and a line goes back to the real spot.
export function town(places, tall, W, H) {
  const big = W < 700 ? .15 : .14, side = Math.min(W - 20, (H - 10) / (1 + .32 * big)), w = side * big, unit = (side - .55 * w) / 71, left = (W - side) / 2, top = 10 + .62 * w;
  const pins = places.map(([x, y]) => ({ x: left + .275 * w + (x + 35.5) * unit, y: top + (35.5 - y) * ((side - .72 * w) / 71) }));
  const at = pins.map((p) => ({ ...p })), wide = LINE * w + 3, high = tall.map((t) => (t + 46) / 600 * w);
  for (let round = 0; round < 900; round++) {
    let moved = false;
    for (let i = 0; i < at.length; i++) for (let j = 0; j < i; j++) {
      const a = at[i], b = at[j], dx = a.x - b.x, over = wide - Math.abs(dx), under = Math.min(a.y, b.y) - Math.max(a.y - high[i], b.y - high[j]);
      if (over <= .01 || under <= .01) continue;
      moved = true;
      if (over < under) { const s = (dx < 0 ? -1 : 1) * over / 2; a.x += s; b.x -= s; } else { const s = (a.y < b.y ? -1 : 1) * under / 2; a.y += s; b.y -= s; }
    }
    for (const [i, a] of at.entries()) {
      if (round < 500) { a.x += (pins[i].x - a.x) * .03; a.y += (pins[i].y - a.y) * .03; }
      a.x = Math.max(wide / 2 + 2, Math.min(W - wide / 2 - 2, a.x)); a.y = Math.max(high[i] + 4, Math.min(top + side - .5 * w, a.y));
    }
    if (!moved && round >= 500) break;
  }
  return { spots: at.map((a) => ({ x: a.x, y: a.y - (GROUND - .5) * w, w, r: 0 })), pins, side, left, top, unit, w, height: top + side - .3 * w };
}

// All the way round a wheel, with the first one at the top. It turns, so this gives the size, and onWheel says where each one's got to.
export function wheel(n, W, H) {
  const STEP = .74, R = n * STEP / (2 * Math.PI), out = R + .84, w = Math.min(W, H) / (2 * out);
  return { n, w, R: R * w, x: W / 2, y: out * w, step: 2 * Math.PI / n, rim: .3 * w, height: 2 * out * w };
}
export function onWheel(o, i, turn) {
  const r = turn - i * o.step, far = o.R + (GROUND - .5) * o.w;
  return { x: o.x + far * Math.sin(r), y: o.y - far * Math.cos(r), w: o.w, r };
}
