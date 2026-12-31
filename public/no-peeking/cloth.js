// The cloth: a square of points that fall, hang on each other, and can't go through what's underneath.
// No drawing in here, so it can be tested without a screen.

export const N = 54; // points along one side
export const SIZE = 74; // a Noun is 32 tall, so this reaches the desk on every side
const REST = SIZE / (N - 1);

export class Cloth {
  constructor({ n = N, size = SIZE } = {}) {
    this.n = n; this.rest = size / (n - 1); this.count = n * n;
    this.p = new Float32Array(this.count * 3); this.q = new Float32Array(this.count * 3); // where each point is, and where it was
    this.solid = null; this.grip = null; this.still = 0; this.slip = 0.42; this.time = 0;
    const L = [], add = (a, b, r, k) => L.push(a, b, r, k), at = (i, j) => j * n + i, R = this.rest;
    for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) {
      if (i + 1 < n) add(at(i, j), at(i + 1, j), R, 1);
      if (j + 1 < n) add(at(i, j), at(i, j + 1), R, 1);
      if (i + 1 < n && j + 1 < n) { add(at(i, j), at(i + 1, j + 1), R * Math.SQRT2, 0.35); add(at(i + 1, j), at(i, j + 1), R * Math.SQRT2, 0.35); }
      if (i + 2 < n) add(at(i, j), at(i + 2, j), R * 2, 0.12);
      if (j + 2 < n) add(at(i, j), at(i, j + 2), R * 2, 0.12);
    }
    this.a = new Uint16Array(L.length / 4); this.b = new Uint16Array(L.length / 4); this.r = new Float32Array(L.length / 4); this.k = new Float32Array(L.length / 4);
    for (let c = 0; c < this.a.length; c += 1) { this.a[c] = L[c * 4]; this.b[c] = L[c * 4 + 1]; this.r[c] = L[c * 4 + 2]; this.k[c] = L[c * 4 + 3]; }
  }

  /** Hold it flat in the air, with small waves so it doesn't fall like a board. */
  hang(y = 46, x0 = 0, z0 = 0) {
    const { n, p, q, rest } = this, h = ((n - 1) * rest) / 2;
    for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) {
      const c = (j * n + i) * 3, x = i * rest - h, z = j * rest - h;
      p[c] = q[c] = x + x0; p[c + 2] = q[c + 2] = z + z0;
      p[c + 1] = q[c + 1] = y + Math.sin(x * 0.19 + 1) * 1.1 + Math.cos(z * 0.23) * 1.1 + Math.sin((x + z) * 0.11) * 0.9;
    }
    this.still = 0;
  }

  step(dt = 1 / 60, rounds = 9) {
    const { p, q, a, b, r, k, count, solid } = this, g = -150 * dt * dt, drag = 0.985; let moved = 0;
    for (let i = 0; i < count; i += 1) {
      const c = i * 3, vx = (p[c] - q[c]) * drag, vy = (p[c + 1] - q[c + 1]) * drag, vz = (p[c + 2] - q[c + 2]) * drag;
      q[c] = p[c]; q[c + 1] = p[c + 1]; q[c + 2] = p[c + 2];
      p[c] += vx; p[c + 1] += vy + g; p[c + 2] += vz;
    }
    for (let round = 0; round < rounds; round += 1) {
      const up = round % 2 === 0, m = a.length;
      for (let s = 0; s < m; s += 1) {
        const e = up ? s : m - 1 - s, i = a[e] * 3, j = b[e] * 3;
        const dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        const w = ((d - r[e]) / d) * 0.5 * (d > r[e] ? k[e] : k[e] * 0.55); // it stretches less than it folds
        p[i] += dx * w; p[i + 1] += dy * w; p[i + 2] += dz * w; p[j] -= dx * w; p[j + 1] -= dy * w; p[j + 2] -= dz * w;
      }
      if (this.grip) this._hold();
      if (round % 3 === 2 || round === rounds - 1) this._keepOut(solid, round === rounds - 1);
    }
    for (let i = 0; i < count * 3; i += 3) { const d = Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]); if (d > moved) moved = d; }
    this.time += dt; this.still = moved < 0.028 ? this.still + dt : 0; this.moved = moved;
  }

  _keepOut(S, last) {
    const { p, q, count } = this, rub = this.slip;
    for (let i = 0; i < count; i += 1) {
      const c = i * 3; let hit = 0;
      if (S && p[c + 1] < S.top && S.push(p, c)) hit = 1;
      if (p[c + 1] < 0.5 && Math.abs(p[c]) < 120 && p[c + 2] < 46 && p[c + 2] > -60) { p[c + 1] = 0.5; hit = 2; } // the desk, up to its front edge
      if (hit && last) { const f = hit === 2 ? Math.min(0.85, rub * 1.5) : rub; q[c] += (p[c] - q[c]) * f; q[c + 1] += (p[c + 1] - q[c + 1]) * f; q[c + 2] += (p[c + 2] - q[c + 2]) * f; }
    }
  }

  /** Take hold near a point: everything within reach follows the finger. */
  grab(x, y, z, reach = 5) {
    const { p, count } = this, who = [];
    for (let i = 0; i < count; i += 1) { const c = i * 3, dx = p[c] - x, dy = p[c + 1] - y, dz = p[c + 2] - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d < reach) who.push([i, dx, dy, dz, 1 - d / reach]); }
    this.grip = who.length ? { x, y, z, who } : null; this.still = 0; return !!this.grip;
  }
  drag(x, y, z) { if (this.grip) { this.grip.x = x; this.grip.y = y; this.grip.z = z; this.still = 0; } }
  drop() { this.grip = null; this.still = 0; }
  _hold() { const { p } = this, { x, y, z, who } = this.grip; for (const [i, dx, dy, dz, f] of who) { const c = i * 3, w = 0.25 + 0.75 * f; p[c] += (x + dx - p[c]) * w; p[c + 1] += (y + dy - p[c + 1]) * w; p[c + 2] += (z + dz - p[c + 2]) * w; } }

  /** How much of the thing underneath is still covered, 0 to 1. */
  covering(S) {
    if (!S) return 0; const { p, count } = this; let n = 0;
    for (let i = 0; i < count; i += 1) { const c = i * 3; if (Math.abs(p[c]) < 11 && p[c + 2] > -3 && p[c + 2] < 16 && p[c + 1] > 2 && p[c + 1] < S.top + 6) n += 1; }
    return Math.min(1, n / 110);
  }

  normals(out) {
    const { n, p } = this;
    for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) {
      const l = (j * n + Math.max(0, i - 1)) * 3, r = (j * n + Math.min(n - 1, i + 1)) * 3, u = (Math.max(0, j - 1) * n + i) * 3, d = (Math.min(n - 1, j + 1) * n + i) * 3;
      const ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2], bx = p[d] - p[u], by = p[d + 1] - p[u + 1], bz = p[d + 2] - p[u + 2];
      const x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax, m = Math.sqrt(x * x + y * y + z * z) || 1, c = (j * n + i) * 3;
      out[c] = x / m; out[c + 1] = y / m; out[c + 2] = z / m;
    }
  }
}

/** What's under the cloth: a flat figure 32 by 32 with some depth, given as rows of half-thicknesses (0 is air). */
export class Solid {
  constructor(depth) { // depth[row][col], row 0 is the top
    this.W = 32; this.t = new Float32Array(32 * 32); this.l = new Float32Array(32 * 32); this.r = new Float32Array(32 * 32); this.top = 0;
    const near = (r, x) => { let d = 0; for (let j = -1; j <= 1; j += 1) for (let i = -2; i <= 2; i += 1) if (Math.abs(i) + Math.abs(j) < 3) d = Math.max(d, (depth[r + j] || [])[x + i] || 0); return d; };
    depth = depth.map((row, r) => row.map((_, x) => near(r, x))); // a bit fatter all around, so an antenna or a brim can't come through the weave
    for (let row = 0; row < 32; row += 1) {
      const y = 31 - row;
      for (let x = 0; x < 32; x += 1) { const d = depth[row][x]; this.t[y * 32 + x] = d; if (d) this.top = Math.max(this.top, y + 1); }
      let run = 0; for (let x = 0; x < 32; x += 1) { run = depth[row][x] ? run + 1 : 0; this.l[y * 32 + x] = run; }
      run = 0; for (let x = 31; x >= 0; x -= 1) { run = depth[row][x] ? run + 1 : 0; this.r[y * 32 + x] = run; }
    }
    this.h = new Float32Array(32 * 32); // how far up until the air, from each square
    for (let x = 0; x < 32; x += 1) { let run = 0; for (let y = 31; y >= 0; y -= 1) { run = this.t[y * 32 + x] ? run + 1 : 0; this.h[y * 32 + x] = run; } }
    this.pad = 0.55; this.top += 1;
  }
  push(p, c) {
    const pad = this.pad, x = p[c] + 16, y = p[c + 1], z = p[c + 2];
    let cx = Math.floor(x), cy = Math.floor(y - pad); if (cy < 0) cy = 0;
    if (cx < 0 || cx > 31 || cy > 31) return false;
    const e = cy * 32 + cx, t = this.t[e]; if (!t) return false;
    const T = t + pad, az = Math.abs(z); if (az >= T) return false;
    const up = cy + this.h[e] + pad - y, out = T - az, left = x - (cx - this.l[e] + 1) + pad, right = cx + this.r[e] - x + pad;
    const m = Math.min(up, out, left, right);
    if (m === up) p[c + 1] += up; else if (m === out) p[c + 2] = z < 0 ? -T : T; else if (m === left) p[c] -= left; else p[c] += right;
    return true;
  }
}
