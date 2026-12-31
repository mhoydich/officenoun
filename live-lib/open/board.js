/* draws the eight open-office desks straight into a 640x336 YUV420 panel · CC0
   sibling of live-lib/floor/paint.js: returns { y, u, v }, never fetches, never waits. */
import { C, cast, plain } from "../desk.js";
import parts from "../noun-parts.js";
import { job } from "./jobs.js";
import { seedFor } from "./noun.js";

export const W = 640;
export const H = 336;
export const CW = W >> 1;
export const CH = H >> 1;
export const COLS = 4;
export const ROWS = 2;
export const DESKS = COLS * ROWS;
export const DW = W / COLS; // 160
export const DH = H / ROWS; // 168
export const PAGE_SECONDS = 12;

const clamp8 = (n) => (n < 0 ? 0 : n > 255 ? 255 : n);

/* hex ("13204d" or "#13204d") -> BT.709 limited-range [Y, U, V] */
export function rgbToYuv(r, g, b) {
  const yf = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const y = Math.round(16 + (219 / 255) * yf);
  const u = Math.round(128 + (224 / 255) * ((b - yf) / 1.8556));
  const v = Math.round(128 + (224 / 255) * ((r - yf) / 1.5748));
  return [clamp8(y), clamp8(u), clamp8(v)];
}

export function hexToRgb(hex) {
  const h = hex[0] === "#" ? hex.slice(1) : hex;
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function hexToYuv(hex) {
  const [r, g, b] = hexToRgb(hex);
  return rgbToYuv(r, g, b);
}

const mixRgb = (a, b, t) => [
  Math.round(a[0] + (b[0] - a[0]) * t),
  Math.round(a[1] + (b[1] - a[1]) * t),
  Math.round(a[2] + (b[2] - a[2]) * t),
];

const RGB = Object.fromEntries(Object.entries(C).map(([k, hex]) => [k, hexToRgb(hex)]));
const YUV = Object.fromEntries(Object.entries(C).map(([k, hex]) => [k, hexToYuv(hex)]));

/* precomputed Noun palette in BT.709 limited-range YUV */
const PAL_Y = new Uint8Array(parts.palette.length);
const PAL_U = new Uint8Array(parts.palette.length);
const PAL_V = new Uint8Array(parts.palette.length);
for (let i = 1; i < parts.palette.length; i++) {
  const [y, u, v] = hexToYuv(parts.palette[i]);
  PAL_Y[i] = y;
  PAL_U[i] = u;
  PAL_V[i] = v;
}

/* pre-decode RLE strings on first use so repeated draws stay well under 20 ms */
const decodedParts = new WeakMap();
function decodePart(entry) {
  let bytes = decodedParts.get(entry);
  if (!bytes) {
    const hex = entry[1];
    bytes = new Uint8Array(hex.length >> 1);
    for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    decodedParts.set(entry, bytes);
  }
  return bytes;
}

/* render a desk-sized RGB canvas (160x168) to a YUV420 template { y, u, v } */
function rgbCanvasToYuv(rgb, w, h) {
  const cw = w >> 1, ch = h >> 1;
  const y = new Uint8Array(w * h);
  const u = new Uint8Array(cw * ch);
  const v = new Uint8Array(cw * ch);
  const uFull = new Uint8Array(w * h);
  const vFull = new Uint8Array(w * h);
  for (let i = 0, p = 0; i < w * h; i++, p += 3) {
    const [yy, uu, vv] = rgbToYuv(rgb[p], rgb[p + 1], rgb[p + 2]);
    y[i] = yy;
    uFull[i] = uu;
    vFull[i] = vv;
  }
  for (let cy = 0; cy < ch; cy++) {
    const r0 = (cy << 1) * w, r1 = r0 + w, out = cy * cw;
    for (let cx = 0; cx < cw; cx++) {
      const c0 = cx << 1;
      u[out + cx] = (uFull[r0 + c0] + uFull[r0 + c0 + 1] + uFull[r1 + c0] + uFull[r1 + c0 + 1] + 2) >> 2;
      v[out + cx] = (vFull[r0 + c0] + vFull[r0 + c0 + 1] + vFull[r1 + c0] + vFull[r1 + c0 + 1] + 2) >> 2;
    }
  }
  return { y, u, v };
}

function makeDeskTemplates() {
  const make = (lit) => {
    const rgb = new Uint8Array(DW * DH * 3);
    const set = (x, y, col) => {
      if (x < 0 || x >= DW || y < 0 || y >= DH) return;
      const at = (y * DW + x) * 3;
      rgb[at] = col[0];
      rgb[at + 1] = col[1];
      rgb[at + 2] = col[2];
    };
    const rect = (x, y, w, h, col) => {
      const x0 = Math.max(0, x), y0 = Math.max(0, y), x1 = Math.min(DW, x + w), y1 = Math.min(DH, y + h);
      for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) set(i, j, col);
    };

    /* outer frame: deep evening blue so desks stay cleanly framed */
    rect(0, 0, DW, DH, RGB.deep);

    const wallBase = lit ? mixRgb(RGB.ink, RGB.navy, 0.22) : mixRgb(RGB.deep, RGB.ink, 0.55);
    const warmWall = mixRgb(RGB.ink, RGB.sun, 0.34);
    const brightCone = mixRgb(RGB.ink, RGB.cream, 0.44);
    const warmBehindNoun = mixRgb(RGB.navy, RGB.sun, 0.16);

    /* evening office wall (y = 2..99, x = 2..157) */
    for (let j = 2; j < 100; j++) {
      for (let i = 2; i < DW - 2; i++) {
        if (!lit) {
          set(i, j, wallBase);
        } else {
          /* warm evening lamp glow radiating from the lamp bulb at (126, 63) across the bay */
          let col = wallBase;
          const dCenter = Math.hypot((i - 84) * 0.78, (j - 60) * 0.95);
          if (dCenter < 92) {
            const roomGlow = Math.pow(1 - dCenter / 92, 1.45);
            col = mixRgb(col, warmBehindNoun, roomGlow * 0.55);
          }
          if (j >= 58 && i >= 66 && i <= 154) {
            /* downward lamp cone onto wall and behind desk */
            const coneHalf = 11 + (j - 58) * 0.92;
            const dCone = Math.abs(i - 124);
            if (dCone < coneHalf) {
              const t = Math.max(0, 1 - dCone / coneHalf) * Math.max(0.28, 1 - (j - 58) / 72);
              col = mixRgb(col, brightCone, Math.min(1, t * 0.92));
            }
          }
          const dist = Math.hypot((i - 124) * 0.72, j - 63);
          if (dist < 82) {
            const halo = Math.pow(1 - dist / 82, 1.65);
            col = mixRgb(col, warmWall, halo * 0.62);
          }
          set(i, j, col);
        }
      }
    }

    /* subtle evening office window on the upper-left wall (x = 8..34, y = 12..54) */
    const winFrame = lit ? mixRgb(RGB.ink, RGB.navy, 0.55) : mixRgb(RGB.deep, RGB.ink, 0.85);
    const winSky = RGB.deep;
    rect(8, 12, 26, 42, winFrame);
    rect(10, 14, 22, 38, winSky);
    /* window mullions */
    rect(20, 14, 2, 38, winFrame);
    rect(10, 32, 22, 2, winFrame);
    /* tiny evening stars / distant lights in the night window */
    const starCol = lit ? mixRgb(RGB.cream, RGB.navy, 0.35) : mixRgb(RGB.grey, RGB.deep, 0.65);
    rect(14, 19, 2, 2, starCol);
    rect(26, 24, 2, 2, starCol);
    rect(15, 42, 2, 2, mixRgb(RGB.sun, RGB.deep, lit ? 0.45 : 0.72));

    /* subtle baseboard / dado shadow just above desk */
    rect(2, 96, DW - 4, 4, lit ? mixRgb(RGB.ink, RGB.dark, 0.38) : mixRgb(RGB.deep, RGB.ink, 0.35));

    /* empty desk chair back peeking behind an unoccupied desk */
    if (!lit) {
      const chair = mixRgb(RGB.deep, RGB.navy, 0.38);
      const chairEdge = mixRgb(RGB.deep, RGB.navy, 0.55);
      rect(42, 68, 36, 32, chair);
      rect(44, 64, 32, 4, chair);
      rect(42, 68, 36, 2, chairEdge);
      rect(42, 68, 2, 32, chairEdge);
      rect(76, 68, 2, 32, chairEdge);
    }

    /* desk lamp on the right (x = 112..148, resting on desk y = 100) */
    const baseCol = lit ? RGB.gold : mixRgb(RGB.deep, RGB.navy, 0.55);
    const stemCol = lit ? RGB.oak : mixRgb(RGB.deep, RGB.navy, 0.48);
    const shadeCol = lit ? RGB.red : mixRgb(RGB.ink, RGB.navy, 0.55);
    const shadeHi = lit ? RGB.coral : mixRgb(RGB.ink, RGB.navy, 0.72);
    const shadeDark = lit ? mixRgb(RGB.red, RGB.deep, 0.35) : RGB.ink;

    /* base */
    rect(126, 94, 22, 6, baseCol);
    rect(130, 92, 14, 2, lit ? RGB.sun : stemCol);
    /* stem rising and arching slightly toward the desk */
    rect(136, 62, 4, 30, stemCol);
    rect(132, 58, 8, 4, stemCol);
    rect(126, 56, 8, 4, stemCol);
    /* lamp shade */
    rect(120, 52, 16, 3, shadeCol);
    rect(116, 55, 22, 4, shadeCol);
    rect(114, 59, 26, 4, shadeDark);
    rect(118, 55, 6, 3, shadeHi);
    /* bulb & inner light under shade */
    if (lit) {
      rect(118, 63, 18, 3, RGB.sun);
      rect(122, 63, 10, 3, RGB.cream);
      rect(124, 66, 6, 2, RGB.paper);
    } else {
      rect(120, 63, 14, 2, RGB.deep);
    }

    /* wooden desktop ledge (y = 100..103) */
    if (lit) {
      rect(2, 100, DW - 4, 2, RGB.oak);
      rect(2, 102, DW - 4, 2, RGB.wood);
      /* warm lamplight highlight across desktop under the lamp */
      rect(98, 100, 52, 2, mixRgb(RGB.oak, RGB.sun, 0.55));
      rect(112, 100, 28, 2, mixRgb(RGB.oak, RGB.cream, 0.5));
    } else {
      rect(2, 100, DW - 4, 2, RGB.dark);
      rect(2, 102, DW - 4, 2, mixRgb(RGB.dark, RGB.deep, 0.45));
    }

    /* desk front side rails beside the plate (y = 104..165) */
    const sideWood = lit ? RGB.dark : mixRgb(RGB.dark, RGB.deep, 0.65);
    rect(2, 104, 2, 62, sideWood);
    rect(DW - 4, 104, 2, 62, sideWood);

    /* default plate fill for empty desk */
    if (!lit) {
      const plateBg = RGB.ink;
      const plateRim = mixRgb(RGB.ink, RGB.navy, 0.55);
      rect(4, 104, DW - 8, 62, plateRim);
      rect(6, 106, DW - 12, 58, plateBg);
    }

    return rgbCanvasToYuv(rgb, DW, DH);
  };

  return { empty: make(false), lit: make(true) };
}

const TEMPLATES = makeDeskTemplates();

/* precomputed plate colors */
const PLATE = {
  emptyBg: YUV.ink,
  emptyText: YUV.grey,
  workRim: YUV.wood,
  workHi: YUV.oak,
  workBg: YUV.ink,
  workName: YUV.paper,
  workJob: YUV.sun,
  staffRim: YUV.navy,
  staffBg: YUV.blue,
  staffName: YUV.deep,
  staffJob: YUV.ink,
  doneRim: YUV.gold,
  doneHi: YUV.cream,
  doneBg: YUV.sun,
  doneName: YUV.deep,
  doneJob: YUV.ink,
  aiBg: YUV.ink,
  aiText: YUV.paper,
  pageRim: YUV.sun,
  pageBg: YUV.deep,
  pageText: YUV.cream,
};

function copyTemplate(P, tpl, x0, y0) {
  for (let j = 0; j < DH; j++) {
    P.y.set(tpl.y.subarray(j * DW, (j + 1) * DW), (y0 + j) * W + x0);
  }
  const cx0 = x0 >> 1, cy0 = y0 >> 1, cdw = DW >> 1, cdh = DH >> 1;
  for (let j = 0; j < cdh; j++) {
    const src = j * cdw, dst = (cy0 + j) * CW + cx0;
    P.u.set(tpl.u.subarray(src, src + cdw), dst);
    P.v.set(tpl.v.subarray(src, src + cdw), dst);
  }
}

/* even-aligned rectangle fill (strictly clipped to [clip.x0, clip.x1) x [clip.y0, clip.y1)) */
function fillRect(P, x, y, w, h, yuv, clip) {
  const x0 = Math.max(clip.x0, x), y0 = Math.max(clip.y0, y);
  const x1 = Math.min(clip.x1, x + w), y1 = Math.min(clip.y1, y + h);
  if (x0 >= x1 || y0 >= y1) return;
  const [Y, U, V] = yuv;
  for (let j = y0; j < y1; j++) P.y.fill(Y, j * W + x0, j * W + x1);
  const cx0 = x0 >> 1, cx1 = (x1 + 1) >> 1, cy0 = y0 >> 1, cy1 = (y1 + 1) >> 1;
  const ccx0 = clip.x0 >> 1, ccx1 = clip.x1 >> 1, ccy0 = clip.y0 >> 1, ccy1 = clip.y1 >> 1;
  const ux0 = Math.max(ccx0, cx0), ux1 = Math.min(ccx1, cx1);
  const uy0 = Math.max(ccy0, cy0), uy1 = Math.min(ccy1, cy1);
  for (let cy = uy0; cy < uy1; cy++) {
    P.u.fill(U, cy * CW + ux0, cy * CW + ux1);
    P.v.fill(V, cy * CW + ux0, cy * CW + ux1);
  }
}

/* measure text advance width in L.sets[set] */
function measure(L, set, s) {
  const g = L.sets[set];
  let w = 0;
  for (const c of s) w += (g[c] || g[" "] || [0])[0];
  return w;
}

/* clean name to drawable chars, <= 10 chars, and fitting within maxWidth px */
export function fitName(L, rawName, deskNumber, maxWidth, set = "bold") {
  const g = L.sets[set];
  const ascii = plain(rawName, 64);
  let drawable = "";
  for (const ch of ascii) {
    if (g[ch]) drawable += ch;
  }
  drawable = drawable.replace(/\s+/g, " ").trim(); const whole = drawable; drawable = drawable.slice(0, 10).trim();
  if (!drawable) drawable = `desk ${deskNumber}`;

  let out = "";
  let at = 0;
  for (const ch of drawable) {
    const q = g[ch];
    if (!q) continue;
    const [adv, gx, , gw] = q;
    const rightEdge = Math.max(at + adv, Math.round(at) + gx + gw);
    if (rightEdge > maxWidth) break;
    out += ch;
    at += adv;
  }
  /* "night owl" that won't fit is "night", not "night ow". a first word of three letters or less stays as it was cut */
  if (out && whole.startsWith(out) && out.length < whole.length && whole[out.length] !== " " && out.lastIndexOf(" ") > 3) out = out.slice(0, out.lastIndexOf(" "));
  out = out.trim();
  if (out) return out;

  /* fallback if even deskNumber is somehow wider than maxWidth */
  const fb = `desk ${deskNumber}`;
  let fbOut = "";
  let fbAt = 0;
  for (const ch of fb) {
    const q = g[ch];
    if (!q) continue;
    if (fbAt + q[0] > maxWidth) break;
    fbOut += ch;
    fbAt += q[0];
  }
  return fbOut.trim();
}

/* background-aware, clipped YUV420 glyph renderer with 2x2 box-averaged chroma */
function drawText(P, L, set, s, x, baseline, fgYuv, clip) {
  const g = L.sets[set];
  const [fgY, fgU, fgV] = fgYuv;
  let at = x;

  for (const ch of s) {
    const q = g[ch] || g[" "];
    if (!q) continue;
    const [adv, gx, gy, gw, gh, off] = q;
    if (gw > 0 && gh > 0) {
      const X = Math.round(at) + gx;
      const T = baseline + gy;
      const r0 = Math.max(clip.y0, T), r1 = Math.min(clip.y1, T + gh);
      const c0 = Math.max(clip.x0, X), c1 = Math.min(clip.x1, X + gw);

      /* luma per pixel */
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

      /* chroma per 2x2 block, strictly inside clip */
      const cy0 = r0 >> 1, cy1 = (r1 + 1) >> 1;
      const cx0 = c0 >> 1, cx1 = (c1 + 1) >> 1;
      for (let cy = cy0; cy < cy1; cy++) {
        const py0 = cy << 1, py1 = py0 + 1;
        const nRow = cy * CW;
        for (let cx = cx0; cx < cx1; cx++) {
          const px0 = cx << 1, px1 = px0 + 1;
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

/* reusable 32x32 Noun pixel buffer (0 = transparent, else palette index) */
const nounGrid = new Uint8Array(32 * 32);

function paintNoun(P, seed, nx, ny, clip) {
  const q = cast(seed);
  nounGrid.fill(0);
  for (const part of [q.body, q.acc, q.head, q.glasses]) {
    const b = decodePart(part);
    const top = b[1], right = b[2], left = b[4];
    let i = left, j = top;
    for (let k = 5; k < b.length; k += 2) {
      const len = b[k], col = b[k + 1];
      for (let n = 0; n < len; n++) {
        if (col && i >= 0 && i < 32 && j >= 0 && j < 32) nounGrid[(j << 5) | i] = col;
        if (++i >= right) {
          i = left;
          j++;
        }
      }
    }
  }

  /* blit 32x32 at 3x (96x96) to luma, strictly clipped */
  for (let sy = 0; sy < 32; sy++) {
    const rowOff = sy << 5;
    const py = ny + sy * 3;
    for (let sx = 0; sx < 32; sx++) {
      const idx = nounGrid[rowOff | sx];
      if (!idx) continue;
      const Y = PAL_Y[idx];
      const px = nx + sx * 3;
      for (let dy = 0; dy < 3; dy++) {
        const y = py + dy;
        if (y < clip.y0 || y >= clip.y1) continue;
        const dst = y * W;
        for (let dx = 0; dx < 3; dx++) {
          const x = px + dx;
          if (x >= clip.x0 && x < clip.x1) P.y[dst + x] = Y;
        }
      }
    }
  }

  /* exact 2x2 box-filtered chroma over the 96x96 Noun footprint (nx, ny are even) */
  const xStart = Math.max(clip.x0, nx) >> 1;
  const xEnd = Math.min(clip.x1, nx + 96) >> 1;
  const yStart = Math.max(clip.y0, ny) >> 1;
  const yEnd = Math.min(clip.y1, ny + 96) >> 1;

  for (let cy = yStart; cy < yEnd; cy++) {
    const ly0 = (cy << 1) - ny, ly1 = ly0 + 1;
    const sy0 = (ly0 / 3) | 0, sy1 = (ly1 / 3) | 0;
    const r0 = sy0 << 5, r1 = sy1 << 5;
    const dstRow = cy * CW;
    for (let cx = xStart; cx < xEnd; cx++) {
      const lx0 = (cx << 1) - nx, lx1 = lx0 + 1;
      const sx0 = (lx0 / 3) | 0, sx1 = (lx1 / 3) | 0;
      const p00 = nounGrid[r0 | sx0];
      const p01 = nounGrid[r0 | sx1];
      const p10 = nounGrid[r1 | sx0];
      const p11 = nounGrid[r1 | sx1];
      if (!(p00 | p01 | p10 | p11)) continue;
      const n = dstRow + cx;
      const bgU = P.u[n], bgV = P.v[n];
      const uSum =
        (p00 ? PAL_U[p00] : bgU) +
        (p01 ? PAL_U[p01] : bgU) +
        (p10 ? PAL_U[p10] : bgU) +
        (p11 ? PAL_U[p11] : bgU);
      const vSum =
        (p00 ? PAL_V[p00] : bgV) +
        (p01 ? PAL_V[p01] : bgV) +
        (p10 ? PAL_V[p10] : bgV) +
        (p11 ? PAL_V[p11] : bgV);
      P.u[n] = (uSum + 2) >> 2;
      P.v[n] = (vSum + 2) >> 2;
    }
  }
}

/* assign seats into 1-based desk slots across pages of 8 */
function arrange(seats) {
  const list = Array.isArray(seats) ? seats : [];
  const byDesk = new Map();
  const unplaced = [];
  for (const s of list) {
    if (!s || typeof s !== "object") continue;
    const num = Number.isInteger(s.seat) && s.seat >= 1 ? s.seat : null;
    if (num && !byDesk.has(num)) byDesk.set(num, s);
    else unplaced.push(s);
  }
  let next = 1;
  for (const s of unplaced) {
    while (byDesk.has(next)) next++;
    byDesk.set(next, s);
    next++;
  }
  let maxDesk = 0;
  for (const k of byDesk.keys()) if (k > maxDesk) maxDesk = k;
  const pages = Math.max(1, Math.ceil(maxDesk / DESKS));
  return { byDesk, pages };
}

function drawDesk(P, L, slot, seat, deskNumber, shiftLeftForBadge) {
  const col = slot % COLS;
  const row = (slot / COLS) | 0;
  const x0 = col * DW;
  const y0 = row * DH;
  const clip = { x0, y0, x1: x0 + DW, y1: y0 + DH };

  if (!seat) {
    copyTemplate(P, TEMPLATES.empty, x0, y0);
    const label = "free";
    const tw = measure(L, "bold", label);
    const tx = x0 + Math.round((DW - tw) / 2);
    drawText(P, L, "bold", label, tx, y0 + 142, PLATE.emptyText, clip);
    return;
  }

  copyTemplate(P, TEMPLATES.lit, x0, y0);

  const isStaff = Boolean(seat.staff);
  const isDone = Boolean(seat.done);

  /* whole 96x96 Noun behind the desk (nx, ny even for crisp chroma alignment) */
  const nx = x0 + (shiftLeftForBadge ? 2 : 12);
  const ny = y0 + 4;

  /* plate max text width: staff plates reserve top-right for the "ai" pill */
  const plateLeft = x0 + 4;
  const plateTop = y0 + 104;
  const plateW = DW - 8; // 152
  const plateH = 62;
  const textX = x0 + 10;
  const nameMaxW = isStaff ? 106 : 140;

  const displayName = fitName(L, seat.name, deskNumber, nameMaxW, "bold");
  const displayJob = job(seat.job);

  /* same name always gets the same Noun */
  const seedKey = String(seat.name || "").trim() || displayName;
  paintNoun(P, seedFor(seedKey), nx, ny, clip);

  /* nameplate background & trim */
  if (isDone) {
    fillRect(P, plateLeft, plateTop, plateW, plateH, PLATE.doneRim, clip);
    fillRect(P, plateLeft + 2, plateTop + 2, plateW - 4, plateH - 4, PLATE.doneBg, clip);
    fillRect(P, plateLeft + 2, plateTop + 2, plateW - 4, 2, PLATE.doneHi, clip);
  } else if (isStaff) {
    fillRect(P, plateLeft, plateTop, plateW, plateH, PLATE.staffRim, clip);
    fillRect(P, plateLeft + 2, plateTop + 2, plateW - 4, plateH - 4, PLATE.staffBg, clip);
  } else {
    fillRect(P, plateLeft, plateTop, plateW, plateH, PLATE.workRim, clip);
    fillRect(P, plateLeft + 2, plateTop + 2, plateW - 4, plateH - 4, PLATE.workBg, clip);
    fillRect(P, plateLeft + 2, plateTop, plateW - 4, 2, PLATE.workHi, clip);
  }

  const nameInk = isDone ? PLATE.doneName : isStaff ? PLATE.staffName : PLATE.workName;
  const jobInk = isDone ? PLATE.doneJob : isStaff ? PLATE.staffJob : PLATE.workJob;

  /* name on line 1 (baseline y0+127), job on line 2 (baseline y0+154) */
  drawText(P, L, "bold", displayName, textX, y0 + 127, nameInk, clip);
  drawText(P, L, "bold", displayJob, textX, y0 + 154, jobInk, clip);

  /* an AI's plate always says "ai" */
  if (isStaff) {
    const aiW = Math.ceil(measure(L, "bold", "ai"));
    const pillW = ((aiW + 10 + 1) >> 1) << 1; // even width (~32)
    const pillH = 22;
    const pillX = ((x0 + DW - 8 - pillW) >> 1) << 1;
    const pillY = y0 + 108;
    fillRect(P, pillX, pillY, pillW, pillH, PLATE.aiBg, clip);
    const aiX = pillX + Math.round((pillW - aiW) / 2);
    drawText(P, L, "bold", "ai", aiX, pillY + 19, PLATE.aiText, clip);
  }
}

function drawPageBadge(P, L, pageIndex, pages) {
  const label = `${pageIndex + 1} of ${pages}`;
  const tw = Math.ceil(measure(L, "bold", label));
  const bw = ((tw + 14 + 1) >> 1) << 1; // even width
  const bh = 28;
  const bx = ((W - 4 - bw) >> 1) << 1;
  const by = 4;
  const clip = { x0: (COLS - 1) * DW, y0: 0, x1: W, y1: DH };
  fillRect(P, bx, by, bw, bh, PLATE.pageRim, clip);
  fillRect(P, bx + 2, by + 2, bw - 4, bh - 4, PLATE.pageBg, clip);
  const tx = bx + Math.round((bw - tw) / 2);
  drawText(P, L, "bold", label, tx, by + 23, PLATE.pageText, clip);
}

/* returns { y, u, v } at 640x336 (u and v at 320x168), ready for paint.js inOrder() */
export function board(L, seats, now = 0) {
  const buf = new Uint8Array((W * H * 3) >> 1);
  const P = {
    y: buf.subarray(0, W * H),
    u: buf.subarray(W * H, (W * H * 5) >> 2),
    v: buf.subarray((W * H * 5) >> 2),
  };

  const { byDesk, pages } = arrange(seats);
  const t = Number.isFinite(now) ? now : 0;
  const pageIndex = pages > 1 ? (((Math.floor(t / PAGE_SECONDS) % pages) + pages) % pages) : 0;
  const startDesk = pageIndex * DESKS + 1;

  for (let slot = 0; slot < DESKS; slot++) {
    const deskNumber = startDesk + slot;
    const seat = byDesk.get(deskNumber) || null;
    drawDesk(P, L, slot, seat, deskNumber, pages > 1 && slot === COLS - 1);
  }

  if (pages > 1) {
    drawPageBadge(P, L, pageIndex, pages);
  }

  return P;
}
