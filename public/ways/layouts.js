// Where every picture goes, in each way of looking at them. It's only sums in here, so the tests can check them.
// A spot is where the middle of a picture goes (x, y), how big it is (k, where 1 is its own size), and how far it's turned (r).
export const half = (r) => r - 2 * Math.PI * Math.round(r / (2 * Math.PI)); // the short way round

// Most of these try sizes until one fits. This gives the biggest that does.
const biggest = (fits, high, low = 0) => { for (let i = 0; i < 40; i++) { const k = (low + high) / 2; if (fits(k)) low = k; else high = k; } return low; };

// Where a turning wheel has got to. Every picture has its own angle and its own distance from the hub.
export function onWheel(hub, i, turn) {
  const r = turn - hub.angles[i];
  return { x: hub.x + hub.far[i] * Math.sin(r), y: hub.y - hub.far[i] * Math.cos(r), k: hub.ks ? hub.ks[i] : hub.k, r };
}

// ---- square pictures of one building each, with sky all round it. The building stands 88% of the way down and it's 70% as wide as the picture ----
export const GROUND = .882, LINE = .7, SQUARE = 600;
const ACROSS = .84, DOWN = .93, spot = (x, y, w) => ({ x, y, k: w / SQUARE, r: 0 });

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
    spots.push(spot(W / 2 + (i % c - (here - 1) / 2) * ACROSS * w, w / 2 + row * DOWN * w, w));
  }
  return { spots, height: w * ((rows - 1) * DOWN + 1) };
}

// One line for each kind of place, with its name at the front. A long line wraps.
const label = (W) => ({ wide: Math.max(92, Math.min(190, W * .16)), pad: W < 700 ? 16 : Math.max(32, (W - 1240) / 2 + 32) });
export function jobs(counts, W, H) {
  const { wide, pad } = label(W), room = W - wide - pad * 2, STEP = .76, UP = .84, GAP = .12;
  const fits = (w) => Math.max(1, Math.floor((room - (1 - STEP) * w) / (STEP * w))), lines = (w) => counts.reduce((s, k) => s + Math.ceil(k / fits(w)), 0);
  let w = Math.min(150, room);
  while (w > 24 && (lines(w) * UP + counts.length * GAP + .24) * w > H) w -= .5;
  const per = fits(w), spots = [], labels = []; let y = .1 * w;
  for (const k of counts) {
    labels.push({ x: pad, y: y + GROUND * w });
    for (let i = 0; i < k; i++) spots.push(spot(pad + wide + .35 * w + i % per * STEP * w, y + w / 2 + Math.floor(i / per) * UP * w, w));
    y += (Math.ceil(k / per) * UP + GAP) * w;
  }
  return { spots, labels, height: y + .14 * w };
}

// Everyone at their own address, on a city 71 blocks each way. If two would stand on top of each other they shuffle along, and a line goes back to the real spot.
export function town(places, tall, W, H) {
  const big = W < 700 ? .15 : .14, side = Math.min(W - 20, (H - 10) / (1 + .32 * big)), w = side * big, unit = (side - .55 * w) / 71, left = (W - side) / 2, top = 10 + .62 * w;
  const pins = places.map(([x, y]) => ({ x: left + .275 * w + (x + 35.5) * unit, y: top + (35.5 - y) * ((side - .72 * w) / 71) }));
  const at = pins.map((p) => ({ ...p })), wide = LINE * w + 3, high = tall.map((t) => (t + 46) / SQUARE * w);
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
  return { spots: at.map((a) => spot(a.x, a.y - (GROUND - .5) * w, w)), pins, side, left, top, unit, height: top + side - .3 * w };
}

// All the way round a wheel, with the first one at the top.
export function wheel(n, W, H) {
  const STEP = .74, R = n * STEP / (2 * Math.PI), out = R + .84, w = Math.min(W, H) / (2 * out);
  return { x: W / 2, y: out * w, R: R * w, rim: .3 * w, k: w / SQUARE, height: 2 * out * w, angles: Array.from({ length: n }, (_, i) => i * 2 * Math.PI / n), far: Array(n).fill((R + GROUND - .5) * w) };
}

// ---- pictures of any size that join up with the ones either side. A size is [how wide, how tall] ----
const sum = (l) => l.reduce((a, b) => a + b, 0), tallest = (l) => Math.max(...l.map((s) => s[1]));
function cut(sizes, longest) { const rows = [[]]; let x = 0; for (const s of sizes) { if (x + s[0] > longest + .01 && rows.at(-1).length) { rows.push([]); x = 0; } rows.at(-1).push(s); x += s[0]; } return rows; }
// the same number of rows, but with the longest as short as it can be, so nobody's left on a row by themselves
function even(sizes, n) { let low = Math.max(...sizes.map((s) => s[0])), high = sum(sizes.map((s) => s[0])); for (let i = 0; i < 40; i++) { const mid = (low + high) / 2; if (cut(sizes, mid).length <= n) high = mid; else low = mid; } return cut(sizes, high); }

// The whole street, folded up into rows. Every row goes right across, unless they all have to be the same size.
export function fold(sizes, W, H, same = false) {
  let best = null;
  for (let n = 1; n <= sizes.length; n++) {
    const rows = even(sizes, n), k = W / Math.max(...rows.map((r) => sum(r.map((s) => s[0]))));
    const ks = rows.map((r) => same ? k : Math.min(W / sum(r.map((s) => s[0])), k * 1.3)), height = sum(rows.map((r, i) => tallest(r) * ks[i]));
    if (height > H && best) break;
    best = { rows, ks, height };
    if (height > H) { const s = H / height; best.ks = ks.map((v) => v * s); best.height = H; break; }
  }
  const spots = []; let y = 0;
  best.rows.forEach((row, i) => {
    const k = best.ks[i], up = tallest(row) * k; let x = (W - sum(row.map((s) => s[0])) * k) / 2;
    for (const [w, h] of row) { spots.push({ x: x + w * k / 2, y: y + up - h * k / 2, k, r: 0 }); x += w * k; }
    y += up;
  });
  return { spots, height: y };
}

// A shelf for each group, with its name at the front.
export function shelves(groups, W, H) {
  const { wide, pad } = label(W), room = W - wide - pad * 2, GAP = W < 700 ? 7 : 14;
  const rows = (k) => groups.map((g) => even(g, cut(g, room / k).length)), tall = (k) => sum(rows(k).flat().map((r) => tallest(r) * k)) + GAP * groups.length;
  const k = biggest((k) => tall(k) <= H, Math.min(1, room / Math.max(...groups.flat().map((s) => s[0])))), spots = [], labels = []; let y = GAP / 2;
  for (const g of rows(k)) {
    g.forEach((row, i) => {
      const up = tallest(row) * k; let x = pad + wide;
      if (!i) labels.push({ x: pad, y: y + up });
      for (const [w, h] of row) { spots.push({ x: x + w * k / 2, y: y + up - h * k / 2, k, r: 0 }); x += w * k; }
      y += up;
    });
    y += GAP;
  }
  return { spots, labels, height: y };
}

// The street bent round until the two ends meet. The bottoms join at the corners, so there's a road all the way round.
export function ring(sizes, W, H) {
  const turnOf = (R) => sum(sizes.map((s) => 2 * Math.atan(s[0] / 2 / R))), R = biggest((R) => turnOf(R) >= 2 * Math.PI, sum(sizes.map((s) => s[0])), 1);
  const out = Math.max(...sizes.map(([w, h]) => Math.hypot(R + h, w / 2))), k = Math.min(W < 700 ? W * 1.4 : W, H) / (2 * out);
  const angles = []; let a = -Math.atan(sizes[0][0] / 2 / R);
  for (const [w] of sizes) { const t = Math.atan(w / 2 / R); angles.push(-(a + t)); a += 2 * t; } // the next one's always on the right, the same as on the street
  return { x: W / 2, y: out * k, R: R * k, rim: 74 * k, k, height: 2 * out * k, angles, far: sizes.map((s) => (R + s[1] / 2) * k) };
}

// ---- a lot of pictures that have nothing to do with each other ----
// One block for each group, with its name on top. Each gets a share of the height, and fills it.
export function blocks(groups, shares, W, H, TOP = 34) {
  const spots = [], labels = [], room = H - TOP * groups.length; let y = 0;
  groups.forEach((g, i) => {
    const p = fold(g, W, room * shares[i] / sum(shares));
    labels.push({ x: W < 700 ? 16 : Math.max(24, (W - 1320) / 2 + 24), y: y + TOP - 6 });
    for (const s of p.spots) spots.push({ ...s, y: s.y + y + TOP });
    y += TOP + p.height;
  });
  return { spots, labels, height: y };
}

// Rings of small places, one outside the other, with a hole in the middle to walk round in. Every place is the same size.
export function rings(n, W, H, hole = .25) {
  const out = Math.min(W, H) / 2, near = out * hole; let size, fit, m = 0;
  do { m++; size = (out - near) / m; fit = Array.from({ length: m }, (_, j) => Math.floor(2 * Math.PI * (near + j * size) / size)); } while (sum(fit) < n);
  const many = fit.map((f) => Math.floor(f * n / sum(fit))); // every ring's as full as the next one
  for (let left = n - sum(many), j = m - 1; left > 0; left--, j = (j || m) - 1) many[j]++;
  const places = many.flatMap((k, j) => Array.from({ length: k }, (_, i) => ({ ring: j, angle: (i + j % 2 / 2) * 2 * Math.PI / k, far: near + (j + .5) * size })));
  return { x: W / 2, y: out, R: near, rim: near * .16, size, many, places, height: 2 * out };
}
