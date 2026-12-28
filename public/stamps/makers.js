// Stamp makers that never run out. Each draws one stamp from a number, so the same number is always the same stamp.
// draw(x, g, kit): x is a 400 by 400 canvas set to solid black. White is only ever carved out, with kit.carve.
(function () {
"use strict";
const { PI, sin, cos, abs, min, max, hypot, atan2, floor, round, sqrt, pow } = Math, TAU = PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;

// ---- the workbench: one knife, one block of lino ----
// r decides what the stamp is. j only shakes the hand, so a change in the carving never changes the design.
function bench(x, g, kit) {
  const r = kit.mulberry(g >>> 0), j = kit.mulberry((g ^ 0x9e3779b9) >>> 0);
  const b = { x, r, j };
  b.rnd = (a, z) => a + r() * (z - a);
  b.int = (a, z) => a + floor(r() * (z - a + 1));
  b.one = list => list[floor(r() * list.length)];
  b.odds = p => r() < p;
  const jit = a => (j() - .5) * 2 * a;
  b.cut = fn => kit.carve(x, fn);
  b.at = (cx, cy, rot, fn, sx, sy) => { x.save(); x.translate(cx, cy); if (rot) x.rotate(rot); if (sx) x.scale(sx, sy || sx); fn(); x.restore(); };

  // a path as a ring of close points; the third number marks a joint that may be a corner
  b.pen = (X, Y) => {
    const p = [[X, Y, 1]], o = {
      p,
      l(...a) { for (let i = 0; i < a.length; i += 2) { const x1 = a[i], y1 = a[i + 1], n = max(1, round(hypot(x1 - X, y1 - Y) / 9)); for (let k = 1; k <= n; k++) p.push([lerp(X, x1, k / n), lerp(Y, y1, k / n), k === n ? 1 : 0]); X = x1; Y = y1; } return o; },
      c(ax, ay, bx, by, x1, y1) { const n = max(4, min(26, round((hypot(ax - X, ay - Y) + hypot(bx - ax, by - ay) + hypot(x1 - bx, y1 - by)) / 7))); for (let k = 1; k <= n; k++) { const t = k / n, u = 1 - t; p.push([u * u * u * X + 3 * u * u * t * ax + 3 * u * t * t * bx + t * t * t * x1, u * u * u * Y + 3 * u * u * t * ay + 3 * u * t * t * by + t * t * t * y1, k === n ? 1 : 0]); } X = x1; Y = y1; return o; },
      q(ax, ay, x1, y1) { return o.c(X + (ax - X) * 2 / 3, Y + (ay - Y) * 2 / 3, x1 + (ax - x1) * 2 / 3, y1 + (ay - y1) * 2 / 3, x1, y1); },
      a(cx, cy, rx, ry, a0, a1) { const n = max(5, round(abs(a1 - a0) * max(rx, ry) / 7)); for (let k = 0; k <= n; k++) { const t = lerp(a0, a1, k / n); p.push([cx + cos(t) * rx, cy + sin(t) * ry, k === 0 || k === n ? 1 : 0]); } [X, Y] = p[p.length - 1]; return o; }
    };
    return o;
  };
  b.oval = (cx, cy, rx, ry, rot) => { const p = [], n = max(10, round((rx + ry) * PI / 7)), c = cos(rot || 0), s = sin(rot || 0); for (let k = 0; k < n; k++) { const t = k / n * TAU, u = cos(t) * rx, v = sin(t) * ry; p.push([cx + u * c - v * s, cy + u * s + v * c, 0]); } return p; };
  b.quad = (x0, y0, cx, cy, x1, y1, n = 10) => { const a = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; a.push([u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1]); } return a; };

  // short uneven facets, a little shake, corners just off sharp
  function facet(p, amp, soft) {
    const n = p.length, v = []; let len = 0;
    for (let i = 0; i < n; i++) len += hypot(p[(i + 1) % n][0] - p[i][0], p[(i + 1) % n][1] - p[i][1]);
    const F = max(3, min(12, len / 13)); let run = 0, next = F * (.6 + j());
    for (let i = 0; i < n; i++) {
      const a = p[(i + n - 1) % n], c = p[i], d = p[(i + 1) % n], ux = c[0] - a[0], uy = c[1] - a[1], wx = d[0] - c[0], wy = d[1] - c[1], lu = hypot(ux, uy) || 1e-6;
      run += lu;
      const hard = c[2] && abs(atan2(ux * wy - uy * wx, ux * wx + uy * wy)) > .42;
      if (hard || run >= next) { const k = jit(amp) * (hard ? .5 : 1); v.push([c[0] + uy / lu * k, c[1] - ux / lu * k, hard ? soft : 7]); run = 0; next = F * (.6 + j() * .9); }
    }
    return v;
  }
  function run(v) {
    const n = v.length; x.beginPath();
    for (let i = 0; i < n; i++) {
      const a = v[(i + n - 1) % n], c = v[i], d = v[(i + 1) % n], la = hypot(a[0] - c[0], a[1] - c[1]) || 1e-6, ld = hypot(d[0] - c[0], d[1] - c[1]) || 1e-6, ea = min(c[2], la * .46) / la, ed = min(c[2], ld * .46) / ld;
      const px = c[0] + (a[0] - c[0]) * ea, py = c[1] + (a[1] - c[1]) * ea;
      if (i) x.lineTo(px, py); else x.moveTo(px, py);
      x.quadraticCurveTo(c[0], c[1], c[0] + (d[0] - c[0]) * ed, c[1] + (d[1] - c[1]) * ed);
    }
    x.closePath();
  }
  // a solid piece. halo clears a white gap around it first, so it stands off whatever is behind
  b.solid = (p, halo, amp) => {
    const v = facet(p.p || p, amp == null ? 1 : amp, 2.6);
    if (halo) b.cut(() => { run(v); x.lineJoin = "round"; x.lineWidth = halo * 2; x.stroke(); x.fill(); });
    run(v); x.fill();
  };
  // a white window: same edge, sharper corners. use inside cut
  b.hole = (p, amp) => { run(facet(p.p || p, amp == null ? .7 : amp, 1.1)); x.fill(); };

  // a ribbon with a changing width, for stems, smoke, veins and long cuts
  b.ribbon = (pts, wf) => {
    const L = [], R = [], n = pts.length - 1;
    for (let i = 0; i <= n; i++) { const a = pts[max(0, i - 1)], c = pts[min(n, i + 1)], dx = c[0] - a[0], dy = c[1] - a[1], l = hypot(dx, dy) || 1e-6, w = wf(i / n) / 2; L.push([pts[i][0] + dy / l * w, pts[i][1] - dx / l * w, i === 0 || i === n ? 1 : 0]); R.push([pts[i][0] - dy / l * w, pts[i][1] + dx / l * w, i === 0 || i === n ? 1 : 0]); }
    return L.concat(R.reverse());
  };
  const swell = w => t => w * pow(max(0, sin(PI * min(1, max(0, t)))), .62);
  b.slash = (pts, w) => {
    if (pts.length < 6) { const q = []; for (let i = 1; i < pts.length; i++) for (let k = i > 1 ? 1 : 0; k <= 6; k++) q.push([lerp(pts[i - 1][0], pts[i][0], k / 6), lerp(pts[i - 1][1], pts[i][1], k / 6)]); pts = q; }
    b.hole(b.ribbon(pts, typeof w === "function" ? w : swell(w)), .35);
  };
  b.line = (x0, y0, x1, y1, w, bow) => { const mx = (x0 + x1) / 2 + (y1 - y0) * (bow || 0), my = (y0 + y1) / 2 - (x1 - x0) * (bow || 0); b.slash(b.quad(x0, y0, mx, my, x1, y1, 8), w); };

  // ---- the cuts. all point from (cx, cy) in direction a, where 0 is up ----
  b.drop = (cx, cy, a, len, w) => { const p = w / 2 * (.94 + j() * .14), q = w / 2 * (.94 + j() * .14), h = min((p + q) / 2, len * .42), k = jit(w * .06); x.save(); x.translate(cx, cy); x.rotate(a + jit(.03)); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(p * .22, -len * .24, p + k, -len * .5, p + k, -len + h); x.bezierCurveTo(p + k, -len + h * .42, p * .56, -len, k, -len); x.bezierCurveTo(-q * .56, -len, -q + k, -len + h * .42, -q + k, -len + h); x.bezierCurveTo(-q + k, -len * .5, -q * .22, -len * .24, 0, 0); x.fill(); x.restore(); };
  b.leaf = (cx, cy, a, len, w, bend) => { const p = w * .66 * (.92 + j() * .16), q = w * .66 * (.92 + j() * .16), k = (bend || 0) * len; x.save(); x.translate(cx, cy); x.rotate(a + jit(.03)); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(p + k * .5, -len * .22, p + k, -len * .66, k * .6, -len); x.bezierCurveTo(-q + k, -len * .6, -q + k * .5, -len * .26, 0, 0); x.fill(); x.restore(); };
  b.dot = (cx, cy, q) => { x.beginPath(); x.ellipse(cx + jit(.4), cy + jit(.4), q * (.95 + j() * .13), q * (.95 + j() * .13), j() * PI, 0, 7); x.fill(); };
  b.dart = (cx, cy, a, len, w) => { x.save(); x.translate(cx, cy); x.rotate(a + jit(.04)); const k = w / 2; x.beginPath(); x.moveTo(jit(.6), 0); x.quadraticCurveTo(k * .55, -len * .55, k + jit(.7), -len + jit(.8)); x.quadraticCurveTo(0, -len * .82, -k + jit(.7), -len + jit(.8)); x.quadraticCurveTo(-k * .55, -len * .55, jit(.6), 0); x.fill(); x.restore(); };
  b.fan = (cx, cy, a, n, spread, len, w, gap) => { for (let i = 0; i < n; i++) { const t = n < 2 ? 0 : i / (n - 1) * 2 - 1, q = a + t * spread / 2, l = len * (1 - .3 * t * t), s = gap == null ? len * .16 : gap; b.drop(cx + sin(q) * s, cy - cos(q) * s, q, l, w); } };
  b.bloom = (cx, cy, q, n, w, eye) => { const o = j() * .1; for (let i = 0; i < n; i++) { const a = o + i / n * TAU, s = q * .24; b.drop(cx + sin(a) * s, cy - cos(a) * s, a, q - s, w || q * 2.1 / n + 2); } if (eye !== 0) b.dot(cx, cy, q * .11 + .8); };
  // a stem with leaves in pairs, thick at the foot
  b.sprig = (cx, cy, a, len, n, ll, lw, bend) => {
    const k = (bend || 0) * len, tx = cx + sin(a) * len + cos(a) * k, ty = cy - cos(a) * len + sin(a) * k, mx = cx + sin(a) * len * .55, my = cy - cos(a) * len * .55, s = b.quad(cx, cy, mx, my, tx, ty, 12);
    b.slash(s, t => max(1.6, 5.4 * (1 - t) * min(1, t * 6 + .2)));
    for (let i = 0; i < n; i++) { const t = .2 + .62 * i / max(1, n - 1), q = round(t * 12), p = s[q], d = s[min(12, q + 1)], e = atan2(d[0] - p[0], -(d[1] - p[1])), f = 1 - .28 * t; b.leaf(p[0], p[1], e - .72, ll * f, lw * f, -.06); b.leaf(p[0], p[1], e + .72, ll * f, lw * f, .06); }
    const p = s[11], q = s[12]; b.leaf(p[0], p[1], atan2(q[0] - p[0], -(q[1] - p[1])), ll * .95, lw * .95);
  };
  // evenly spaced along a line of points: fn(x, y, angle, i, n)
  b.along = (pts, step, fn, inset) => {
    const S = [0]; for (let i = 1; i < pts.length; i++) S.push(S[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const I = inset || 0, L = S[S.length - 1] - I * 2; if (L <= 0) return; const n = max(1, round(L / step)); let k = 1;
    for (let i = 0; i < n; i++) { const s = I + (i + .5) / n * L; while (k < S.length - 1 && S[k] < s) k++; const a = pts[k - 1], c = pts[k], t = (s - S[k - 1]) / ((S[k] - S[k - 1]) || 1); fn(lerp(a[0], c[0], t), lerp(a[1], c[1], t), atan2(c[1] - a[1], c[0] - a[0]), i, n); }
  };
  return b;
}

const M = {};

// ---- butterflies ----
// right-hand wings, measured from the middle of the body: [forewing, hindwing, where a tail ends]
const WINGS = {
  monarch: [[3, -14, "c", 30, -70, 95, -128, 160, -138, "q", 183, -140, 182, -118, "c", 180, -92, 150, -62, 142, -28, "q", 134, 2, 108, 12, "c", 70, 22, 30, 22, 3, 14], [3, 6, "c", 40, 2, 90, 10, 118, 26, "c", 142, 50, 138, 94, 110, 120, "c", 84, 144, 56, 142, 44, 122, "c", 30, 100, 14, 70, 3, 44]],
  swallow: [[3, -14, "c", 40, -80, 110, -146, 166, -154, "q", 187, -154, 184, -134, "c", 176, -100, 156, -60, 142, -16, "q", 132, 6, 108, 10, "c", 70, 16, 30, 18, 3, 12], [3, 6, "c", 40, 4, 88, 8, 114, 22, "c", 136, 46, 134, 78, 116, 102, "c", 108, 122, 126, 142, 126, 162, "q", 120, 184, 102, 172, "c", 86, 158, 88, 140, 72, 130, "c", 42, 120, 18, 84, 3, 48], [112, 166]],
  morpho: [[3, -16, "c", 24, -100, 80, -158, 140, -156, "c", 178, -152, 187, -126, 181, -98, "c", 176, -60, 162, -20, 142, 2, "c", 110, 22, 50, 24, 3, 14], [3, 6, "c", 50, -2, 110, 6, 136, 30, "c", 154, 62, 142, 110, 112, 134, "c", 84, 152, 52, 148, 36, 124, "c", 22, 100, 10, 74, 3, 46]],
  long: [[3, -14, "c", 44, -84, 122, -132, 168, -126, "q", 192, -118, 184, -92, "c", 166, -50, 128, 0, 90, 14, "c", 56, 22, 26, 20, 3, 14], [3, 6, "c", 40, 6, 100, 14, 130, 46, "c", 142, 76, 120, 112, 90, 126, "c", 54, 134, 24, 92, 3, 46]],
  moth: [[4, -30, "c", 54, -92, 140, -82, 180, -6, "q", 192, 24, 172, 36, "c", 140, 50, 100, 58, 70, 52, "c", 40, 46, 14, 36, 4, 20], [4, 16, "c", 30, 36, 74, 54, 122, 54, "c", 142, 90, 124, 136, 90, 150, "c", 50, 158, 18, 112, 4, 60]],
  luna: [[3, -16, "c", 30, -72, 100, -126, 168, -126, "q", 191, -119, 180, -96, "c", 162, -66, 150, -34, 136, -2, "c", 100, 18, 50, 20, 3, 12], [3, 6, "c", 40, 2, 92, 8, 118, 28, "c", 130, 62, 104, 86, 96, 108, "c", 90, 134, 112, 156, 122, 176, "q", 118, 194, 98, 186, "c", 68, 170, 54, 138, 46, 112, "c", 34, 90, 14, 74, 3, 50], [108, 178]],
  round: [[3, -14, "c", 20, -92, 72, -150, 128, -148, "c", 172, -142, 186, -100, 174, -60, "c", 160, -24, 134, 0, 108, 12, "c", 70, 22, 30, 22, 3, 12], [3, 6, "c", 40, 0, 104, 8, 130, 34, "c", 148, 68, 132, 114, 100, 134, "c", 70, 148, 40, 138, 26, 108, "c", 14, 84, 6, 66, 3, 44]],
  comma: [[3, -14, "c", 30, -76, 84, -136, 144, -146, "q", 178, -148, 172, -124, "q", 156, -112, 160, -94, "q", 184, -84, 176, -66, "c", 150, -54, 142, -30, 146, -6, "c", 108, 20, 44, 22, 3, 12], [3, 6, "c", 44, 0, 92, 6, 120, 24, "q", 142, 34, 136, 52, "q", 122, 64, 130, 82, "q", 132, 104, 112, 104, "q", 102, 118, 100, 138, "q", 78, 152, 66, 134, "c", 36, 116, 16, 82, 3, 46]],
  bird: [[3, -18, "c", 26, -90, 96, -140, 158, -140, "q", 188, -136, 182, -112, "c", 172, -70, 154, -24, 128, 10, "q", 116, 30, 96, 26, "c", 62, 20, 28, 20, 3, 14], [3, 8, "c", 34, 18, 72, 28, 96, 34, "c", 112, 62, 104, 100, 86, 122, "q", 62, 148, 42, 126, "c", 26, 104, 12, 76, 3, 50]]
};
function ringOf(b, d, sx, sy) { const o = b.pen(d[0] * sx, d[1] * sy); for (let i = 2; i < d.length;) { const c = d[i], n = c === "c" ? 6 : 4; o[c](...d.slice(i + 1, i + 1 + n).map((v, k) => k % 2 ? v * sy : v * sx)); i += 1 + n; } return o.p; }
// polar map of a wing: spot(angle, s) runs from the root (s = 0) to the edge (s = 1), so any pattern follows any outline
function chart(p, rx, ry, cap) {
  const n = p.length, memo = {};
  const reach = a => { const key = round(a * 2000); if (memo[key]) return memo[key]; const c = cos(a), s = sin(a); let best = 0; for (let i = 0; i < n; i++) { const u = p[i], v = p[(i + 1) % n], ax = u[0] - rx, ay = u[1] - ry, dx = v[0] - u[0], dy = v[1] - u[1], den = c * dy - s * dx; if (abs(den) < 1e-9) continue; const t = (ax * dy - ay * dx) / den, k = (ax * s - ay * c) / den; if (t > best && k >= -1e-6 && k <= 1.000001) best = t; } return memo[key] = min(best, cap || 1e4); };
  const spot = (a, s) => { const q = reach(a) * s; return [rx + cos(a) * q, ry + sin(a) * q]; };
  // a place d inside the edge, square to it, with the angle that faces out
  const rim = (a, d) => { const u = spot(a - .04, 1), v = spot(a + .04, 1), l = hypot(v[0] - u[0], v[1] - u[1]) || 1, nx = (v[1] - u[1]) / l, ny = -(v[0] - u[0]) / l, m = spot(a, 1); return [m[0] - nx * d, m[1] - ny * d, atan2(ny, nx)]; };
  const room = (u, v) => { let q = 1e9; for (let i = 0; i < n; i++) q = min(q, hypot(p[i][0] - u, p[i][1] - v)); return q; };
  return { reach, spot, rim, room };
}

M.Butterfly = { tilt: .3, say: "No two wear the same wings.", draw(x, g, kit) {
  const b = bench(x, g, kit), { rnd, int, one, odds, j } = b;
  const kind = one(["monarch", "swallow", "swallow", "morpho", "long", "moth", "luna", "round", "comma", "bird"]), moth = kind === "moth" || kind === "luna" && odds(.7), low = kind === "moth" || kind === "long";
  const sx = rnd(.96, 1), sy = low ? rnd(1.04, 1.2) : rnd(.92, 1.08), hx = rnd(.94, 1.14), hy = rnd(.96, 1.1), tail = WINGS[kind][2];
  const gap = rnd(7, 9.5), PAT = ["cells", "cells", "leaves", "drops", "split", "ladder", "folk", "veins", "sprig", "bars"], inner = one(PAT), other = odds(.35) ? one(PAT) : inner;
  let rim = one(["dots", "dots", "moons", "darts", "two", "ticks"]); const mid = one(["", "scallop", "scallop", "row", "", "arc"]), wave = odds(.4) ? rnd(6, 10) : 0;
  if (mid === "row" && rim === "darts") rim = "dots";
  const eyes = int(0, 9), body = int(0, 4), feel = int(0, 2), long = rnd(88, 118);
  const F = { ring: ringOf(b, WINGS[kind][0], sx, sy), root: [6, 0], n: int(4, 6), fore: 1, pat: inner }, H = { ring: ringOf(b, WINGS[kind][1], hx, hy), root: [6, 22], n: int(3, 5), pat: other, cap: tail ? 116 * min(hx, hy) : 0 };
  for (const w of [F, H]) {
    let c = chart(w.ring, w.root[0], w.root[1], w.cap), big = 0; for (let a = -1.5; a < 1.55; a += .05) big = max(big, c.reach(a));
    let a = -1.5; while (a < 1.5 && c.reach(a) < big * (w.fore ? .62 : .55)) a += .02; w.a0 = a; a = 1.5; while (a > -1.5 && c.reach(a) < big * (w.fore ? .52 : .6)) a -= .02; w.a1 = a; w.q = (w.a1 - w.a0) / w.n;
    if (wave && !tail && kind !== "comma") { const at = w.ring.map(p => { const t = atan2(p[1] - w.root[1], p[0] - w.root[0]); return t >= w.a0 && t <= w.a1 && hypot(p[0] - w.root[0], p[1] - w.root[1]) > big * .45; }), i0 = at.indexOf(true), i1 = at.lastIndexOf(true), edge = []; for (let i = 0; i < w.n; i++) for (let k = 0; k < 8; k++) { const t = w.a0 + (i + k / 8) * w.q, R = c.reach(t); edge.push([...c.spot(t, 1 + wave / R * (1.45 * sqrt(sin(k / 8 * PI)) - 1)), k ? 0 : 1]); } w.ring = w.ring.slice(0, i0).concat(edge, w.ring.slice(i1 + 1)); c = chart(w.ring, w.root[0], w.root[1]); }
    Object.assign(w, c); w.mids = Array.from({ length: w.n }, (_, i) => w.a0 + (i + .5) * w.q);
    // the roomiest spot, for a flower or an eye
    w.best = [0, 0, 0]; for (let u = 1; u < 10; u++) for (let k = 3; k < 9; k++) { const p = w.spot(lerp(w.a0, w.a1, u / 10), k / 10), q = w.room(p[0], p[1]); if (q > w.best[2]) w.best = [p[0], p[1], q]; }
  }
  // a cell between two veins, pointed at the root, with a round shoulder
  const cell = (w, a, s0, s1) => { const R = [], L = [], K = 9, px = w.reach(a); for (let k = 0; k <= K; k++) { const s = lerp(s0, s1, k / K), half = max(0, px * s * w.q / 2 - gap / 2) * min(1, k / K * 3.2) / max(1, px * s) * (k === K ? .8 : 1); R.push([...w.spot(a + half, s), 0]); L.push([...w.spot(a - half, s), 0]); } return R.concat([[...w.spot(a, s1 + .035), 0]], L.reverse()); };
  const side = () => {
    for (const w of [H, F]) {
      b.solid(w.ring, w.fore ? 6 : 0);
      const top = mid ? .62 : .8, { mids, q, pat } = w, big = pat === "folk" || pat === "sprig";
      b.cut(() => {
        if (pat === "folk") { const R = min(w.best[2] - 9, 42), [u, v] = w.best; b.bloom(u, v, R, R > 30 ? 8 : 6); for (const [a, s] of [[w.a0 + q * .5, .34], [w.a1 - q * .5, .34], [w.a0 + q * .35, .74], [w.a1 - q * .35, .74]]) { const p = w.spot(a, s); if (hypot(p[0] - u, p[1] - v) > R + 9 && w.room(p[0], p[1]) > 10) b.dot(p[0], p[1], 5); } }
        else if (pat === "sprig") { const a = w.fore ? lerp(w.a0, w.a1, .42) : lerp(w.a0, w.a1, .55), p = w.spot(a, .12), l = w.reach(a) * .62; b.sprig(p[0], p[1], a + PI / 2, l, w.fore ? 4 : 3, l * .33, l * .125, .04); }
        else if (pat === "bars") for (let k = 0; k < 5; k++) { const s = .26 + k * .13, z = w.fore ? w.a0 - .1 : w.a0, e = lerp(w.a0, w.a1, .92 - k * .13); if (s < top + .12) b.slash(Array.from({ length: 9 }, (_, i) => w.spot(lerp(z + .12, e, i / 8), s - .05 * i / 8)), t => 12 * pow(1 - t, .7) * min(1, t * 9)); }
        else mids.forEach(a => {
          const R = w.reach(a), p = w.spot(a, .18);
          if (pat === "cells" || pat === "leaves") b.hole(cell(w, a, .16, top), .5);
          else if (pat === "drops") b.drop(p[0], p[1], a + PI / 2, R * (top - .16), min(R * (top - .16) * .5, R * q * .5));
          else if (pat === "split") { b.hole(cell(w, a, .14, .42), .5); const l = R * (top - .5), e = w.spot(a, .5); if (l > 9) b.drop(e[0], e[1], a + PI / 2, l, min(20, R * q * .42)); }
          else if (pat === "ladder") for (let s = .24; s < top; s += .1) { const e = w.spot(a, s), v = max(3.6, R * s * q / 2 - gap / 2); b.at(e[0], e[1], a + PI / 2, () => { x.beginPath(); x.ellipse(0, 0, v, 3.9, 0, 0, 7); x.fill(); }); }
          else { const e = w.spot(a, top); b.line(p[0], p[1], e[0], e[1], t => 11 * t * min(1, (1 - t) * 9), j() * .06 - .03); }
        });
        if (mid === "scallop" && !big) mids.forEach(a => { const h = q / 2 - gap * .42 / w.reach(a), o = []; for (let k = -4; k <= 4; k++) o.push([...w.spot(a + h * k / 4, .7 + .105 * (1 - k * k / 16)), abs(k) === 4 ? 1 : 0]); for (let k = 3; k >= -3; k--) o.push([...w.spot(a + h * k / 4, .69 + .015 * (1 - k * k / 16)), 0]); b.hole(o, .4); });
        if (mid === "row" && !big) mids.forEach(a => { const p = w.spot(a, .68), R = w.reach(a); b.dart(p[0], p[1], a + PI / 2, max(12, R * .12), max(13, R * q * .4)); });
        if (mid === "arc" && !big) b.slash(Array.from({ length: 15 }, (_, i) => w.spot(lerp(w.a0, w.a1, i / 14), .72)), 9);
        const N = rim === "two" || rim === "ticks" ? w.n * 2 : w.n, Q = (w.a1 - w.a0) / N;
        for (let i = 0; i < N; i++) { const a = w.a0 + (i + .5) * Q, wide = w.reach(a) * Q, z = max(3.8, min(6.6, wide * .28)), p = w.rim(a, rim === "darts" ? 8 : rim === "ticks" ? 21 : 7 + z); if (w.room(p[0], p[1]) < (rim === "ticks" ? 13 : rim === "darts" ? 5 : z + 3.5)) continue;
          if (rim === "dots" || rim === "two") b.dot(p[0], p[1], z);
          else if (rim === "ticks") b.drop(p[0], p[1], p[2] + PI / 2, 14, 7.5);
          else if (rim === "moons") b.at(p[0], p[1], p[2] + PI / 2, () => { const v = min(14, wide * .34); b.hole(b.pen(-v, 5).q(0, -12, v, 5).q(0, -1, -v, 5), .4); });
          else b.dart(p[0], p[1], p[2] - PI / 2, 14, min(16, wide * .5)); }
        if (tail && !w.fore) { const p = [tail[0] * hx, tail[1] * hy], m = w.spot(atan2(p[1] - w.root[1], p[0] - w.root[0]), 1), a = atan2(p[0] - m[0], m[1] - p[1]), l = hypot(p[0] - m[0], p[1] - m[1]); b.drop(m[0] + sin(a) * 6, m[1] - cos(a) * 6, a, l - 2, 12); }
      });
      if (pat === "leaves") mids.forEach(a => { const p = w.spot(a, .4), l = w.reach(a) * (top - .47), v = min(14, w.reach(a) * q * .24); if (l > 10 && v > 4) b.leaf(p[0], p[1], a + PI / 2, l, v); });
      if (pat !== "folk" && (eyes === 0 || eyes === (w.fore ? 1 : 2))) { const [u, v, z] = w.best, R = min(24, z - 12); if (R > 12) { b.solid(b.oval(u, v, R + 7, R + 7)); b.cut(() => b.hole(b.oval(u, v, R, R))); b.solid(b.oval(u, v, R * .66, R * .66), 0, .4); b.cut(() => b.dot(u + 1, v - 1, R * .24)); } }
    }
  };
  let y0 = 0, y1 = 0; for (const p of F.ring.concat(H.ring)) { y0 = min(y0, p[1]); y1 = max(y1, p[1]); }
  const top = min(y0, moth ? -96 : -118);
  b.at(200, 200 - (top + y1) / 2, 0, () => {
    side(); x.save(); x.scale(-1, 1); side(); x.restore();
    const h = -30, L = long;
    b.solid(b.pen(0, h - 16).c(12, h - 16, 13, h - 4, 10, h + 4).c(20, h + 14, 18, 20, 12, 30).c(15, 50, 10, L - 20, 0, L).c(-10, L - 20, -15, 50, -12, 30).c(-18, 20, -20, h + 14, -10, h + 4).c(-13, h - 4, -12, h - 16, 0, h - 16), 5);
    for (const s of [-1, 1]) { x.save(); x.scale(s, 1);
      if (moth) { const c = b.quad(3, h - 8, 18, h - 44, 58, h - 64, 10); b.solid(b.ribbon(c, t => 9 - 4 * t), 0, .5); b.along(c, 11, (u, v, a, i, n) => { const l = 18 * sin(PI * (i + 1.4) / (n + 1.6)) + 3; b.leaf(u, v, a + PI / 2 - .8, l, 7.5); b.leaf(u, v, a + PI / 2 + .8, l, 7.5); }, 9); b.leaf(c[9][0], c[9][1], atan2(c[10][0] - c[8][0], -(c[10][1] - c[8][1])), 17, 9); }
      else { const e = [[46, -86], [60, -66], [28, -90]][feel], c = b.quad(3, h - 8, [10, 24, 4][feel], h - [58, 72, 60][feel], e[0], h + e[1]); b.solid(b.ribbon(c, t => 7), 0, .4); b.solid(b.oval(e[0], h + e[1], feel === 1 ? 8 : 9.5, feel === 1 ? 8 : 6.5, feel ? -1 : -.7), 0, .5); }
      x.restore(); }
    b.cut(() => {
      b.dot(-5.5, h - 5, 2.8); b.dot(5.5, h - 5, 2.8);
      if (body === 0) for (let y = -12; y < L - 24; y += 17) b.at(0, y, 0, () => { const w = lerp(10.5, 6, y / L); b.hole(b.pen(-w, 0).l(0, 8, w, 0, w * .8, 7, 0, 16, -w * .8, 7, -w, 0), .4); });
      else if (body === 1) for (let y = -14; y < L - 20; y += 14) { x.beginPath(); x.ellipse(0, y, lerp(10.5, 5.5, y / L), 3.8, 0, 0, 7); x.fill(); }
      else if (body === 2) { b.drop(0, 26, 0, 40, 13); b.drop(0, 34, PI, L - 58, 11); }
      else if (body === 3) for (let y = -14; y < L - 16; y += 14) b.dot(0, y, lerp(5.4, 3.4, y / L));
      else { b.fan(0, 20, 0, 3, 1, 34, 8, 2); for (let y = 36; y < L - 18; y += 14) b.dart(0, y, 0, 11, 13); }
    });
  });
} };

(typeof window !== "undefined" ? window : globalThis).STAMP_MAKERS = M;
})();
