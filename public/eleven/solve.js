/* eleven unit squares, the smallest square box. no DOM, no libraries, and it hasn't been told the answer.
   a try: throw them in a loose box, rounded off and soft, close the walls while they square up and the shaking dies down,
   then tidy: find the smallest box that exact arrangement goes in. a square is [x, y, angle], side 1, angle in radians. */
(function (root) {
  "use strict";
  const N = 11, V = 3 * N, NV = V + 2, MC = 600, W = MC + 2 * NV + 1;
  const P = { steps: 40000, s0: 4.3, s1: 3.87, shape: 4, k0: 0.05, k1: 3, shake: 0.2, lr: 0.2, mom: 0.9, spin: 3 };
  const cos = Math.cos, sin = Math.sin, abs = Math.abs;

  function random(seed) { // mulberry32
    let a = (Math.imul(seed >>> 0, 2654435761) + 12345) >>> 0;
    return function () {
      let t = (a = (a + 0x6D2B79F5) >>> 0);
      t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* one try, a few steps at a time, so a page can draw it as it goes */
  function make(seed) {
    const rnd = random(seed), q = new Float64Array(V), v = new Float64Array(V), G = new Float64Array(V);
    const C = new Float64Array(N), S_ = new Float64Array(N), K = new Float64Array(16 * N); // cos, sin, and each square's core corners
    for (let i = 0; i < N; i++) {
      q[3 * i] = 0.6 + rnd() * (P.s0 - 1.2); q[3 * i + 1] = 0.6 + rnd() * (P.s0 - 1.2); q[3 * i + 2] = rnd() * Math.PI / 2;
    }
    let st = 0, side = P.s0, last = P.s0, hard = 0;
    const g = new Float64Array(6);
    function push(i, j, d) { for (let a = 0; a < 3; a++) { G[3 * i + a] += g[a] * d; G[3 * j + a] += g[3 + a] * d; } }
    /* two rounded squares: a core of half side w, swollen by r */
    function pair(i, j, r) {
      const ix = 3 * i, jx = 3 * j, dx = q[jx] - q[ix], dy = q[jx + 1] - q[ix + 1];
      if (dx * dx + dy * dy >= 2) return;
      const w = 0.5 - r, ca = C[i], sa = S_[i], cb = C[j], sb = S_[j], c = ca * cb + sa * sb, s = sb * ca - cb * sa, h = w * (1 + abs(c) + abs(s));
      const p0 = ca * dx + sa * dy, p1 = -sa * dx + ca * dy, p2 = cb * dx + sb * dy, p3 = -sb * dx + cb * dy;
      let best = h - abs(p0), k = 0, p = p0, t = h - abs(p1);
      if (t < best) { best = t; k = 1; p = p1; }
      t = h - abs(p2); if (t < best) { best = t; k = 2; p = p2; }
      t = h - abs(p3); if (t < best) { best = t; k = 3; p = p3; }
      if (best > 0) { // the cores cross
        const nx = k === 0 ? ca : k === 1 ? -sa : k === 2 ? cb : -sb, ny = k === 0 ? sa : k === 1 ? ca : k === 2 ? sb : cb;
        const sg = p < 0 ? -1 : 1, dh = w * ((c < 0 ? 1 : -1) * s + (s < 0 ? -1 : 1) * c), perp = -ny * dx + nx * dy;
        g[0] = sg * nx; g[1] = sg * ny; g[3] = -sg * nx; g[4] = -sg * ny; g[2] = -dh; g[5] = dh;
        if (k < 2) g[2] -= sg * perp; else g[5] -= sg * perp;
        push(i, j, best + 2 * r); return;
      }
      if (-best >= 2 * r) return;
      // apart: the closest corner of one core to the other core
      let near = 4 * r * r, own = -1, qx = 0, qy = 0, vx = 0, vy = 0;
      for (let turn = 0; turn < 2; turn++) {
        const o = turn ? j : i, u = turn ? i : j, oc = C[o], os = S_[o], ox = q[3 * o], oy = q[3 * o + 1];
        for (let n = 0; n < 4; n++) {
          const px = q[3 * u] + K[8 * u + 2 * n], py = q[3 * u + 1] + K[8 * u + 2 * n + 1];
          const rx = px - ox, ry = py - oy, lx = oc * rx + os * ry, ly = -os * rx + oc * ry;
          const bx = lx > w ? w : lx < -w ? -w : lx, by = ly > w ? w : ly < -w ? -w : ly, ex = lx - bx, ey = ly - by, d2 = ex * ex + ey * ey;
          if (d2 < near) { near = d2; own = turn; qx = ox + oc * bx - os * by; qy = oy + os * bx + oc * by; vx = px; vy = py; }
        }
      }
      if (own < 0) return;
      const d = Math.sqrt(near); if (d < 1e-12) return;
      const nx = (vx - qx) / d, ny = (vy - qy) / d, o = own ? j : i, u = own ? i : j;
      const a = own ? 3 : 0, b = own ? 0 : 3;
      g[a] = nx; g[a + 1] = ny; g[a + 2] = (qx - q[3 * o]) * ny - (qy - q[3 * o + 1]) * nx;
      g[b] = -nx; g[b + 1] = -ny; g[b + 2] = -((vx - q[3 * u]) * ny - (vy - q[3 * u + 1]) * nx);
      push(i, j, 2 * r - d);
    }
    function step(count) {
      for (; count > 0 && st < P.steps; count--, st++) {
        const u = st / (P.steps - 1), left = 1 - u;
        side = P.s1 + (P.s0 - P.s1) * Math.pow(left, P.shape);
        const f = side / last; last = side; hard = u;
        const k = P.k0 * Math.pow(P.k1 / P.k0, u), shake = P.shake * left * left, r = 0.5 * left, w = 0.5 - r;
        for (let i = 0; i < N; i++) {
          q[3 * i] *= f; q[3 * i + 1] *= f; G[3 * i] = G[3 * i + 1] = G[3 * i + 2] = 0;
          const c = (C[i] = cos(q[3 * i + 2])), s = (S_[i] = sin(q[3 * i + 2])), a = w * c, b = w * s, o = 8 * i;
          K[o] = a - b; K[o + 1] = b + a; K[o + 2] = -a - b; K[o + 3] = -b + a; K[o + 4] = -a + b; K[o + 5] = -b - a; K[o + 6] = a + b; K[o + 7] = b - a;
        }
        for (let i = 0; i < N; i++) {
          const c = C[i], s = S_[i], e = w * (abs(c) + abs(s)) + r, de = w * ((c < 0 ? 1 : -1) * s + (s < 0 ? -1 : 1) * c);
          for (let ax = 0; ax < 2; ax++) {
            const lo = e - q[3 * i + ax], hi = q[3 * i + ax] + e - side;
            if (lo > 0) { G[3 * i + ax] -= lo; G[3 * i + 2] += lo * de; }
            if (hi > 0) { G[3 * i + ax] += hi; G[3 * i + 2] += hi * de; }
          }
          for (let j = i + 1; j < N; j++) pair(i, j, r);
        }
        for (let i = 0; i < V; i++) {
          v[i] = P.mom * v[i] - P.lr * k * G[i];
          q[i] += v[i] + shake * (i % 3 === 2 ? P.spin : 1) * (rnd() - 0.5);
        }
      }
      return st < P.steps;
    }
    return {
      steps: P.steps,
      step,
      get done() { return st; },
      /* where everybody is right now */
      now() { return { side, hard, sq: poses(q) }; },
    };
  }
  const poses = (q) => Array.from({ length: N }, (_, i) => [q[3 * i], q[3 * i + 1], q[3 * i + 2]]);

  /* ---- tidying: straighten out what has to stay true near here, take the best small step, again ---- */
  const corner = [[0.5, 0.5], [-0.5, 0.5], [-0.5, -0.5], [0.5, -0.5]];
  /* how far into each other two squares are (0 or less means they aren't) */
  function depth(q, i, j) {
    const dx = q[3 * j] - q[3 * i], dy = q[3 * j + 1] - q[3 * i + 1], ca = cos(q[3 * i + 2]), sa = sin(q[3 * i + 2]), cb = cos(q[3 * j + 2]), sb = sin(q[3 * j + 2]);
    const h = 0.5 + 0.5 * (abs(ca * cb + sa * sb) + abs(sb * ca - cb * sa));
    return Math.min(h - abs(ca * dx + sa * dy), h - abs(-sa * dx + ca * dy), h - abs(cb * dx + sb * dy), h - abs(-sb * dx + cb * dy));
  }
  /* moves them into the corner of the smallest upright box, and says how big it is and how bad the worst overlap is */
  function measure(q) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, over = 0;
    for (let i = 0; i < N; i++) {
      const e = 0.5 * (abs(cos(q[3 * i + 2])) + abs(sin(q[3 * i + 2])));
      x0 = Math.min(x0, q[3 * i] - e); x1 = Math.max(x1, q[3 * i] + e); y0 = Math.min(y0, q[3 * i + 1] - e); y1 = Math.max(y1, q[3 * i + 1] + e);
    }
    const side = Math.max(x1 - x0, y1 - y0);
    for (let i = 0; i < N; i++) { q[3 * i] += (side - (x1 - x0)) / 2 - x0; q[3 * i + 1] += (side - (y1 - y0)) / 2 - y0; }
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) over = Math.max(over, depth(q, i, j));
    return { side, over };
  }
  const J = Array.from({ length: MC }, () => new Float64Array(NV)), gap = new Float64Array(MC), rhs = new Float64Array(MC);
  const T = Array.from({ length: NV }, () => new Float64Array(W)), obj = new Float64Array(W), basis = new Int32Array(NV);
  /* smallest cost.d with J d <= rhs and lo <= d <= hi, solved from the other side (a small simplex) */
  function solveStep(m, cost, lo, hi, d) {
    const n = m + 2 * NV;
    for (let i = 0; i < NV; i++) {
      const t = T[i], b = -cost[i], sg = b < 0 ? -1 : 1;
      t.fill(0); for (let j = 0; j < m; j++) t[j] = sg * J[j][i];
      t[m + i] = sg; t[m + NV + i] = -sg; t[n] = sg * b + 1e-11 * (i + 1); basis[i] = sg > 0 ? m + i : m + NV + i;
    }
    for (let j = 0; j < m; j++) obj[j] = rhs[j];
    for (let i = 0; i < NV; i++) { obj[m + i] = hi[i]; obj[m + NV + i] = -lo[i]; }
    obj[n] = 0;
    for (let i = 0; i < NV; i++) { const c = obj[basis[i]]; if (c !== 0) for (let j = 0; j <= n; j++) obj[j] -= c * T[i][j]; }
    for (let it = 0; it < 600; it++) {
      let e = -1, best = -1e-9, l = -1, ratio = 1e300;
      for (let j = 0; j < n; j++) if (obj[j] < best) { best = obj[j]; e = j; }
      if (e < 0) break;
      for (let i = 0; i < NV; i++) if (T[i][e] > 1e-9) { const r = T[i][n] / T[i][e]; if (r < ratio) { ratio = r; l = i; } }
      if (l < 0) break;
      const row = T[l], p = 1 / row[e];
      for (let j = 0; j <= n; j++) row[j] *= p;
      basis[l] = e;
      for (let i = 0; i < NV; i++) if (i !== l) { const f = T[i][e]; if (f !== 0) { const t = T[i]; for (let j = 0; j <= n; j++) t[j] -= f * row[j]; } }
      const f = obj[e]; for (let j = 0; j <= n; j++) obj[j] -= f * row[j];
    }
    for (let i = 0; i < NV; i++) d[i] = hi[i] - obj[m + i];
  }
  function rows(q, side, reach) {
    let m = 0;
    const c = [], s = [], vx = [], vy = [];
    for (let i = 0; i < N; i++) {
      c[i] = cos(q[3 * i + 2]); s[i] = sin(q[3 * i + 2]);
      vx[i] = corner.map(([x, y]) => c[i] * x - s[i] * y); vy[i] = corner.map(([x, y]) => s[i] * x + c[i] * y);
    }
    // corners stay inside the walls
    for (let i = 0; i < N; i++) for (let n = 0; n < 4; n++) for (let ax = 0; ax < 2; ax++) for (let up = 0; up < 2; up++) {
      const p = q[3 * i + ax] + (ax ? vy[i][n] : vx[i][n]), val = up ? p - side : -p;
      if (val < -reach || m >= MC) continue;
      const dp = ax ? vx[i][n] : -vy[i][n], row = J[m].fill(0);
      row[3 * i + ax] = up ? 1 : -1; row[3 * i + 2] = up ? dp : -dp; if (up) row[V] = -1; gap[m++] = val;
    }
    // and each pair stays on its own side of whichever edge is between them
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
      let dx = q[3 * j] - q[3 * i], dy = q[3 * j + 1] - q[3 * i + 1];
      if (dx * dx + dy * dy >= (1.4143 + reach) * (1.4143 + reach)) continue;
      const axes = [[c[i], s[i]], [-s[i], c[i]], [c[j], s[j]], [-s[j], c[j]]];
      const h = 0.5 + 0.5 * (abs(c[i] * c[j] + s[i] * s[j]) + abs(s[j] * c[i] - c[j] * s[i]));
      let k = 0, best = 1e9;
      for (let a = 0; a < 4; a++) { const t = h - abs(axes[a][0] * dx + axes[a][1] * dy); if (t < best) { best = t; k = a; } }
      if (best < -reach) continue;
      let own = i, oth = j;
      if (k >= 2) { own = j; oth = i; dx = -dx; dy = -dy; }
      const sg = axes[k][0] * dx + axes[k][1] * dy < 0 ? -1 : 1, nx = sg * axes[k][0], ny = sg * axes[k][1];
      for (let n = 0; n < 4; n++) {
        const rx = dx + vx[oth][n], ry = dy + vy[oth][n], val = 0.5 - (nx * rx + ny * ry);
        if (val < -reach || m >= MC) continue;
        const row = J[m].fill(0);
        row[3 * own] = nx; row[3 * own + 1] = ny; row[3 * own + 2] = -(-ny * rx + nx * ry);
        row[3 * oth] = -nx; row[3 * oth + 1] = -ny; row[3 * oth + 2] = -(-nx * vy[oth][n] + ny * vx[oth][n]); gap[m++] = val;
      }
    }
    return m;
  }
  /* a generator, one small step per turn, so a phone doesn't freeze. returns {side, sq} */
  function* tidy(sq) {
    const q = new Float64Array(sq.flat()), d = new Float64Array(NV), cost = new Float64Array(NV), lo = new Float64Array(NV), hi = new Float64Array(NV);
    cost[V] = 1; cost[V + 1] = -20;
    let { side, over } = measure(q), merit = side + 20 * over, r = 0.08;
    for (let it = 0; it < 80 && r > 2e-7; it++) {
      const m = rows(q, side, 3 * r + 0.01);
      let worst = 0; for (let k = 0; k < m; k++) worst = Math.max(worst, gap[k]);
      for (let k = 0; k < m; k++) { J[k][V + 1] = 1; rhs[k] = worst - gap[k] + 1e-12; }
      lo.fill(-r); hi.fill(r); lo[V + 1] = 0; hi[V + 1] = worst;
      solveStep(m, cost, lo, hi, d);
      const nq = q.map((x, i) => x + d[i]), now = measure(nq), score = now.side + 20 * now.over;
      if (score < merit - 1e-10) { q.set(nq); merit = score; side = now.side; over = now.over; r = Math.min(0.15, r * 1.8); }
      else r *= 0.35;
      yield { side, sq: poses(q) };
    }
    for (let it = 0; it < 20 && over > 1e-12; it++) { // open up the last hair of overlap
      const f = 1 + 2 * over + 1e-13;
      for (let i = 0; i < N; i++) { q[3 * i] *= f; q[3 * i + 1] *= f; }
      ({ side, over } = measure(q));
    }
    return { side, sq: poses(q) };
  }
  function run(seed) {
    const t = make(seed); t.step(t.steps);
    const g = tidy(t.now().sq);
    let n = g.next(); while (!n.done) n = g.next();
    return n.value;
  }
  root.Desks = { N, make, tidy, run, depth: (sq, i, j) => depth(sq.flat(), i, j) };
})(typeof window === "undefined" ? globalThis : window);
