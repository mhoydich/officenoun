/**
 * Flat midcentury textile & wooden loom Canvas 2D renderer for THE CLOTH.
 * Powers both the interactive live loom and the 1800x1350 ?still=1 gallery poster.
 */

import {
  formatHourMark,
  formatPacificDayLabel,
  formatPacificTime,
  pacificHour,
} from "./cloth-core.js";

export const STILL_WIDTH = 1800;
export const STILL_HEIGHT = 1350;

const PALETTE = {
  bgTop: "#0e152e",
  bgBot: "#141f44",
  bed: "#0b1126",
  woodDark: "#533015",
  woodMid: "#865228",
  woodFace: "#a46a38",
  woodHi: "#be834d",
  woodGrain: "#6b3e1b",
  beechMid: "#b57f49",
  beechHi: "#cf9961",
  beechDark: "#7a4e24",
  brass: "#d8ac54",
  brassDark: "#987129",
  warpA: "#e8dcbe",
  warpB: "#d6c6a2",
  cream: "#f5e8cc",
  creamMuted: "rgba(245, 232, 204, 0.66)",
  creamFaint: "rgba(245, 232, 204, 0.36)",
  creamRule: "rgba(245, 232, 204, 0.16)",
  highlight: "#fff3d6",
};

/** Deterministic pseudo-random float in [0, 1). */
function seededUnit(seed, n) {
  let x = (seed ^ Math.imul(n + 1, 374761393)) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0;
  x = (x ^ (x >>> 16)) >>> 0;
  return x / 4294967296;
}

const colorShiftCache = new Map();
/** Shift a #rrggbb hex color slightly lighter or darker for natural skein dye-lot variation. */
function shiftHex(hex, delta) {
  const step = Math.round(delta * 255);
  const key = `${hex}:${step}`;
  const cached = colorShiftCache.get(key);
  if (cached) return cached;
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + step));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + step));
  const b = Math.max(0, Math.min(255, (n & 255) + step));
  const out = `rgb(${r},${g},${b})`;
  if (colorShiftCache.size < 1200) colorShiftCache.set(key, out);
  return out;
}

let grainCanvas = null;
function getGrainPattern(ctx) {
  if (typeof document === "undefined") return null;
  if (!grainCanvas) {
    grainCanvas = document.createElement("canvas");
    grainCanvas.width = 96;
    grainCanvas.height = 96;
    const gctx = grainCanvas.getContext("2d");
    if (gctx) {
      for (let y = 0; y < 96; y += 2) {
        for (let x = 0; x < 96; x += 2) {
          const u = seededUnit(9137, y * 97 + x);
          if (u > 0.72) {
            gctx.fillStyle = "rgba(245, 232, 204, 0.028)";
            gctx.fillRect(x, y, 2, 1);
          } else if (u < 0.22) {
            gctx.fillStyle = "rgba(4, 7, 18, 0.045)";
            gctx.fillRect(x, y, 1, 2);
          }
        }
      }
    }
  }
  return ctx.createPattern(grainCanvas, "repeat");
}

function fillRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
  ctx.fill();
}

/** Draw a flat midcentury wooden beam (top warp beam or bottom cloth beam). */
function drawWoodenBeam(ctx, x, y, w, h, opts = {}) {
  const capW = Math.max(10, Math.round(h * 0.55));
  const innerX = x + capW;
  const innerW = w - capW * 2;

  // Main wooden shaft — flat layered tones, no glossy 3D cylinder highlights.
  ctx.fillStyle = PALETTE.woodMid;
  fillRoundedRect(ctx, innerX, y, innerW, h, 3);

  ctx.fillStyle = PALETTE.woodFace;
  ctx.fillRect(innerX, y + 2, innerW, Math.max(3, Math.round(h * 0.3)));

  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(innerX, y + h - Math.max(4, Math.round(h * 0.26)), innerW, Math.max(4, Math.round(h * 0.26)));

  // Subtle horizontal wood grain hairlines.
  ctx.fillStyle = PALETTE.woodGrain;
  ctx.globalAlpha = 0.45;
  for (let i = 0; i < 3; i += 1) {
    const gy = y + Math.round(h * (0.36 + i * 0.19));
    const gx = innerX + Math.round(seededUnit(401 + i, opts.seed || 1) * innerW * 0.22);
    const gw = Math.round(innerW * (0.58 + seededUnit(709 + i, opts.seed || 1) * 0.26));
    ctx.fillRect(gx, gy, Math.min(gw, innerW - (gx - innerX)), 1.2);
  }
  ctx.globalAlpha = 1;

  // Turned end finials.
  for (const side of [-1, 1]) {
    const fx = side === -1 ? x : x + w - capW;
    ctx.fillStyle = PALETTE.woodDark;
    fillRoundedRect(ctx, fx, y - 3, capW, h + 6, 4);
    ctx.fillStyle = PALETTE.woodFace;
    fillRoundedRect(ctx, fx + 2, y - 1, capW - 4, Math.round((h + 2) * 0.42), 2);
    // Brass end pin.
    ctx.fillStyle = PALETTE.brass;
    const pinW = Math.max(3, Math.round(capW * 0.28));
    const pinX = side === -1 ? fx + 2 : fx + capW - pinW - 2;
    ctx.fillRect(pinX, y + Math.round(h * 0.32), pinW, Math.round(h * 0.36));
  }
}

/** Draw the left and right vertical wooden loom stiles with brass mortise pins. */
function drawFrameStiles(ctx, leftX, rightX, topY, botY, stileW) {
  for (const x of [leftX, rightX]) {
    ctx.fillStyle = PALETTE.woodMid;
    ctx.fillRect(x, topY, stileW, botY - topY);
    ctx.fillStyle = PALETTE.woodFace;
    ctx.fillRect(x + 2, topY, Math.max(2, Math.round(stileW * 0.3)), botY - topY);
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(x + stileW - Math.max(2, Math.round(stileW * 0.24)), topY, Math.max(2, Math.round(stileW * 0.24)), botY - topY);

    // Brass mortise bolts near top and bottom joints.
    const r = Math.max(2.5, stileW * 0.22);
    for (const py of [topY + 18, botY - 18]) {
      ctx.fillStyle = PALETTE.brass;
      ctx.beginPath();
      ctx.arc(x + stileW * 0.5, py, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.woodDark;
      ctx.beginPath();
      ctx.arc(x + stileW * 0.5, py, r * 0.36, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Draw the vertical unbleached linen warp threads spanning from warp beam to cloth beam. */
function drawWarpSheet(ctx, clothLeft, clothRight, topY, botY, warpCount, alphaScale = 1) {
  const pitch = (clothRight - clothLeft) / Math.max(1, warpCount - 1);
  for (let w = 0; w < warpCount; w += 1) {
    const x = clothLeft + w * pitch;
    const tone = seededUnit(1337, w);
    ctx.strokeStyle = w % 2 === 0 ? PALETTE.warpA : PALETTE.warpB;
    ctx.globalAlpha = (0.26 + tone * 0.16) * alphaScale;
    ctx.lineWidth = w === 0 || w === warpCount - 1 ? 1.5 : 1.05;
    ctx.beginPath();
    ctx.moveTo(x, topY);
    ctx.lineTo(x, botY);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Draw the heddle / beater bar (reed) with wooden battens and brass reed dents. */
function drawBeaterReed(ctx, frameLeft, frameRight, clothLeft, clothRight, y, h, warpCount) {
  const battenH = Math.max(5, Math.round(h * 0.28));
  const dentTop = y + battenH;
  const dentBot = y + h - battenH;
  const pitch = (clothRight - clothLeft) / Math.max(1, warpCount - 1);

  // Subtle shadow directly underneath the beater on the open warp.
  ctx.fillStyle = "rgba(5, 9, 22, 0.45)";
  ctx.fillRect(clothLeft - 6, y + h, clothRight - clothLeft + 12, 5);

  // Brass reed dents aligned between warp ends.
  ctx.strokeStyle = PALETTE.brass;
  ctx.globalAlpha = 0.58;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let w = 0; w < warpCount; w += 1) {
    const x = clothLeft + w * pitch;
    ctx.moveTo(x, dentTop);
    ctx.lineTo(x, dentBot);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Top and bottom beechwood battens.
  for (const by of [y, y + h - battenH]) {
    ctx.fillStyle = PALETTE.beechMid;
    fillRoundedRect(ctx, frameLeft - 4, by, frameRight - frameLeft + 8, battenH, 2);
    ctx.fillStyle = PALETTE.beechHi;
    ctx.fillRect(frameLeft - 2, by + 1, frameRight - frameLeft + 4, Math.max(1.5, battenH * 0.34));
    ctx.fillStyle = PALETTE.beechDark;
    ctx.fillRect(frameLeft - 2, by + battenH - 1.5, frameRight - frameLeft + 4, 1.5);
  }
}

/** Draw a flat midcentury wooden boat shuttle holding a colored thread quill. */
function drawShuttle(ctx, cx, cy, length, height, threadColor) {
  const halfL = length * 0.5;
  const halfH = height * 0.5;

  ctx.save();
  ctx.translate(cx, cy);

  // Drop shadow on the warp (flat offset, no blur).
  ctx.fillStyle = "rgba(5, 8, 20, 0.42)";
  ctx.beginPath();
  ctx.moveTo(-halfL, 3);
  ctx.quadraticCurveTo(0, -halfH + 1, halfL, 3);
  ctx.quadraticCurveTo(0, halfH + 5, -halfL, 3);
  ctx.closePath();
  ctx.fill();

  // Boat hull.
  ctx.fillStyle = PALETTE.beechMid;
  ctx.beginPath();
  ctx.moveTo(-halfL, 0);
  ctx.quadraticCurveTo(0, -halfH - 2, halfL, 0);
  ctx.quadraticCurveTo(0, halfH + 2, -halfL, 0);
  ctx.closePath();
  ctx.fill();

  // Upper highlight ridge.
  ctx.strokeStyle = PALETTE.beechHi;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-halfL * 0.72, -1);
  ctx.quadraticCurveTo(0, -halfH + 1, halfL * 0.72, -1);
  ctx.stroke();

  // Carved inner recess.
  const recL = halfL * 0.54;
  const recH = halfH * 0.48;
  ctx.fillStyle = "#3a210f";
  fillRoundedRect(ctx, -recL, -recH, recL * 2, recH * 2, recH);

  // Brass spindle wire.
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-recL + 2, 0);
  ctx.lineTo(recL - 2, 0);
  ctx.stroke();

  // Wound thread bobbin inside shuttle.
  const bobL = recL * 0.78;
  const bobH = recH * 0.76;
  ctx.fillStyle = threadColor.base;
  fillRoundedRect(ctx, -bobL, -bobH, bobL * 2, bobH * 2, bobH);
  ctx.strokeStyle = threadColor.hi;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 1;
  for (let sx = -bobL + 4; sx < bobL - 3; sx += 4) {
    ctx.beginPath();
    ctx.moveTo(sx, -bobH + 1);
    ctx.lineTo(sx + 2, bobH - 1);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Brass end tips.
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(-halfL + 3, 0, 1.8, 0, Math.PI * 2);
  ctx.arc(halfL - 3, 0, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draw a single woven weft pick with over/under plain-weave interlacement,
 * handspun slub, dye-lot variation, and selvedge turn loops.
 */
function drawWeftRow(ctx, row, chronIndex, yCenter, rowH, clothLeft, clothRight, warpCount, opts = {}) {
  const progress = opts.progress ?? 1;
  const dimmed = Boolean(opts.dimmed);
  const selected = Boolean(opts.selected);
  const isCollator = row.role === "collator";
  const pitch = (clothRight - clothLeft) / Math.max(1, warpCount - 1);

  const dir = chronIndex % 2 === 0 ? 1 : -1;
  const spanWarps = Math.max(4, Math.round((warpCount - 1) * row.reach));
  const fullStart = dir === 1 ? 0 : Math.max(0, warpCount - 1 - spanWarps);
  const fullEnd = dir === 1 ? Math.min(warpCount - 1, spanWarps) : warpCount - 1;

  // Clip active warps during shuttle flight.
  const activeSpan = Math.max(1, Math.round((fullEnd - fullStart) * Math.max(0.02, Math.min(1, progress))));
  const wStart = dir === 1 ? fullStart : Math.max(fullStart, fullEnd - activeSpan);
  const wEnd = dir === 1 ? Math.min(fullEnd, fullStart + activeSpan) : fullEnd;

  const weightJitter = 0.92 + seededUnit(row.seed, 1) * 0.16;
  const dyeShift = (seededUnit(row.seed, 2) - 0.5) * (isCollator ? 0.05 : 0.1);
  const baseFill = shiftHex(row.color.base, dyeShift);
  const hiFill = shiftHex(row.color.hi, dyeShift * 0.6);
  const shFill = shiftHex(row.color.sh, dyeShift * 0.65);

  // Regular wool/linen picks pack densely against neighbors; Collator stays visibly thin grey thread.
  const denseMode = rowH < 3.8;
  const rawThreadH = rowH * (isCollator ? 0.44 : denseMode ? 0.94 : 0.92) * row.color.weight * weightJitter;
  const threadH = Math.max(isCollator ? 1.15 : 1.75, Math.min(rowH * 0.98, rawThreadH));
  const waveAmp = isCollator ? 0.14 : Math.min(0.48, rowH * 0.052);
  const phase = (row.seed % 997) * 0.13;

  const xAt = (w) => clothLeft + w * pitch;
  const yAt = (w) => yCenter + Math.sin(w * 0.36 + phase) * waveAmp;
  const alphaBase = dimmed ? 0.22 : 1;

  ctx.save();
  ctx.globalAlpha = alphaBase;

  // Selected row subtle glow band.
  if (selected) {
    ctx.fillStyle = "rgba(255, 243, 214, 0.16)";
    ctx.fillRect(clothLeft - 6, yCenter - rowH * 0.54, clothRight - clothLeft + 12, rowH * 1.08);
  }

  // Selvedge turn loops at outer edges.
  const loopR = Math.max(1.3, Math.min(3.2, threadH * 0.44));
  ctx.strokeStyle = baseFill;
  ctx.lineWidth = Math.max(1.1, threadH * 0.46);
  ctx.beginPath();
  if (wStart === 0) {
    ctx.arc(xAt(0) - 0.5, yAt(0), loopR, Math.PI * 0.5, Math.PI * 1.5);
  }
  if (wEnd === warpCount - 1) {
    ctx.arc(xAt(warpCount - 1) + 0.5, yAt(warpCount - 1), loopR, -Math.PI * 0.5, Math.PI * 0.5);
  }
  ctx.stroke();

  // Continuous horizontal weft strand so rows feel like unbroken beaten yarn rather than separate beads.
  ctx.strokeStyle = baseFill;
  ctx.lineWidth = Math.max(1.0, threadH * (isCollator ? 0.78 : 0.8));
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(xAt(wStart), yAt(wStart));
  for (let w = wStart + 1; w <= wEnd; w += 1) {
    ctx.lineTo(xAt(w), yAt(w));
  }
  ctx.stroke();

  // Bottom woven valley shadow along the continuous strand for fabric weight and row separation.
  if (threadH >= 2.1) {
    ctx.strokeStyle = shFill;
    ctx.globalAlpha = alphaBase * (isCollator ? 0.45 : 0.52);
    ctx.lineWidth = Math.max(0.8, threadH * 0.2);
    ctx.beginPath();
    ctx.moveTo(xAt(wStart), yAt(wStart) + threadH * 0.36);
    for (let w = wStart + 1; w <= wEnd; w += 1) {
      ctx.lineTo(xAt(w), yAt(w) + threadH * 0.36);
    }
    ctx.stroke();
    ctx.globalAlpha = alphaBase;
  }

  // Over/under tabby interlacement across every warp end in span.
  const finePly = rowH >= 6.5 && pitch >= 5.5 && !isCollator;

  for (let w = wStart; w <= wEnd; w += 1) {
    const x = xAt(w);
    const y = yAt(w);
    const overWarp = ((chronIndex + w) & 1) === 0;

    if (overWarp) {
      // Plump flat woven float bridging across the warp end (soft rectangular crown, never round beads).
      const slub = 0.92 + seededUnit(row.seed, 31 + w) * 0.16;
      const sh = threadH * slub;
      const sw = pitch * (denseMode ? 1.32 : 1.38);
      const sx = x - sw * 0.5;
      const sy = y - sh * 0.5;

      ctx.fillStyle = baseFill;
      if (denseMode) {
        ctx.fillRect(sx, sy, sw, sh);
      } else {
        fillRoundedRect(ctx, sx, sy, sw, sh, Math.min(2.2, sh * 0.28));
      }

      // Subtle flat top fiber catch-light & underside woven tuck shadow.
      if (sh >= 2.2) {
        ctx.fillStyle = hiFill;
        ctx.globalAlpha = alphaBase * (isCollator ? 0.24 : 0.28);
        ctx.fillRect(sx + 0.8, sy + 0.4, Math.max(1, sw - 1.6), Math.max(0.7, sh * 0.2));

        ctx.fillStyle = shFill;
        ctx.globalAlpha = alphaBase * 0.42;
        ctx.fillRect(sx + 0.8, sy + sh - Math.max(0.8, sh * 0.2), Math.max(1, sw - 1.6), Math.max(0.8, sh * 0.2));
        ctx.globalAlpha = alphaBase;
      }

      // Subtle 2-ply diagonal spun-yarn twist fleck on larger pitches.
      if (finePly && sw >= 7) {
        ctx.strokeStyle = hiFill;
        ctx.globalAlpha = alphaBase * 0.2;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(x - sw * 0.14, sy + sh * 0.18);
        ctx.lineTo(x + sw * 0.14, sy + sh * 0.82);
        ctx.stroke();
        ctx.globalAlpha = alphaBase;
      }
    } else {
      // Under-warp tuck: narrow shaded dimple + vertical linen warp thread crossing OVER the weft!
      if (!denseMode) {
        ctx.fillStyle = shFill;
        ctx.globalAlpha = alphaBase * 0.46;
        ctx.fillRect(x - pitch * 0.22, y - threadH * 0.36, pitch * 0.44, threadH * 0.72);
      }
      ctx.fillStyle = (w & 1) === 0 ? PALETTE.warpA : PALETTE.warpB;
      ctx.globalAlpha = alphaBase * (denseMode ? 0.22 : 0.48);
      const ww = denseMode ? 0.95 : 1.3;
      ctx.fillRect(x - ww * 0.5, y - rowH * 0.46, ww, rowH * 0.92);
      ctx.globalAlpha = alphaBase;
    }
  }

  // Interior turnaround dovetail wrap when a shorter post stops before the far selvedge.
  if (progress >= 0.99 && ((dir === 1 && wEnd < warpCount - 1) || (dir === -1 && wStart > 0))) {
    const turnW = dir === 1 ? wEnd : wStart;
    const tx = xAt(turnW) + (dir === 1 ? pitch * 0.18 : -pitch * 0.18);
    ctx.fillStyle = baseFill;
    ctx.beginPath();
    ctx.arc(tx, yAt(turnW), Math.max(1.1, threadH * 0.34), 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp focus / selection pointers outside the selvedges.
  if (selected) {
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.highlight;
    const tri = Math.max(4, Math.min(6, rowH * 0.55));
    // Left pointer
    ctx.beginPath();
    ctx.moveTo(clothLeft - 4, yCenter);
    ctx.lineTo(clothLeft - 4 - tri, yCenter - tri * 0.72);
    ctx.lineTo(clothLeft - 4 - tri, yCenter + tri * 0.72);
    ctx.closePath();
    ctx.fill();
    // Right pointer
    ctx.beginPath();
    ctx.moveTo(clothRight + 4, yCenter);
    ctx.lineTo(clothRight + 4 + tri, yCenter - tri * 0.72);
    ctx.lineTo(clothRight + 4 + tri, yCenter + tri * 0.72);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();

  return {
    dir,
    tipX: dir === 1 ? xAt(wEnd) : xAt(wStart),
    tipY: yAt(dir === 1 ? wEnd : wStart),
  };
}

/** Draw the woven ecru bottom hem and tied warp fringe at midnight (the start of today's cloth). */
function drawMidnightFringe(ctx, clothLeft, clothRight, hemY, warpCount, fringeLen = 22) {
  const pitch = (clothRight - clothLeft) / Math.max(1, warpCount - 1);

  // Hemstitch cord.
  ctx.fillStyle = PALETTE.warpA;
  ctx.globalAlpha = 0.78;
  ctx.fillRect(clothLeft - 2, hemY, clothRight - clothLeft + 4, 2.2);
  ctx.fillStyle = PALETTE.woodDark;
  ctx.globalAlpha = 0.45;
  ctx.fillRect(clothLeft - 2, hemY + 2.2, clothRight - clothLeft + 4, 1);

  // Knotted fringe groups (pairs of warp ends).
  ctx.globalAlpha = 0.72;
  ctx.strokeStyle = PALETTE.warpA;
  ctx.lineWidth = 1.3;
  for (let w = 0; w < warpCount; w += 2) {
    const x1 = clothLeft + w * pitch;
    const x2 = clothLeft + Math.min(warpCount - 1, w + 1) * pitch;
    const xm = (x1 + x2) * 0.5;
    const len = fringeLen * (0.86 + seededUnit(808, w) * 0.28);

    // Knot bead
    ctx.fillStyle = PALETTE.warpB;
    ctx.beginPath();
    ctx.arc(xm, hemY + 4, 1.6, 0, Math.PI * 2);
    ctx.fill();

    // Two hanging tassel strands
    ctx.beginPath();
    ctx.moveTo(xm - 0.8, hemY + 5);
    ctx.lineTo(x1, hemY + 5 + len);
    ctx.moveTo(xm + 0.8, hemY + 5);
    ctx.lineTo(x2, hemY + 5 + len * 0.94);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Draw rolled cloth bands wrapped around the bottom cloth beam when older rows sit rolled below. */
function drawRolledClothOnBeam(ctx, clothLeft, clothRight, beamY, beamH, sampleRows) {
  if (!sampleRows.length) return;
  const pad = 4;
  const rollX = clothLeft - 3;
  const rollW = clothRight - clothLeft + 6;
  const rollY = beamY + 2;
  const rollH = beamH - 4;
  const bands = Math.min(6, sampleRows.length);
  const bandH = rollH / bands;

  ctx.save();
  ctx.beginPath();
  ctx.rect(rollX, rollY, rollW, rollH);
  ctx.clip();

  for (let i = 0; i < bands; i += 1) {
    const r = sampleRows[i];
    ctx.fillStyle = i < bands - 1 ? r.color.base : r.color.sh;
    ctx.globalAlpha = 0.88 - i * 0.08;
    ctx.fillRect(rollX, rollY + i * bandH, rollW, bandH + 0.6);
  }
  // Soft shading to show wrap around the roller without 3D gloss.
  ctx.fillStyle = "rgba(7, 11, 24, 0.34)";
  ctx.fillRect(rollX, rollY + rollH * 0.65, rollW, rollH * 0.35);
  ctx.fillStyle = "rgba(245, 232, 204, 0.12)";
  ctx.fillRect(rollX, rollY, rollW, Math.max(2, rollH * 0.16));
  ctx.restore();
}

/**
 * Draw a flat midcentury wooden spool wound with thread proportional to `fullness` (0..1).
 * Works at both mini icon sizes (interactive rack) and poster sizes (?still=1).
 */
export function drawWoodenSpool(ctx, x, y, w, h, color, fullness, isCollator = false) {
  const flangeW = Math.max(4, Math.round(w * 0.14));
  const coreX = x + flangeW;
  const coreW = w - flangeW * 2;
  const coreH = Math.max(3, Math.round(h * 0.24));
  const coreY = y + (h - coreH) * 0.5;

  // Bare wooden core visible when spool is sparse.
  ctx.fillStyle = PALETTE.beechDark;
  ctx.fillRect(coreX, coreY, coreW, coreH);
  ctx.fillStyle = PALETTE.beechMid;
  ctx.fillRect(coreX, coreY + 0.8, coreW, Math.max(1.2, coreH * 0.45));

  // Wound thread cylinder scaled cleanly by fullness (plump when busy, thin wrap when sparse).
  const minH = coreH + 2;
  const maxH = h - 2;
  const windH = Math.max(minH, Math.min(maxH, minH + (maxH - minH) * Math.max(0.06, fullness)));
  const windY = y + (h - windH) * 0.5;
  const windPad = Math.max(0.5, (1 - fullness) * coreW * 0.14);

  ctx.fillStyle = color.base;
  fillRoundedRect(ctx, coreX + windPad, windY, coreW - windPad * 2, windH, 2.5);

  // Top fiber highlight & bottom shade.
  ctx.fillStyle = color.hi;
  ctx.globalAlpha = 0.36;
  ctx.fillRect(coreX + windPad + 1, windY + 1, coreW - windPad * 2 - 2, Math.max(1.2, windH * 0.22));
  ctx.fillStyle = color.sh;
  ctx.globalAlpha = 0.42;
  ctx.fillRect(
    coreX + windPad + 1,
    windY + windH - Math.max(1.4, windH * 0.22),
    coreW - windPad * 2 - 2,
    Math.max(1.4, windH * 0.22)
  );
  ctx.globalAlpha = 1;

  // Fine vertical wound thread striations (finer spacing for Collator's thin grey thread).
  const step = isCollator ? 2.4 : 3.6;
  ctx.strokeStyle = color.sh;
  ctx.globalAlpha = isCollator ? 0.42 : 0.3;
  ctx.lineWidth = isCollator ? 0.7 : 1;
  ctx.beginPath();
  for (let tx = coreX + windPad + step; tx < coreX + coreW - windPad - 1; tx += step) {
    ctx.moveTo(tx, windY + 1);
    ctx.lineTo(tx, windY + windH - 1);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Left and right wooden flanges.
  for (const fx of [x, x + w - flangeW]) {
    ctx.fillStyle = PALETTE.woodMid;
    fillRoundedRect(ctx, fx, y, flangeW, h, 2);
    ctx.fillStyle = PALETTE.woodFace;
    ctx.fillRect(fx + 1, y + 1, Math.max(1.5, flangeW * 0.45), h - 2);
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(fx + flangeW - 1.5, y + 1, 1.5, h - 2);
  }
}

/**
 * Compute layout metrics for the interactive live loom canvas so hit-testing and drawing stay 1:1.
 */
export function computeLiveLayout(width, height) {
  const compact = width < 480;
  const stileW = compact ? 12 : 18;
  const marginLeft = compact ? 36 : 52; // space for Pacific hour marks
  const marginRight = compact ? 10 : 18;
  const frameLeft = marginLeft;
  const frameRight = width - marginRight;
  const clothPad = compact ? 12 : 18;
  const clothLeft = frameLeft + stileW + clothPad;
  const clothRight = frameRight - stileW - clothPad;
  const warpCount = compact ? 38 : Math.min(68, Math.max(46, Math.floor((clothRight - clothLeft) / 9)));

  const topBeamY = 14;
  const topBeamH = compact ? 20 : 26;
  const reedY = topBeamY + topBeamH + (compact ? 26 : 34);
  const reedH = compact ? 18 : 22;
  const shedY = reedY + reedH + (compact ? 14 : 18);
  const fellY = shedY + (compact ? 12 : 16);
  const botBeamH = compact ? 22 : 28;
  const botBeamY = height - botBeamH - 14;
  const clothBottom = botBeamY - 6;
  const rowH = compact ? 9.5 : 10.5;

  return {
    compact,
    width,
    height,
    stileW,
    frameLeft,
    frameRight,
    clothLeft,
    clothRight,
    warpCount,
    topBeamY,
    topBeamH,
    reedY,
    reedH,
    shedY,
    fellY,
    clothBottom,
    botBeamY,
    botBeamH,
    rowH,
    visibleHeight: Math.max(40, clothBottom - fellY),
  };
}

/**
 * Render the interactive live loom into a sized Canvas 2D context.
 * `rows` is sorted oldest -> newest. Display puts newest at the top fell line (`displayIdx = 0`),
 * unrolling older rows downward as `scrollPx` increases.
 */
export function renderLiveLoom(ctx, layout, state) {
  const {
    width,
    height,
    stileW,
    frameLeft,
    frameRight,
    clothLeft,
    clothRight,
    warpCount,
    topBeamY,
    topBeamH,
    reedY,
    reedH,
    shedY,
    fellY,
    clothBottom,
    botBeamY,
    botBeamH,
    rowH,
  } = layout;

  const rows = state.rows || [];
  const totalRows = rows.length;
  const scrollPx = Math.max(0, state.scrollPx || 0);
  const anim = state.anim || null; // { row, chronIndex, phase: 'shuttle'|'beat', t: 0..1 }
  const filterSender = state.filterSender || null;
  const selectedId = state.selectedId || null;

  // Background.
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, PALETTE.bgTop);
  grad.addColorStop(1, PALETTE.bgBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const grain = getGrainPattern(ctx);
  if (grain) {
    ctx.fillStyle = grain;
    ctx.fillRect(0, 0, width, height);
  }

  // Deep loom interior recess between stiles.
  ctx.fillStyle = PALETTE.bed;
  ctx.fillRect(frameLeft + stileW, topBeamY + topBeamH * 0.5, frameRight - frameLeft - stileW * 2, botBeamY - topBeamY);

  // Wooden side uprights.
  drawFrameStiles(ctx, frameLeft, frameRight - stileW, topBeamY + 4, botBeamY + botBeamH - 4, stileW);

  // Taut vertical warp threads spanning the whole loom.
  drawWarpSheet(ctx, clothLeft, clothRight, topBeamY + topBeamH, botBeamY + 4, warpCount);

  // Active row beat offset & cloth advance during live animation.
  const beatOffset = anim && anim.phase === "beat" ? Math.sin(anim.t * Math.PI) * 7 : 0;
  const rollShift = anim && anim.phase === "beat" ? anim.t * rowH : 0;

  // Clip cloth area between fell line and cloth beam.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, fellY - 4, width, clothBottom - fellY + 8);
  ctx.clip();

  // Which rows are visible in [fellY .. clothBottom]?
  // Display index 0 = newest settled row (`rows[totalRows - 1]`).
  const firstVisible = Math.max(0, Math.floor((scrollPx - rowH * 2) / rowH));
  const lastVisible = Math.min(totalRows - 1, Math.ceil((scrollPx + (clothBottom - fellY) + rowH * 2) / rowH));

  // Track Pacific hour transitions for margin ticks.
  let prevLabeledHour = null;
  let lastLabelY = -999;

  for (let d = firstVisible; d <= lastVisible; d += 1) {
    const chronIndex = totalRows - 1 - d;
    const row = rows[chronIndex];
    if (!row) continue;

    const yCenter = fellY + d * rowH + rowH * 0.5 - scrollPx + rollShift;
    const dimmed = Boolean(filterSender && row.senderKey !== filterSender);
    const selected = row.id === selectedId;

    // Subtle hour seam & margin label when the Pacific hour changes.
    const hr = pacificHour(row.atMs);
    const nextOlder = chronIndex > 0 ? rows[chronIndex - 1] : null;
    const isHourStart = !nextOlder || pacificHour(nextOlder.atMs) !== hr;

    drawWeftRow(ctx, row, chronIndex, yCenter, rowH, clothLeft, clothRight, warpCount, {
      dimmed,
      selected,
    });

    if (isHourStart && yCenter >= fellY + 4 && yCenter <= clothBottom - 4) {
      if (hr !== prevLabeledHour && Math.abs(yCenter - lastLabelY) >= 18) {
        prevLabeledHour = hr;
        lastLabelY = yCenter;
        ctx.fillStyle = PALETTE.creamFaint;
        ctx.font = `500 ${layout.compact ? 10 : 11}px "IBM Plex Mono", ui-monospace, monospace`;
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText(formatHourMark(hr), frameLeft - 6, yCenter);

        ctx.strokeStyle = PALETTE.creamRule;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(frameLeft - 3, yCenter);
        ctx.lineTo(frameLeft + 3, yCenter);
        ctx.stroke();
      }
    }
  }

  // Draw the bottom midnight hem + knotted warp fringe when scrolled to the oldest row!
  if (totalRows > 0) {
    const bottomEdgeY = fellY + totalRows * rowH - scrollPx + rollShift + 2;
    if (bottomEdgeY <= clothBottom + 4) {
      drawMidnightFringe(ctx, clothLeft, clothRight, bottomEdgeY, warpCount, 20);
      ctx.fillStyle = PALETTE.creamFaint;
      ctx.font = `500 ${layout.compact ? 9 : 10}px "IBM Plex Mono", ui-monospace, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText("midnight pacific", (clothLeft + clothRight) * 0.5, bottomEdgeY + 28);
    }
  }
  ctx.restore();

  // Active incoming pick being woven right now at the fell line!
  let shuttleX;
  let shuttleColor = totalRows > 0 ? rows[totalRows - 1].color : { base: PALETTE.warpA, hi: PALETTE.cream, sh: PALETTE.warpB };
  const shuttleW = layout.compact ? 54 : 74;
  const shuttleH = layout.compact ? 14 : 18;

  if (anim && scrollPx < rowH * 2) {
    shuttleColor = anim.row.color;
    const pickY = anim.phase === "shuttle" ? shedY + 3 : shedY + 3 + (fellY + rowH * 0.5 - (shedY + 3)) * anim.t;
    const progress = anim.phase === "shuttle" ? anim.t : 1;
    const pick = drawWeftRow(ctx, anim.row, anim.chronIndex, pickY, rowH, clothLeft, clothRight, warpCount, {
      progress,
      dimmed: Boolean(filterSender && anim.row.senderKey !== filterSender),
    });

    if (anim.phase === "shuttle") {
      shuttleX = pick.tipX + (pick.dir === 1 ? shuttleW * 0.42 : -shuttleW * 0.42);
      // Taut weft thread running from the shuttle eye to the growing pick.
      ctx.strokeStyle = anim.row.color.base;
      ctx.lineWidth = Math.max(1.2, rowH * 0.16);
      ctx.beginPath();
      ctx.moveTo(pick.tipX, pick.tipY);
      ctx.lineTo(shuttleX, shedY);
      ctx.stroke();
    } else {
      // Parked neatly at the finish side while beater packs the pick.
      shuttleX = pick.dir === 1 ? clothRight - shuttleW * 0.15 : clothLeft + shuttleW * 0.15;
    }
  } else {
    // At rest: parked quietly at the side corresponding to the last woven pick.
    // In a quiet hour nothing moves!
    const lastDir = totalRows > 0 && (totalRows - 1) % 2 === 0 ? 1 : -1;
    shuttleX = lastDir === 1 ? clothRight - shuttleW * 0.36 : clothLeft + shuttleW * 0.36;
  }

  // Clamp shuttle within outer frame.
  shuttleX = Math.max(frameLeft + shuttleW * 0.45, Math.min(frameRight - shuttleW * 0.45, shuttleX));

  // Beater / reed bar (moves down slightly during beat).
  drawBeaterReed(ctx, frameLeft + stileW * 0.5, frameRight - stileW * 0.5, clothLeft, clothRight, reedY + beatOffset, reedH, warpCount);

  // Wooden shuttle sitting in the shed / shuttle rest.
  drawShuttle(ctx, shuttleX, shedY, shuttleW, shuttleH, shuttleColor);

  // Top warp beam & bottom cloth beam.
  drawWoodenBeam(ctx, frameLeft - 8, topBeamY, frameRight - frameLeft + 16, topBeamH, { seed: 11 });
  drawWoodenBeam(ctx, frameLeft - 8, botBeamY, frameRight - frameLeft + 16, botBeamH, { seed: 29 });

  // If older rows remain rolled beneath the bottom edge, draw rolled cloth wrapped on the cloth beam.
  const rowsBelow = Math.max(0, totalRows - 1 - lastVisible);
  if (rowsBelow > 0) {
    const rolledSamples = [];
    for (let k = 0; k < 6 && lastVisible + k < totalRows; k += 1) {
      const ci = totalRows - 1 - (lastVisible + k);
      if (rows[ci]) rolledSamples.push(rows[ci]);
    }
    drawRolledClothOnBeam(ctx, clothLeft, clothRight, botBeamY, botBeamH, rolledSamples);
  }

  // Subtle quiet-state hint on empty warp when 0 rows exist today.
  if (totalRows === 0) {
    ctx.fillStyle = PALETTE.creamMuted;
    ctx.font = `500 ${layout.compact ? 14 : 15}px "Jost", Futura, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const msg = state.feedError
      ? "feed unreachable · holding the warp steady"
      : state.loaded
        ? "quiet since midnight · waiting for the first thread"
        : "stringing the warp…";
    ctx.fillText(msg, (clothLeft + clothRight) * 0.5, (fellY + clothBottom) * 0.48);
  }
}

/**
 * Hit-test a canvas-local (x, y) point against the woven rows in live view.
 * Returns the tapped row object or null.
 */
export function hitTestLiveRow(layout, rows, scrollPx, x, y) {
  if (!Array.isArray(rows) || rows.length === 0) return null;
  if (x < layout.clothLeft - 14 || x > layout.clothRight + 14) return null;
  if (y < layout.fellY || y > layout.clothBottom) return null;
  const displayIdx = Math.floor((y - layout.fellY + scrollPx) / layout.rowH);
  if (displayIdx < 0 || displayIdx >= rows.length) return null;
  return rows[rows.length - 1 - displayIdx] || null;
}

/** Fit text with an ellipsis to a maximum pixel width in Canvas 2D. */
function fitCanvasText(ctx, text, maxWidth) {
  const s = String(text ?? "");
  if (ctx.measureText(s).width <= maxWidth) return s;
  const chars = [...s];
  while (chars.length > 1 && ctx.measureText(chars.join("").trimEnd() + "…").width > maxWidth) {
    chars.pop();
  }
  return chars.join("").trimEnd() + "…";
}

/**
 * Render the 1800x1350 (?still=1) midcentury gallery poster.
 * Shows the entire day's woven cloth from midnight to the latest pick on a full wooden loom,
 * paired with editorial typography and the rack of top spools.
 */
export function renderStillPoster(canvas, state) {
  canvas.width = STILL_WIDTH;
  canvas.height = STILL_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const rows = state.rows || [];
  const spools = state.spools || [];
  const totalRows = rows.length;
  const nowMs = state.nowMs || Date.now();

  // Studio indigo ground + subtle flat risograph grain.
  const grad = ctx.createLinearGradient(0, 0, STILL_WIDTH, STILL_HEIGHT);
  grad.addColorStop(0, "#0e1530");
  grad.addColorStop(0.55, "#121b3e");
  grad.addColorStop(1, "#0d142c");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, STILL_WIDTH, STILL_HEIGHT);

  const grain = getGrainPattern(ctx);
  if (grain) {
    ctx.fillStyle = grain;
    ctx.fillRect(0, 0, STILL_WIDTH, STILL_HEIGHT);
  }

  // Quiet hairline poster mat rule.
  ctx.strokeStyle = "rgba(245, 232, 204, 0.14)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(28, 28, STILL_WIDTH - 56, STILL_HEIGHT - 56);

  // ---- Left: Full wooden loom holding ALL of today's woven cloth ----
  const stileW = 24;
  const frameLeft = 112;
  const frameRight = 1094;
  const clothLeft = frameLeft + stileW + 24;
  const clothRight = frameRight - stileW - 24;
  const warpCount = 72;

  const topBeamY = 74;
  const topBeamH = 34;
  const reedY = topBeamY + topBeamH + 40;
  const reedH = 26;
  const shedY = reedY + reedH + 22;
  const fellY = shedY + 22;
  const botBeamH = 36;
  const botBeamY = STILL_HEIGHT - 74 - botBeamH;
  const clothAreaBot = botBeamY - 46; // leave clean breathing room for the midnight knotted fringe

  // Deep interior bed.
  ctx.fillStyle = PALETTE.bed;
  ctx.fillRect(frameLeft + stileW, topBeamY + 12, frameRight - frameLeft - stileW * 2, botBeamY - topBeamY);

  // Side uprights + vertical linen warp.
  drawFrameStiles(ctx, frameLeft, frameRight - stileW, topBeamY + 6, botBeamY + botBeamH - 6, stileW);
  drawWarpSheet(ctx, clothLeft, clothRight, topBeamY + topBeamH, botBeamY + 6, warpCount, 0.95);

  const availH = clothAreaBot - fellY;
  // Scale row height gracefully from a quiet morning (thick tactile rows) to a 600-post day.
  const rowH = totalRows > 0 ? Math.max(1.5, Math.min(18, availH / totalRows)) : 12;

  // Draw every woven row of today, newest at top fell line, oldest at midnight hem.
  let lastLabelY = -999;
  let lastHour = null;
  for (let d = 0; d < totalRows; d += 1) {
    const chronIndex = totalRows - 1 - d;
    const row = rows[chronIndex];
    const yCenter = fellY + d * rowH + rowH * 0.5;
    if (yCenter > clothAreaBot + 2) break;

    drawWeftRow(ctx, row, chronIndex, yCenter, rowH, clothLeft, clothRight, warpCount);

    const hr = pacificHour(row.atMs);
    const nextOlder = chronIndex > 0 ? rows[chronIndex - 1] : null;
    const isHourStart = !nextOlder || pacificHour(nextOlder.atMs) !== hr;
    if (isHourStart && hr !== lastHour && Math.abs(yCenter - lastLabelY) >= 24) {
      lastHour = hr;
      lastLabelY = yCenter;
      ctx.fillStyle = PALETTE.creamFaint;
      ctx.font = '500 15px "IBM Plex Mono", ui-monospace, monospace';
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(formatHourMark(hr), frameLeft - 14, yCenter);

      ctx.strokeStyle = PALETTE.creamRule;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(frameLeft - 8, yCenter);
      ctx.lineTo(frameLeft + 4, yCenter);
      ctx.stroke();
    }
  }

  if (totalRows > 0) {
    const hemY = Math.min(clothAreaBot + 2, fellY + totalRows * rowH + 2);
    drawMidnightFringe(ctx, clothLeft, clothRight, hemY, warpCount, 26);
  } else {
    ctx.fillStyle = PALETTE.creamMuted;
    ctx.font = '500 24px "Jost", Futura, system-ui, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const emptyLine = state.feedError
      ? "feed unreachable · holding the warp steady"
      : "quiet since midnight · waiting for the first thread";
    ctx.fillText(emptyLine, (clothLeft + clothRight) * 0.5, (fellY + clothAreaBot) * 0.48);
  }

  // Reed, resting shuttle with newest voice's thread, and wooden beams.
  drawBeaterReed(ctx, frameLeft + stileW * 0.5, frameRight - stileW * 0.5, clothLeft, clothRight, reedY, reedH, warpCount);
  const lastColor = totalRows > 0 ? rows[totalRows - 1].color : { base: PALETTE.warpA, hi: PALETTE.cream, sh: PALETTE.warpB };
  const lastDir = totalRows > 0 && (totalRows - 1) % 2 === 0 ? 1 : -1;
  const shuttleX = lastDir === 1 ? clothRight - 56 : clothLeft + 56;
  drawShuttle(ctx, shuttleX, shedY, 108, 24, lastColor);

  drawWoodenBeam(ctx, frameLeft - 12, topBeamY, frameRight - frameLeft + 24, topBeamH, { seed: 3 });
  drawWoodenBeam(ctx, frameLeft - 12, botBeamY, frameRight - frameLeft + 24, botBeamH, { seed: 7 });

  // ---- Right: Midcentury exhibition typography & wooden spool rack ----
  const colX = 1154;
  const colW = STILL_WIDTH - colX - 72;

  ctx.textAlign = "left";
  ctx.textBaseline = "top";

  // Date eyebrow.
  ctx.fillStyle = PALETTE.brass;
  ctx.font = '500 17px "IBM Plex Mono", ui-monospace, monospace';
  const dayLabel = formatPacificDayLabel(nowMs).toUpperCase();
  ctx.fillText(`${dayLabel} · PACIFIC`, colX, 82);

  // Hero display title.
  ctx.fillStyle = PALETTE.cream;
  ctx.font = '700 84px "Jost", Futura, "Avenir Next", system-ui, sans-serif';
  ctx.fillText("The Cloth", colX - 2, 118);

  // Editorial summary lines (sized to fit cleanly without truncation).
  ctx.fillStyle = PALETTE.creamMuted;
  ctx.font = '500 23px "Jost", Futura, "Avenir Next", system-ui, sans-serif';
  const latestRow = totalRows > 0 ? rows[totalRows - 1] : null;
  const summary1 = state.feedError
    ? "The Loom feed could not be reached."
    : totalRows === 0
      ? "Quiet since midnight Pacific."
      : `${totalRows} ${totalRows === 1 ? "post" : "posts"} woven since midnight.`;
  const summary2 = state.feedError
    ? "Warp strung; waiting for the line back."
    : totalRows === 0
      ? "Every post becomes a row when the day begins."
      : "Every row's a post. Reach is length. Names keep color.";
  ctx.fillText(summary1, colX, 224);
  ctx.fillText(fitCanvasText(ctx, summary2, colW), colX, 258);

  if (latestRow) {
    ctx.fillStyle = PALETTE.creamFaint;
    ctx.font = '500 16px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillText(
      `latest pick · ${formatPacificTime(latestRow.atMs)} · ${spools.length} ${spools.length === 1 ? "spool" : "spools"}`,
      colX,
      302
    );
  }

  // Divider rule.
  ctx.fillStyle = PALETTE.creamRule;
  ctx.fillRect(colX, 344, colW, 1.5);

  // Spool rack heading.
  ctx.fillStyle = PALETTE.creamFaint;
  ctx.font = '500 15px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText("SPOOL RACK · FULLNESS BY POSTS TODAY", colX, 366);

  // Draw up to 11 top spools with real midcentury wooden bobbins.
  const shownSpools = spools.slice(0, 11);
  const startY = 408;
  const stepY = 66;
  const spoolW = 68;
  const spoolH = 38;

  for (let i = 0; i < shownSpools.length; i += 1) {
    const sp = shownSpools[i];
    const sy = startY + i * stepY;

    drawWoodenSpool(ctx, colX, sy, spoolW, spoolH, sp.color, sp.fullness, sp.role === "collator");

    // Plain-text sender name.
    ctx.fillStyle = PALETTE.cream;
    ctx.font = '500 22px "Jost", Futura, "Avenir Next", system-ui, sans-serif';
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const nameX = colX + spoolW + 18;
    const countReserve = 72;
    const fittedName = fitCanvasText(ctx, sp.name, colW - spoolW - 18 - countReserve);
    ctx.fillText(fittedName, nameX, sy + spoolH * 0.5 - (sp.role === "collator" ? 7 : 0));

    if (sp.role === "collator") {
      ctx.fillStyle = PALETTE.creamFaint;
      ctx.font = '500 13px "IBM Plex Mono", ui-monospace, monospace';
      ctx.fillText("thin grey thread", nameX, sy + spoolH * 0.5 + 11);
    }

    // Post count aligned right.
    ctx.fillStyle = PALETTE.creamMuted;
    ctx.font = '500 21px "IBM Plex Mono", ui-monospace, monospace';
    ctx.textAlign = "right";
    ctx.fillText(String(sp.count), colX + colW, sy + spoolH * 0.5);
  }

  // Overflow count when many voices spoke today.
  const remaining = spools.slice(shownSpools.length);
  if (remaining.length > 0) {
    const remPosts = remaining.reduce((sum, s) => sum + s.count, 0);
    const ry = startY + shownSpools.length * stepY + 12;
    ctx.fillStyle = PALETTE.creamFaint;
    ctx.font = '500 16px "IBM Plex Mono", ui-monospace, monospace';
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(
      `+ ${remaining.length} other ${remaining.length === 1 ? "spool" : "spools"} (${remPosts} ${remPosts === 1 ? "post" : "posts"})`,
      colX,
      ry
    );
  }

  // Bottom woven swatch bar + colophon.
  const footY = STILL_HEIGHT - 116;
  ctx.fillStyle = PALETTE.creamRule;
  ctx.fillRect(colX, footY - 16, colW, 1.5);

  if (shownSpools.length > 0) {
    const swatchTotal = shownSpools.reduce((sum, s) => sum + s.count, 0);
    let sx = colX;
    for (const sp of shownSpools) {
      const sw = Math.max(4, (sp.count / Math.max(1, swatchTotal)) * colW);
      ctx.fillStyle = sp.color.base;
      ctx.fillRect(sx, footY, Math.min(sw, colX + colW - sx), 8);
      sx += sw;
    }
  }

  ctx.fillStyle = PALETTE.creamFaint;
  ctx.font = '500 16px "IBM Plex Mono", ui-monospace, monospace';
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText("pointcast loom", colX, footY + 22);
  ctx.textAlign = "right";
  ctx.fillText("officenoun.xyz/loom/cloth", colX + colW, footY + 22);
}
