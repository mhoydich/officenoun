/* open-office race selector and 640x336 YUV420 race card · CC0
   sibling of live-lib/open/board.js and live-lib/floor/paint.js: never fetches, never waits. */
import { C } from "../desk.js";
import { hexToRgb, hexToYuv, rgbToYuv } from "./board.js";
import { job } from "./jobs.js";

export const W = 640;
export const H = 336;
export const CW = W >> 1;
export const CH = H >> 1;
export const BOX = { x: 640, y: 0, w: W, h: H };

/* track timing and geometry, matching public/track/race.js */
export const EPOCH = Date.UTC(2026, 11, 24, 22, 0, 0);
export const EVERY = 300000;
export const AT = { parade: 70, gate: 100, number: 113, off: 115 };
export const LAP = 400;
export const DIST = 405;
export const FURLONG = LAP / 6;

const STEP = 0.1;
const LONG = 104;
const V = 5.93;
const GO = 2.4;

/* eight pre-filmed race-1 finishes, won by stalls 1 to 8 in order */
export const FILMS = [
  { film: 1, stall: 1, seed: 36, file: "race-1.mp4", hex: "cd563153f7b40f5b6e02724451e29c165244cc7f0d18622df1007702cdeedb04" },
  { film: 2, stall: 2, seed: 0, file: "race-2.mp4", hex: "ab693e43f3c8b380eba91449114aa3e834a1d0fef6f699978735723d924a4191" },
  { film: 3, stall: 3, seed: 7, file: "race-3.mp4", hex: "1e269ab4d2cccf377d1e64948af80abbe705740b4aa25a3dc2a9e4daa881bc8b" },
  { film: 4, stall: 4, seed: 42, file: "race-4.mp4", hex: "eff574903477dfa3234b5577a2f2cc1164d478320ce8095e7af00a7a1afa5e6e" },
  { film: 5, stall: 5, seed: 9, file: "race-5.mp4", hex: "9ddca8f7ca26f12f27818472473422c705b2dfb5a7367a16796d9d6a05ba87ac" },
  { film: 6, stall: 6, seed: 3, file: "race-6.mp4", hex: "cdf317eaa86426f65667e852ebfcedb61643d89c8c35bbec5a4f7a1b0ff0d034" },
  { film: 7, stall: 7, seed: 1, file: "race-7.mp4", hex: "b185b110ca65c1f132c5bc41412e3eb34b1a0a04e95486a38407e7586eb43178" },
  { film: 8, stall: 8, seed: 2, file: "race-8.mp4", hex: "7dbabf256a21d71580c0646673ae32c21d1c246f71804d4112814e501b5485e3" },
];

/* coat colors for race 1's eight stalls (field(1).runs = [6, 5, 10, 8, 0, 1, 11, 4]) */
export const STALL_COLORS = [
  { body: "b79bff", dark: "5c3d8f" }, // stall 1
  { body: "fbf8f0", dark: "9aa0ad" }, // stall 2
  { body: "ffb81f", dark: "a86a10" }, // stall 3
  { body: "ff5f3f", dark: "8f2a18" }, // stall 4
  { body: "c46a35", dark: "7a3a1c" }, // stall 5
  { body: "6b4226", dark: "3b2214" }, // stall 6
  { body: "ff9fb0", dark: "b84a63" }, // stall 7
  { body: "ffeecb", dark: "c9a978" }, // stall 8
];

const PLACE = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"];

export const isNumber = (hex) => typeof hex === "string" && /^[0-9a-f]{64}$/.test(hex);

function sfc32(a, b, c, d) {
  const next = () => {
    a |= 0;
    b |= 0;
    c |= 0;
    d |= 0;
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
  for (let i = 0; i < 16; i++) next();
  return next;
}

const fromHex = (hex, n) => {
  const w = Array.from({ length: 8 }, (_, i) => parseInt(hex.slice(i * 8, i * 8 + 8), 16) | 0);
  return sfc32(w[0] ^ w[4], w[1] ^ w[5], w[2] ^ w[6], (w[3] ^ w[7]) + Math.imul(n, 0x9e3779b1));
};

const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const bump = (x) => (x <= -1 || x >= 1 ? 0 : (1 - x * x) * (1 - x * x));

const memo = (f, most) => {
  const m = new Map();
  return (...a) => {
    const k = a.join();
    if (!m.has(k)) {
      if (m.size >= most) m.delete(m.keys().next().value);
      m.set(k, f(...a));
    }
    return m.get(k);
  };
};

const jostle = (n) => {
  const r = sfc32(n, 3, 1, 4);
  const a = Array.from({ length: 8 }, () => (r() - 0.5) * 1.7);
  return (i, t) => a[i] * bump((t - 5.7) / 4.7);
};

const reader = (P) => (i, t) => {
  if (t <= 0) return 0;
  const k = Math.min(P[i].length - 2, Math.floor(t / STEP));
  const f = Math.min(1, t / STEP - k);
  return P[i][k] + (P[i][k + 1] - P[i][k]) * f;
};

/* exact port of RACE.run(n, hex) from public/track/race.js */
export const run = memo((n, hex) => {
  const r = fromHex(hex, n);
  const pace = 1 + (r() - 0.5) * 0.1;
  const two = () => r() - r();
  const rag = jostle(n);
  const P = [];
  const T = [];
  for (let i = 0; i < 8; i++) {
    const base = two() * 0.0082;
    const foot = two() * 0.042;
    const s = [];
    for (let k = 0; k < 3; k++) {
      const at = 10 + k * 18 + r() * 16;
      const wide = 5 + r() * 5;
      const much = 0.014 + r() * 0.042;
      const yes = r();
      if (k !== 1 || yes < 0.55) s.push([at, wide, much]);
    }
    s.push([14 + r() * 42, 5 + r() * 6, -0.011 - r() * 0.027]);
    const spent = s.reduce((a, x) => a + x[1] * x[2], 0);
    const tire = 0.012 + r() * 0.069 + Math.max(0, spent) * 0.035 + Math.max(0, foot) * 0.3;
    const p = new Float64Array(Math.round(LONG / STEP) + 1);
    let x = 0;
    let home = 0;
    for (let k = 1; k < p.length; k++) {
      const t = (k - 0.5) * STEP;
      const own = ease((t - 2) / 3);
      let v = 1 + own * base + own * foot * (1 - ease((t - 5) / 7));
      for (const [a, w, m] of s) v += own * m * bump((t - a) / w);
      v *= 1 - tire * ease((x - (DIST - FURLONG * 1.05)) / (FURLONG * 0.9));
      if (x > DIST) v *= 1 - 0.62 * ease((x - DIST) / 26);
      const go = V * pace * ease(t / GO) * v * STEP;
      if (!home && x + go >= DIST) home = (k - 1) * STEP + ((DIST - x) / go) * STEP;
      x += go;
      p[k] = x + rag(i, k * STEP);
    }
    P.push(p);
    T.push(home);
  }
  const order = [0, 1, 2, 3, 4, 5, 6, 7].sort((a, b) => T[a] - T[b] || a - b);
  const pos = reader(P);
  return { n, hex, T, order, pos, first: T[order[0]], last: T[order[7]] };
}, 24);

export const after = (x) => {
  const photo = AT.off + x.last + 1.1;
  return { home: AT.off + x.first, photo, board: photo + 10, five: photo + 46 };
};

/* which film (1..8) a real race number and its 64-hex random number mean; null if invalid */
export function film(n, hex) {
  if (!Number.isInteger(n) || n < 1 || !isNumber(hex)) return null;
  return run(n, hex).order[0] + 1;
}

function resolveRace(which) {
  if (Number.isInteger(which) && which >= 1 && which <= 8) {
    return run(1, FILMS[which - 1].hex);
  }
  if (which && typeof which === "object") {
    if (isNumber(which.hex)) {
      const n = Number.isInteger(which.n) && which.n >= 1 ? which.n : 1;
      return run(n, which.hex);
    }
    const f = which.film ?? which.which;
    if (Number.isInteger(f) && f >= 1 && f <= 8) {
      return run(1, FILMS[f - 1].hex);
    }
  }
  return null;
}

/* live running order and leader (1..8) at second `at` (0..300) for a given film or race */
export function orderAt(which, at = 0) {
  const t = Number.isFinite(at) ? at : 0;
  const u = t - AT.off;
  const x = resolveRace(which);
  if (t < AT.parade) return { phase: "paddock", order: [0, 1, 2, 3, 4, 5, 6, 7], leader: null, finished: false };
  if (t < AT.gate) return { phase: "parade", order: [0, 1, 2, 3, 4, 5, 6, 7], leader: null, finished: false };
  if (u <= 0) return { phase: "gate", order: [0, 1, 2, 3, 4, 5, 6, 7], leader: null, finished: false };
  if (!x) return { phase: "running", order: [0, 1, 2, 3, 4, 5, 6, 7], leader: null, finished: false };

  if (u >= x.last) {
    const order = [...x.order];
    return { phase: "finish", order, leader: order[0] + 1, finished: true };
  }

  const S = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => x.pos(i, u));
  const order = [0, 1, 2, 3, 4, 5, 6, 7].sort((a, b) => {
    const aDone = x.T[a] <= u;
    const bDone = x.T[b] <= u;
    if (aDone && bDone) return x.T[a] - x.T[b] || a - b;
    if (aDone !== bDone) return aDone ? -1 : 1;
    return S[b] - S[a] || a - b;
  });
  const finished = u >= x.first;
  return { phase: finished ? "finish" : "running", order, leader: order[0] + 1, finished };
}

/* ---- YUV420 drawing helpers (BT.709 limited range) ---- */
const clamp8 = (n) => (n < 0 ? 0 : n > 255 ? 255 : n);

const mixYuv = (hexA, hexB, t) => {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToYuv(
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  );
};

const inkForHex = (hex) => {
  const [r, g, b] = hexToRgb(hex);
  return r * 0.3 + g * 0.59 + b * 0.11 > 128 ? YUV.ink : YUV.cream;
};

const YUV = {
  ink: hexToYuv(C.ink),
  deep: hexToYuv(C.deep),
  navy: hexToYuv(C.navy),
  cream: hexToYuv(C.cream),
  paper: hexToYuv(C.paper),
  sun: hexToYuv(C.sun),
  gold: hexToYuv(C.gold),
  blue: hexToYuv(C.blue),
  grey: hexToYuv(C.grey),
  rowBg: mixYuv(C.ink, C.navy, 0.22),
  rowRim: mixYuv(C.ink, C.navy, 0.45),
  topBg: mixYuv(C.ink, C.navy, 0.42),
  topRim: mixYuv(C.navy, C.blue, 0.35),
};

const STALL_YUV = STALL_COLORS.map(({ body, dark }) => ({
  body: hexToYuv(body),
  dark: hexToYuv(dark),
  ink: inkForHex(body),
}));

const FULL_CLIP = { x0: 0, y0: 0, x1: W, y1: H };

function fillRect(P, x, y, w, h, yuv, clip = FULL_CLIP) {
  const x0 = Math.max(clip.x0, x);
  const y0 = Math.max(clip.y0, y);
  const x1 = Math.min(clip.x1, x + w);
  const y1 = Math.min(clip.y1, y + h);
  if (x0 >= x1 || y0 >= y1) return;
  const [Y, U, V] = yuv;
  for (let j = y0; j < y1; j++) P.y.fill(Y, j * W + x0, j * W + x1);
  const cx0 = Math.max(clip.x0 >> 1, x0 >> 1);
  const cx1 = Math.min(clip.x1 >> 1, (x1 + 1) >> 1);
  const cy0 = Math.max(clip.y0 >> 1, y0 >> 1);
  const cy1 = Math.min(clip.y1 >> 1, (y1 + 1) >> 1);
  for (let cy = cy0; cy < cy1; cy++) {
    P.u.fill(U, cy * CW + cx0, cy * CW + cx1);
    P.v.fill(V, cy * CW + cx0, cy * CW + cx1);
  }
}

function measure(L, set, s) {
  const g = L.sets[set] || L.sets.bold;
  let w = 0;
  for (const c of s) w += (g[c] || g[" "] || [0])[0];
  return w;
}

function drawText(P, L, set, s, x, baseline, fgYuv, clip = FULL_CLIP) {
  const g = L.sets[set] || L.sets.bold;
  const [fgY, fgU, fgV] = fgYuv;
  let at = x;
  for (const ch of s) {
    const q = g[ch] || g[" "];
    if (!q) continue;
    const [adv, gx, gy, gw, gh, off] = q;
    if (gw > 0 && gh > 0) {
      const X = Math.round(at) + gx;
      const T = baseline + gy;
      const r0 = Math.max(clip.y0, T);
      const r1 = Math.min(clip.y1, T + gh);
      const c0 = Math.max(clip.x0, X);
      const c1 = Math.min(clip.x1, X + gw);
      for (let row = r0; row < r1; row++) {
        const srcRow = off + (row - T) * gw - X;
        const dstRow = row * W;
        for (let col = c0; col < c1; col++) {
          const a = L.alpha[srcRow + col];
          if (!a) continue;
          const d = dstRow + col;
          P.y[d] += ((fgY - P.y[d]) * a / 255) | 0;
        }
      }
      const cy0 = r0 >> 1;
      const cy1 = (r1 + 1) >> 1;
      const cx0 = c0 >> 1;
      const cx1 = (c1 + 1) >> 1;
      for (let cy = cy0; cy < cy1; cy++) {
        const py0 = cy << 1;
        const py1 = py0 + 1;
        const nRow = cy * CW;
        for (let cx = cx0; cx < cx1; cx++) {
          const px0 = cx << 1;
          const px1 = px0 + 1;
          let sumA = 0;
          if (py0 >= r0 && py0 < r1) {
            const sr = off + (py0 - T) * gw - X;
            if (px0 >= c0 && px0 < c1) sumA += L.alpha[sr + px0];
            if (px1 >= c0 && px1 < c1) sumA += L.alpha[sr + px1];
          }
          if (py1 >= r0 && py1 < r1) {
            const sr = off + (py1 - T) * gw - X;
            if (px0 >= c0 && px0 < c1) sumA += L.alpha[sr + px0];
            if (px1 >= c0 && px1 < c1) sumA += L.alpha[sr + px1];
          }
          if (!sumA) continue;
          const n = nRow + cx;
          P.u[n] = clamp8(P.u[n] + Math.round(((fgU - P.u[n]) * sumA) / 1020));
          P.v[n] = clamp8(P.v[n] + Math.round(((fgV - P.v[n]) * sumA) / 1020));
        }
      }
    }
    at += adv;
  }
}

function drawBadge(P, L, stallIndex, x, y, size, clip) {
  const st = STALL_YUV[stallIndex];
  fillRect(P, x, y, size, size, st.dark, clip);
  fillRect(P, x + 2, y + 2, size - 4, size - 4, st.body, clip);
  const label = String(stallIndex + 1);
  const set = size >= 40 && L.sets.stat && L.sets.stat[label] ? "stat" : "bold";
  const g = L.sets[set][label];
  const gw = g ? g[0] : measure(L, set, label);
  const gh = g ? g[4] : 18;
  const tx = x + Math.round((size - gw) / 2);
  const ty = y + Math.round((size + gh) / 2);
  drawText(P, L, set, label, tx, ty, st.ink, clip);
}

/* normalize jobs input (array of strings, array of seat objects, or map) into 8 entries */
function normalizeJobs(raw) {
  const list = Array.from({ length: 8 }, () => ({ text: "free", empty: true }));
  const src = raw && typeof raw === "object" && !Array.isArray(raw) && Array.isArray(raw.jobs) ? raw.jobs : raw;
  const assign = (idx, val) => {
    if (idx < 0 || idx >= 8) return;
    const s = typeof val === "string" ? val.trim() : val && typeof val === "object" ? String(val.job || "").trim() : "";
    if (!s) return;
    list[idx] = { text: job(s), empty: !!(val && typeof val === "object" && val.nobody) };
  };

  if (Array.isArray(src)) {
    let next = 0;
    for (let i = 0; i < src.length; i++) {
      const item = src[i];
      if (item && typeof item === "object" && Number.isInteger(item.seat) && item.seat >= 1 && item.seat <= 8) {
        assign(item.seat - 1, item);
      } else if (typeof item === "string" || item == null) {
        assign(i, item);
      } else if (item && typeof item === "object") {
        while (next < 8 && !list[next].empty) next++;
        assign(next, item.job);
        next++;
      }
    }
  } else if (src && typeof src === "object") {
    for (let s = 1; s <= 8; s++) {
      if (s in src) assign(s - 1, src[s]);
    }
  }
  return list;
}

const countdown = (secs) => {
  const q = Math.max(0, Math.ceil(secs - 1e-6));
  return `${Math.floor(q / 60)}:${String(q % 60).padStart(2, "0")}`;
};

/* returns { y, u, v } at 640x336 (u and v at 320x168), ready for paint.js inOrder() */
export function card(L, jobs, at = 0, which = null) {
  const buf = new Uint8Array((W * H * 3) >> 1);
  const P = {
    y: buf.subarray(0, W * H),
    u: buf.subarray(W * H, (W * H * 5) >> 2),
    v: buf.subarray((W * H * 5) >> 2),
  };

  let t = 0;
  let ref = which;
  if (typeof at === "number") {
    t = Number.isFinite(at) ? at : 0;
  } else if (at && typeof at === "object") {
    const rawT = at.t ?? at.at ?? at.seconds ?? 0;
    t = Number.isFinite(rawT) ? rawT : 0;
    if (ref == null) ref = at;
  }
  if (ref == null && jobs && typeof jobs === "object" && !Array.isArray(jobs)) {
    if (jobs.film != null || jobs.hex != null) ref = jobs;
  }

  const entries = normalizeJobs(jobs);
  const state = orderAt(ref, t);
  const rankOf = new Array(8).fill(-1);
  if (state.leader !== null) {
    state.order.forEach((stallIdx, rank) => {
      rankOf[stallIdx] = rank;
    });
  }

  /* flat navy background with crisp deep outer frame */
  fillRect(P, 0, 0, W, H, YUV.deep);
  fillRect(P, 2, 2, W - 4, H - 4, YUV.ink);

  /* top header bar (x = 8..632, y = 8..56) */
  const headClip = { x0: 8, y0: 8, x1: 632, y1: 56 };
  if (state.leader !== null) {
    const leadIdx = state.leader - 1;
    const leadJob = entries[leadIdx].text;
    if (state.finished) {
      fillRect(P, 8, 8, 624, 48, YUV.gold, headClip);
      fillRect(P, 10, 10, 620, 44, YUV.sun, headClip);
      fillRect(P, 10, 10, 620, 2, YUV.cream, headClip);
      drawText(P, L, "bold", "first", 22, 41, YUV.deep, headClip);
      const bx = 22 + Math.ceil(measure(L, "bold", "first")) + 16;
      drawBadge(P, L, leadIdx, (bx >> 1) << 1, 16, 32, headClip);
      drawText(P, L, "bold", leadJob, ((bx >> 1) << 1) + 44, 41, YUV.deep, headClip);
    } else {
      fillRect(P, 8, 8, 624, 48, YUV.sun, headClip);
      fillRect(P, 10, 10, 620, 44, YUV.deep, headClip);
      drawText(P, L, "bold", "in front", 22, 41, YUV.sun, headClip);
      const bx = 22 + Math.ceil(measure(L, "bold", "in front")) + 16;
      drawBadge(P, L, leadIdx, (bx >> 1) << 1, 16, 32, headClip);
      drawText(P, L, "bold", leadJob, ((bx >> 1) << 1) + 44, 41, YUV.paper, headClip);
    }
  } else {
    fillRect(P, 8, 8, 624, 48, YUV.rowRim, headClip);
    fillRect(P, 10, 10, 620, 44, YUV.deep, headClip);
    const title =
      state.phase === "paddock"
        ? "the horses"
        : state.phase === "parade"
          ? "the parade"
          : state.phase === "gate"
            ? "at the gate"
            : "on the grass";
    drawText(P, L, "bold", title, 22, 41, YUV.cream, headClip);
    if (t < AT.off) {
      const rightText = `off in ${countdown(AT.off - t)}`;
      const rw = Math.ceil(measure(L, "bold", rightText));
      drawText(P, L, "bold", rightText, 618 - rw, 41, YUV.sun, headClip);
    }
  }

  /* 8 stall rows: stalls 1-4 on left, 5-8 on right */
  const rowW = 308;
  const rowH = 60;
  const rowStride = 66;
  const startY = 64;

  for (let i = 0; i < 8; i++) {
    const col = i < 4 ? 0 : 1;
    const row = i % 4;
    const rx = col === 0 ? 8 : 324;
    const ry = startY + row * rowStride;
    const clip = { x0: rx, y0: ry, x1: rx + rowW, y1: ry + rowH };

    const rank = rankOf[i];
    const isLead = rank === 0;
    const isTop = rank === 1 || rank === 2;

    if (isLead) {
      fillRect(P, rx, ry, rowW, rowH, YUV.gold, clip);
      fillRect(P, rx + 2, ry + 2, rowW - 4, rowH - 4, YUV.sun, clip);
      fillRect(P, rx + 2, ry + 2, rowW - 4, 2, YUV.cream, clip);
    } else if (isTop) {
      fillRect(P, rx, ry, rowW, rowH, YUV.topRim, clip);
      fillRect(P, rx + 2, ry + 2, rowW - 4, rowH - 4, YUV.topBg, clip);
    } else {
      fillRect(P, rx, ry, rowW, rowH, YUV.rowRim, clip);
      fillRect(P, rx + 2, ry + 2, rowW - 4, rowH - 4, YUV.rowBg, clip);
    }

    drawBadge(P, L, i, rx + 8, ry + 8, 44, clip);

    const entry = entries[i];
    const textInk = isLead ? YUV.deep : entry.empty ? YUV.grey : YUV.paper;
    drawText(P, L, "bold", entry.text, rx + 62, ry + 39, textInk, clip);

    if (rank >= 0) {
      const pLabel = PLACE[rank];
      const pw = Math.ceil(measure(L, "bold", pLabel));
      const pInk = isLead ? YUV.deep : rank === 1 ? YUV.cream : rank === 2 ? YUV.blue : YUV.grey;
      drawText(P, L, "bold", pLabel, rx + rowW - 12 - pw, ry + 39, pInk, clip);
    }
  }

  return P;
}
