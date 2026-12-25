/* The building, the cloth, the hanging platform, the shuttle, the two weavers,
   the 1080x1350 share picture, and the folded shelf swatches.
   Uses window.Cloth, window.CAST, window.SONG, and window.BIRD_SPRITE as drawn in the film. */

import { dayLabel, formatClock } from "./sky.js";

const TAU = Math.PI * 2;
const CELL = 7;
const HI = 2;
const WOOD = "#b5723c";
const WOOD2 = "#8a4f26";
const ROPE = "#d8b98a";

export const WIDE = {
  W: 1080,
  H: 1320,
  CELL,
  CX: 204,
  CY: 170,
  PIX: 5,
  weavers: [22, 898],
  ropes: [26, 1054],
  plank: [14, 1052],
  windows: [34, 946],
  winW: 100
};

/* Phone layout: cloth takes 71% of the width (672 / 944) while keeping both weavers 100% whole. */
export const NARROW = {
  W: 944,
  H: 1280,
  CELL,
  CX: 136,
  CY: 132,
  PIX: 4,
  weavers: [4, 812],
  ropes: [12, 932],
  plank: [4, 936],
  windows: [14, 830],
  winW: 100
};

const ease = (x) => {
  const v = Math.max(0, Math.min(1, x));
  return v * v * (3 - 2 * v);
};

function wallColor(m, up, down, C) {
  const stops = [
    [0, "#0b1230"],
    [up - 90, "#141a44"],
    [up - 30, "#5b3560"],
    [up + 20, "#d98a63"],
    [up + 80, "#ecc993"],
    [up + 160, "#e6dfcb"],
    [down - 140, "#e6dfcb"],
    [down - 60, "#ecc993"],
    [down - 10, "#d98a63"],
    [down + 28, "#5b3560"],
    [down + 75, "#141a44"],
    [1440, "#0b1230"]
  ];
  for (let i = 1; i < stops.length; i++) {
    if (m <= stops[i][0]) {
      const a = stops[i - 1], b = stops[i];
      return C.mix(a[1], b[1], (m - a[0]) / (b[0] - a[0] || 1));
    }
  }
  return "#0b1230";
}

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

/* Pre-render the two whole Nouns weavers at a given integer pixel size. */
const castCache = new Map();
function getWeavers(pix) {
  if (castCache.has(pix)) return castCache.get(pix);
  const sprites = (window.CAST || []).map((grid) => {
    const c = document.createElement("canvas");
    c.width = c.height = 32 * pix;
    const q = c.getContext("2d");
    grid.forEach((row, y) => row.forEach((col, x) => {
      if (col) {
        q.fillStyle = col;
        q.fillRect(x * pix, y * pix, pix, pix);
      }
    }));
    return c;
  });
  castCache.set(pix, sprites);
  return sprites;
}

/* Pre-render one day's woven twill ground (with night specks + moon & sun landmarks). */
const groundCache = new Map();
export function dayGround(dayKey, up, down) {
  const key = `${dayKey}:${up}:${down}`;
  if (groundCache.has(key)) return groundCache.get(key);
  const C = window.Cloth;
  const specks = [];
  for (let i = 0; i < 85; i++) {
    specks.push({
      x: Math.floor(C.rnd(i, 5) * C.COLS),
      m: i < 70 ? C.rnd(i, 9) * 38 : 75 + C.rnd(i, 9) * 44,
      c: ["#ffb81f", "#fff3dc", "#ff9fb0"][i % 3]
    });
  }
  // Subtle stars again after dusk on completed cloths
  for (let i = 0; i < 36; i++) {
    const start = Math.min(1380, down + 75);
    specks.push({
      x: Math.floor(C.rnd(i + 90, 7) * C.COLS),
      m: start + C.rnd(i + 90, 11) * Math.max(20, 1435 - start),
      c: ["#fff3dc", "#ffb81f", "#ff9fb0"][i % 3]
    });
  }
  const cv = C.ground(CELL * HI, up, down, specks);
  const q = cv.getContext("2d");
  const sunRow = Math.max(0, Math.min(C.ROWS - 10, Math.round(up / C.PER) - 5));
  C.sew(q, "moon", 66, 9, "#fff3dc", CELL * HI, 1, up, down);
  C.sew(q, "sun", 14, sunRow, "#ffb81f", CELL * HI, 1, up, down);
  if (groundCache.size > 10) groundCache.delete(groundCache.keys().next().value);
  groundCache.set(key, cv);
  return cv;
}

function drawBuilding(g, L, m, up, down, C) {
  const W = L.W, H = L.H;
  const w = wallColor(m, up, down, C);
  const night = C.lum(w) < 0.35;
  const sk = C.sky(m, up, down);

  g.fillStyle = sk;
  g.fillRect(0, 0, W, H);

  const roof = L.CY - 34;
  g.fillStyle = w;
  g.fillRect(0, roof, W, H - roof);
  g.fillStyle = C.shade(w, night ? 1.5 : 0.86);
  g.fillRect(0, roof - 14, W, 20);

  // Stars in the sky above the roof before dawn or after dusk
  const starAlpha = m < up
    ? C.cl(1 - (m - (up - 120)) / 90)
    : m > down + 15
      ? C.cl((m - (down + 15)) / 70)
      : 0;
  if (starAlpha > 0.02) {
    g.fillStyle = "#fff3dc";
    for (let i = 0; i < 46; i++) {
      g.globalAlpha = starAlpha * (0.35 + 0.5 * C.rnd(i, 4));
      g.fillRect(C.rnd(i, 1) * W, C.rnd(i, 2) * Math.max(20, roof - 28), 3, 3);
    }
    g.globalAlpha = 1;
  }

  // Facade floor courses
  g.fillStyle = C.shade(w, night ? 1.22 : 0.93);
  for (let y = roof + 186; y < H + 80; y += 196) g.fillRect(0, y, W, 8);

  // Building windows on both flanks
  const ww = L.winW;
  for (let r = 0; r < 7; r++) {
    for (const x of L.windows) {
      const y = roof + 44 + r * 196;
      if (y > H) continue;
      const on = C.rnd(r + 20, x) < 0.45;
      const lit = on && (m < up - 20 + C.rnd(r, x) * 40 || m > down + 15 + C.rnd(r, x) * 35);
      g.fillStyle = C.shade(w, night ? 0.7 : 0.8);
      g.fillRect(x - 6, y - 6, ww + 12, 120);
      g.fillStyle = lit ? "#ffcf6b" : C.mix(sk, night ? "#0b1230" : "#ffffff", night ? 0.55 : 0.25);
      g.fillRect(x, y, ww, 108);
      g.fillStyle = C.shade(w, night ? 0.7 : 0.8);
      g.fillRect(x + Math.floor(ww / 2) - 3, y, 6, 108);
      if (!lit) {
        g.fillStyle = "rgba(255,255,255,.18)";
        g.beginPath();
        g.moveTo(x + 8, y + 40);
        g.lineTo(x + 34, y + 6);
        g.lineTo(x + 42, y + 6);
        g.lineTo(x + 8, y + 54);
        g.fill();
      }
    }
  }
}

function drawBirdSprite(g, pose, x, y, s, flip) {
  const { B, BP } = window.BIRD_SPRITE || {};
  if (!B || !B[pose]) return;
  g.save();
  g.translate(x, y);
  if (flip) g.scale(-1, 1);
  const m = B[pose], w = 13 * s, h = m.length * s;
  m.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch !== ".") {
      g.fillStyle = BP[ch];
      g.fillRect(Math.round(i * s - w / 2), Math.round(j * s - h), Math.ceil(s), Math.ceil(s));
    }
  }));
  g.restore();
}

function drawSelectionFrame(g, x, y, w, h, color, thick = 4) {
  const pad = 7, len = 16;
  const x0 = x - pad, y0 = y - pad, x1 = x + w + pad, y1 = y + h + pad;
  g.strokeStyle = color;
  g.lineWidth = thick;
  g.lineCap = "square";
  g.beginPath();
  // Four crisp flat corners
  g.moveTo(x0, y0 + len); g.lineTo(x0, y0); g.lineTo(x0 + len, y0);
  g.moveTo(x1 - len, y0); g.lineTo(x1, y0); g.lineTo(x1, y0 + len);
  g.moveTo(x0, y1 - len); g.lineTo(x0, y1); g.lineTo(x0 + len, y1);
  g.moveTo(x1 - len, y1); g.lineTo(x1, y1); g.lineTo(x1, y1 - len);
  g.stroke();
}

function drawNeedle(g, ax, ay) {
  g.strokeStyle = "#fff3dc";
  g.lineWidth = 2.5;
  g.beginPath();
  g.moveTo(ax, ay);
  g.lineTo(ax + 34, ay - 22);
  g.stroke();
  g.fillStyle = "#cfd6e6";
  g.beginPath();
  g.moveTo(ax - 2, ay + 3);
  g.lineTo(ax + 36, ay - 26);
  g.lineTo(ax + 39, ay - 20);
  g.closePath();
  g.fill();
}

function drawClothAndStitches(g, L, opts, C) {
  const { dayKey, displayMinute, up, down, stitches, selectedId, hoverId, sewing, nowSec, reducedMotion, playMinute, birdSinging } = opts;
  const CW = C.COLS * L.CELL;
  const CH = C.ROWS * L.CELL;
  const CX = L.CX, CY = L.CY;
  const fell = CY + (C.cl(displayMinute, 0, 1440) / C.PER) * L.CELL;
  const bot = CY + CH;

  // Drop shadow behind woven part
  g.fillStyle = "rgba(6,10,30,.20)";
  g.fillRect(CX + 12, CY + 10, CW, Math.max(0, fell - CY));

  // Bare hanging warp threads below fell
  const lw = C.lum(wallColor(displayMinute, up, down, C)) > 0.6;
  if (fell < bot) {
    for (let x = 0; x < C.COLS; x++) {
      const a = CX + (x + 0.5) * L.CELL;
      g.fillStyle = lw
        ? (x % 2 ? "rgba(255,250,236,.95)" : "rgba(176,142,98,.62)")
        : (x % 2 ? "rgba(255,246,226,.86)" : "rgba(236,214,178,.86)");
      g.fillRect(a - 1.1, fell, 2.2, bot - fell + 10);
    }
    g.fillStyle = "rgba(6,10,30,.12)";
    for (let y = Math.ceil((fell - CY + 60) / 84) * 84 + CY; y < bot; y += 84) {
      g.fillRect(CX, y, CW, 2);
    }
  }

  // Woven twill ground up to fell
  const groundCv = dayGround(dayKey, up, down);
  const h = fell - CY;
  if (h > 0) {
    g.drawImage(groundCv, 0, 0, CW * HI, h * HI, CX, CY, CW, h);
  }

  // Stitches sewn into the cloth (clipped to cloth edges so 12:05am stitches aren't cut in half)
  g.save();
  g.beginPath();
  g.rect(CX, CY, CW, CH);
  g.clip();
  g.translate(CX, CY);

  for (const s of stitches || []) {
    let p = 1;
    if (sewing && sewing.id === s.id && !reducedMotion) {
      p = C.cl((nowSec - sewing.startSec) / 1.75);
    }
    const tip = C.sew(g, s.motif || "knot", s.col, s.row, s.color || "#ff5f3f", L.CELL, p, up, down);
    if (tip && p < 1) {
      drawNeedle(g, (s.col + tip[0] + 0.5) * L.CELL, (s.row + tip[1] + 0.5) * L.CELL);
    }
    const isSelected = selectedId && s.id === selectedId;
    const isHover = hoverId && s.id === hoverId && !isSelected;
    if (isSelected || isHover) {
      const gr = C.sky((s.row + 5) * C.PER, up, down);
      const col = C.lum(gr) > 0.55 ? "#13204d" : "#fff3dc";
      g.globalAlpha = isSelected ? 1 : 0.55;
      drawSelectionFrame(g, s.col * L.CELL, s.row * L.CELL, 13 * L.CELL, 10 * L.CELL, col, isSelected ? 4 : 3);
      g.globalAlpha = 1;
    }
  }

  // Playhead line during "hear the day"
  if (typeof playMinute === "number" && playMinute >= 0) {
    const py = (playMinute / C.PER) * L.CELL;
    const sk = C.sky(playMinute, up, down);
    g.fillStyle = C.lum(sk) > 0.55 ? "#13204d" : "#fff3dc";
    g.fillRect(0, py - 2, CW, 4);
  }

  g.restore();

  // Top & bottom wooden rollers
  g.fillStyle = "rgba(6,10,30,.22)";
  g.fillRect(CX - 24 + 4, CY - 20 + 8, CW + 48, 24);
  g.fillStyle = WOOD;
  rr(g, CX - 24, CY - 22, CW + 48, 24, 12);
  g.fill();
  g.fillStyle = "rgba(255,255,255,.25)";
  rr(g, CX - 14, CY - 18, CW + 28, 5, 3);
  g.fill();

  g.fillStyle = WOOD;
  rr(g, CX - 24, bot + 4, CW + 48, 22, 11);
  g.fill();
  g.fillStyle = "rgba(255,255,255,.25)";
  rr(g, CX - 14, bot + 8, CW + 28, 4, 2);
  g.fill();

  // Singing pixel bird on the right edge if a bird stitch is playing
  if (birdSinging && !reducedMotion) {
    const py = CY + (birdSinging.minute / C.PER) * L.CELL + 2;
    const px = CX + CW - 16;
    const elapsed = nowSec - birdSinging.startSec;
    const bob = Math.sin(elapsed * 42) * 1.5;
    drawBirdSprite(g, elapsed % 0.28 < 0.16 ? "sing" : "sit", px, py + bob, 5, true);
    for (let i = 0; i < 4; i++) {
      const u = (elapsed - i * 0.35) / 1.2;
      if (u < 0 || u > 1) continue;
      const nx = px - 54 - u * 55 - i * 10;
      const ny = py - 45 - u * 110 + Math.sin(u * 7 + i) * 8;
      g.globalAlpha = C.cl(3 * (1 - u)) * C.cl(u * 8);
      g.fillStyle = ["#c92c12", "#13204d", "#ff5f3f"][i % 3];
      g.beginPath();
      g.ellipse(nx, ny, 7, 5, -0.35, 0, TAU);
      g.fill();
      g.fillRect(nx + 5, ny - 24, 3, 24);
      g.fillRect(nx + 5, ny - 24, 10, 4);
      g.globalAlpha = 1;
    }
  }

  return fell;
}

/* Soft shuttle cadence for the live page: glides across every ~4 seconds, gently. */
const SHUTTLE_CYCLE = 4.2;
const SHUTTLE_GLIDE = 1.4;

function drawStage(g, L, opts, fell, C) {
  const { isToday, displayMinute, up, down, nowSec, reducedMotion } = opts;
  const CW = C.COLS * L.CELL;
  const CX = L.CX, CY = L.CY;
  const bot = CY + C.ROWS * L.CELL;
  const y = isToday ? fell + 2 : bot + 28;
  const [r0, r1] = L.ropes;
  const [px, pw] = L.plank;

  // Ropes suspending the scaffold platform
  g.strokeStyle = ROPE;
  g.lineWidth = 5;
  for (const rx of [r0, r1]) {
    g.beginPath();
    g.moveTo(rx, CY - 34);
    g.lineTo(rx, y);
    g.stroke();
  }

  // The wooden shuttle (only moving softly on today's live cloth when motion is allowed)
  const k = nowSec / SHUTTLE_CYCLE;
  const n = Math.floor(k);
  const phase = (k - n) * SHUTTLE_CYCLE;
  const moving = isToday && !reducedMotion;
  const u = moving ? ease(phase / SHUTTLE_GLIDE) : 0;
  const dir = n % 2 ? 1 : -1;
  const sx = moving
    ? (dir > 0 ? CX - 26 + (CW + 52) * u : CX + CW + 26 - (CW + 52) * u)
    : CX + CW - 66;
  const wf = C.sky(displayMinute, up, down);

  if (isToday) {
    if (moving && phase < SHUTTLE_GLIDE) {
      g.strokeStyle = C.shade(wf, C.lum(wf) < 0.3 ? 1.9 : 0.8);
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(dir > 0 ? CX : CX + CW, y - 9);
      g.lineTo(sx, y - 9);
      g.stroke();
    }
    g.save();
    g.translate(sx, y - 10);
    g.fillStyle = "rgba(6,10,30,.28)";
    g.beginPath();
    g.ellipse(3, 7, 46, 11, 0, 0, TAU);
    g.fill();
    g.fillStyle = "#e6a868";
    g.beginPath();
    g.moveTo(-50, 0);
    g.quadraticCurveTo(0, -23, 50, 0);
    g.quadraticCurveTo(0, 19, -50, 0);
    g.fill();
    g.fillStyle = WOOD2;
    rr(g, -22, -6, 44, 11, 5);
    g.fill();
    g.fillStyle = C.lum(wf) < 0.3 ? "#8fa4ff" : wf;
    rr(g, -18, -4, 36, 7, 3);
    g.fill();
    g.restore();
  }

  // Wooden plank and rope brackets
  g.fillStyle = "rgba(6,10,30,.25)";
  g.fillRect(px, y + 22, pw, 8);
  g.fillStyle = WOOD2;
  g.fillRect(px, y + 6, pw, 18);
  g.fillStyle = WOOD;
  g.fillRect(px, y, pw, 16);
  g.fillStyle = "rgba(255,255,255,.22)";
  g.fillRect(px, y, pw, 4);

  g.fillStyle = ROPE;
  g.fillRect(r0 - 8, y - 8, 16, 38);
  g.fillRect(r1 - 8, y - 8, 16, 38);

  // The two whole Nouns weavers
  const weavers = getWeavers(L.PIX);
  const size = 32 * L.PIX;
  const hop = (i) => {
    if (!moving) return 0;
    const isSender = (dir > 0 ? 0 : 1) === i;
    const isCatcher = !isSender;
    if (isSender && phase < 0.42) {
      const q = phase / 0.42;
      return 12 * 4 * q * (1 - q);
    }
    if (isCatcher && phase >= SHUTTLE_GLIDE && phase < SHUTTLE_GLIDE + 0.42) {
      const q = (phase - SHUTTLE_GLIDE) / 0.42;
      return 10 * 4 * q * (1 - q);
    }
    return 0;
  };

  g.imageSmoothingEnabled = false;
  L.weavers.forEach((wx, i) => {
    if (!weavers[i]) return;
    const h = hop(i);
    g.fillStyle = "rgba(6,10,30,.22)";
    g.beginPath();
    g.ellipse(wx + size / 2, y + 2, size * 0.36 - h * 0.35, 7, 0, 0, TAU);
    g.fill();
    g.drawImage(weavers[i], wx, Math.round(y - size + 1 - h));
  });
  g.imageSmoothingEnabled = true;
}

/** Draw the full interactive loom scene onto canvas ctx g at layout L. */
export function drawScene(g, L, opts) {
  const C = window.Cloth;
  g.save();
  drawBuilding(g, L, opts.displayMinute, opts.up, opts.down, C);
  const fell = drawClothAndStitches(g, L, opts, C);
  drawStage(g, L, opts, fell, C);

  // Subtle day & clock caption in the sky strip above the roofline
  const sk = C.sky(opts.displayMinute, opts.up, opts.down);
  const darkInk = C.lum(sk) > 0.5;
  const label = opts.isToday
    ? `${dayLabel(opts.dayKey, true)} · ${formatClock(opts.displayMinute)} pacific`
    : `${dayLabel(opts.dayKey, true)} · folded cloth`;
  g.fillStyle = darkInk ? "#13204d" : "#fff3dc";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `700 ${L === NARROW ? 34 : 38}px Jost, Futura, sans-serif`;
  g.fillText(label, L.W / 2, (L.CY - 48) / 2);
  g.restore();
}

/** Find which stitch (if any) was tapped at canvas CSS coordinates (clientX, clientY). */
export function hitStitch(canvas, L, stitches, clientX, clientY, displayMinute) {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const sx = ((clientX - rect.left) / rect.width) * L.W;
  const sy = ((clientY - rect.top) / rect.height) * L.H;
  const scale = rect.width / L.W;
  const minHitScene = Math.max(46, 26 / Math.max(0.2, scale));

  let best = null;
  let bestDist = Infinity;
  for (const s of stitches || []) {
    if (s.minute > displayMinute + 15) continue;
    const cx = L.CX + (s.col + 6.5) * L.CELL;
    const cy = L.CY + (s.row + 5) * L.CELL;
    const dx = sx - cx;
    const dy = sy - cy;
    const dist = Math.hypot(dx, dy);
    if (dist <= minHitScene && dist < bestDist) {
      bestDist = dist;
      best = s;
    }
  }
  return best;
}

function wrapLines(g, text, maxW, maxLines = 2) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (g.measureText(next).width <= maxW || !cur) {
      cur = next;
    } else {
      lines.push(cur);
      cur = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (cur) lines.push(cur);
  // If we cut early, append remaining words into the last line
  const used = lines.join(" ").split(/\s+/).length;
  if (used < words.length && lines.length) {
    lines[lines.length - 1] += " " + words.slice(used).join(" ");
  }
  return lines;
}

/** Generate a 1080 x 1350 PNG canvas of the day's cloth with one stitch and its words. */
export function sharePicture({ dayKey, isToday, displayMinute, up, down, stitches, stitch }) {
  const C = window.Cloth;
  const W = 1080, H = 1350;
  const L = { ...WIDE, W, H, CY: 204 };
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d");

  drawBuilding(g, L, displayMinute, up, down, C);
  const fell = drawClothAndStitches(g, L, {
    dayKey,
    displayMinute,
    up,
    down,
    stitches,
    selectedId: stitch?.id || null,
    hoverId: null,
    sewing: null,
    nowSec: 0,
    reducedMotion: true,
    playMinute: null,
    birdSinging: null
  }, C);
  drawStage(g, L, {
    isToday,
    displayMinute,
    up,
    down,
    nowSec: 0,
    reducedMotion: true
  }, fell, C);

  // Header text in the sky strip above the roofline
  const sk = C.sky(displayMinute, up, down);
  const darkInk = C.lum(sk) > 0.5;
  g.fillStyle = darkInk ? "#13204d" : "#fff3dc";
  g.textAlign = "center";
  g.textBaseline = "alphabetic";

  if (stitch) {
    const who = stitch.name ? ` · ${stitch.name}` : "";
    const meta = `${dayLabel(dayKey, true)} · ${formatClock(stitch.minute)}${who}`;
    g.font = "700 28px Jost, Futura, sans-serif";
    g.globalAlpha = 0.85;
    g.fillText(meta, W / 2, 46);
    g.globalAlpha = 1;

    let size = 54;
    g.font = `700 ${size}px Jost, Futura, sans-serif`;
    let lines = wrapLines(g, stitch.words, 980, 2);
    if (lines.some((l) => g.measureText(l).width > 980)) {
      size = 42;
      g.font = `700 ${size}px Jost, Futura, sans-serif`;
      lines = wrapLines(g, stitch.words, 980, 2);
    }
    const y0 = lines.length > 1 ? 98 : 118;
    lines.forEach((l, i) => g.fillText(l, W / 2, y0 + i * size * 1.08));
  } else {
    g.font = "700 58px Jost, Futura, sans-serif";
    g.fillText(`${dayLabel(dayKey, true)}, so far.`, W / 2, 114);
  }

  // Bottom chips matching the film and public/fire/share.js
  const chip = (text, cx, align) => {
    g.font = "700 34px Jost, Futura, sans-serif";
    const tw = g.measureText(text).width;
    const left = align === "left" ? cx : cx - tw;
    g.fillStyle = "#13204d";
    rr(g, left - 20, H - 78, tw + 40, 56, 28);
    g.fill();
    g.fillStyle = "#fff3dc";
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.fillText(text, left, H - 49);
  };
  chip("@officenoun", 48, "left");
  chip("officenoun.xyz/just-now", W - 48, "right");

  return cv;
}

/** Draw a small folded cloth swatch for the 7-day shelf. */
export function drawFoldedSwatch(cv, { up, down, stitches, active }) {
  const C = window.Cloth;
  const w = cv.width, h = cv.height;
  const g = cv.getContext("2d");
  g.clearRect(0, 0, w, h);

  // Folded stack silhouette: three neat horizontal folds
  const bands = 16;
  const bh = h / bands;
  for (let i = 0; i < bands; i++) {
    const m = ((i + 0.5) / bands) * 1440;
    const base = C.sky(m, up, down);
    g.fillStyle = base;
    g.fillRect(0, Math.floor(i * bh), w, Math.ceil(bh) + 1);
    // Subtle twill weave stripe
    g.fillStyle = C.shade(base, 0.88);
    for (let x = (i % 2) * 4; x < w; x += 8) {
      g.fillRect(x, Math.floor(i * bh), 4, Math.ceil(bh * 0.5));
    }
  }

  // Tiny stitch flecks for each stitch on that day
  for (const s of stitches || []) {
    const sx = Math.round(((s.col || 40) / C.COLS) * (w - 8)) + 4;
    const sy = Math.round(((s.minute || 0) / 1440) * (h - 6)) + 3;
    g.fillStyle = s.color || "#ffb81f";
    g.fillRect(sx - 2, sy - 2, 5, 5);
  }

  // Folded crease lines (when sitting folded on the shelf)
  if (!active) {
    g.fillStyle = "rgba(255,243,220,.28)";
    g.fillRect(0, 0, w, 3);
    g.fillStyle = "rgba(6,10,30,.28)";
    g.fillRect(0, Math.floor(h * 0.5), w, 2);
    g.fillRect(0, h - 3, w, 3);
  }
}
