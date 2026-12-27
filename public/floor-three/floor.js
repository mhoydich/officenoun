/* floor three interactive page.
   strict DOM safety: textContent and createElement only, zero writes to #officenoun-tasks. */

import {
  API,
  POST_ROOM,
  READ_TASKS_ROOM,
  FALLBACK_SEQ,
  CLOSES_AT,
  GRID,
  PIXELS,
  PALETTE,
  isClosed,
  closingLine,
  check,
  makeNote,
  readWall,
  parseTasksCounter,
  taskLink,
  buildClerkGrid,
  wallCountLabel
} from "./rules.js";

const $ = (id) => document.getElementById(id);

const STORE_KEY = "officenoun.floor3.lastPost";
const COOLDOWN_MS = 20_000;
const REDUCED = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

let promptsData = null;
let selectedPrompt = null;
let drawPromptDay = null;
let wallItems = [];
let closedNow = isClosed(Date.now());
let lampTick = 0;

/* ---- drawing pad state ---- */
const cells = new Uint8Array(PIXELS);
let activeColor = 1; // midnight ink
let prevColor = 1;
let painting = false;
let lastCell = null;
let keyCursor = { x: 7, y: 7 };
let showKeyCursor = false;
const undoStack = [];

/* ---- clerk noun grid from public/office-traits.js ---- */
function getClerkGrid() {
  return buildClerkGrid(globalThis.OFFICE_TRAITS);
}

/* ---- Act 1: draw the midnight building + lit 3rd-floor window ---- */
function drawBuilding() {
  const canvas = $("building");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const S = 3; // 240x126 logical grid * 3 = 720x378
  const GW = 240;
  const GH = 126;
  const px = (x, y, w, h, hex) => {
    ctx.fillStyle = hex;
    ctx.fillRect(x * S, y * S, w * S, h * S);
  };

  // Midnight sky
  px(0, 0, GW, 11, "#080c17");
  px(0, 11, GW, 9, "#0c1222");
  px(0, 20, GW, 10, "#10182b");

  // Crescent moon
  const moonRows = [
    "...##..",
    ".###...",
    "###....",
    "##.....",
    "##.....",
    "###....",
    ".####..",
    "...###."
  ];
  moonRows.forEach((row, ry) => {
    for (let rx = 0; rx < row.length; rx += 1) {
      if (row[rx] === "#") px(207 + rx, 6 + ry, 1, 1, "#f4e6bd");
    }
  });

  // Winter stars
  for (const [sx, sy, hex] of [
    [14, 7, "#d9dfef"], [38, 12, "#8f9bb8"], [64, 5, "#c4cde0"],
    [92, 11, "#7b87a6"], [124, 6, "#d9dfef"], [156, 10, "#97a3bf"],
    [182, 5, "#cfd7ea"], [227, 15, "#8f9bb8"], [8, 18, "#6f7b99"]
  ]) {
    px(sx, sy, 1, 1, hex);
  }

  // Neighbor silhouettes
  px(0, 56, 15, 70, "#0b101d");
  px(225, 62, 15, 64, "#0b101d");

  // Main brick office facade
  const bx = 18;
  const bw = 204;

  // Rooftop water tank and vents
  px(30, 17, 2, 7, "#131a2c");
  px(42, 17, 2, 7, "#131a2c");
  px(28, 11, 18, 8, "#182036");
  px(28, 13, 18, 1, "#121828");
  px(28, 16, 18, 1, "#121828");
  px(30, 8, 14, 3, "#1f2a44");
  px(34, 6, 6, 2, "#1f2a44");
  px(188, 19, 12, 5, "#161e32");
  px(204, 21, 7, 3, "#161e32");

  // Cornice & parapet
  px(bx - 3, 24, bw + 6, 3, "#252f47");
  px(bx - 1, 27, bw + 2, 2, "#182034");

  // Brick facade
  px(bx, 29, bw, 97, "#141a2a");
  for (let row = 30; row < 126; row += 4) {
    const offset = ((row - 30) / 4) % 2 === 0 ? 0 : 5;
    for (let col = bx + offset; col < bx + bw - 5; col += 10) {
      px(col, row, 6, 2, (col + row) % 3 === 0 ? "#192135" : "#111624");
    }
  }

  // Floor belt courses
  px(bx - 1, 52, bw + 2, 2, "#202940");
  px(bx - 1, 106, bw + 2, 2, "#202940");

  const darkWindow = (x, y, w, h) => {
    px(x - 1, y - 1, w + 2, h + 2, "#0a0e1a");
    px(x, y, w, h, "#0e1629");
    px(x + 1, y + 1, w - 2, Math.floor(h * 0.28), "#151f36");
    px(x + 3, y + Math.floor(h * 0.42), 2, 5, "#1b2844");
    px(x + 6, y + Math.floor(h * 0.58), 2, 3, "#1b2844");
    px(x + Math.floor(w / 2), y, 1, h, "#0a0e1a");
    px(x, y + Math.floor(h / 2), w, 1, "#0a0e1a");
    px(x - 2, y + h + 1, w + 4, 2, "#242e47");
  };

  for (const x of [30, 74, 134, 178]) darkWindow(x, 33, 32, 16);
  darkWindow(30, 62, 26, 34);
  darkWindow(184, 62, 26, 34);
  for (const x of [30, 74, 134, 178]) darkWindow(x, 111, 32, 15);

  // Center third-floor bay window
  const wx = 64;
  const wy = 55;
  const ww = 112;
  const wh = 48;
  const lampCx = wx + 36;

  if (!closedNow) {
    // Warm amber glow spilling onto dark brick
    px(wx - 5, wy - 3, ww + 10, wh + 8, "#1e1a24");
    px(wx - 3, wy - 2, ww + 6, wh + 6, "#2c221f");
    px(wx - 1, wy - 1, ww + 2, wh + 2, "#2a1a11");

    // Warm interior plaster
    px(wx, wy, ww, wh, "#362215");
    px(wx + 2, wy + 2, ww - 4, wh - 2, "#4c2e19");
    px(wx + 6, wy + 7, ww - 12, wh - 7, "#693f1f");
    px(wx, wy, ww, 8, "#2d1c12");
    px(wx + 12, wy + 1, ww - 24, 7, "#3f2616");

    // Lamp light cone
    const warmCore = lampTick % 2 === 0 ? "#f4c466" : "#f7cc78";
    for (let row = 0; row < 28; row += 1) {
      const y = wy + 11 + row;
      const spreadOuter = 20 + Math.floor(row * 1.15);
      const spreadMid = 12 + Math.floor(row * 0.85);
      const spreadInner = 6 + Math.floor(row * 0.55);
      px(Math.max(wx + 2, lampCx - spreadOuter), y, Math.min(ww - 4, spreadOuter * 2), 1, "#8d5725");
      if (row >= 3) px(Math.max(wx + 4, lampCx - spreadMid), y, Math.min(ww - 8, spreadMid * 2), 1, "#b8762f");
      if (row >= 8) px(Math.max(wx + 6, lampCx - spreadInner), y, Math.min(ww - 12, spreadInner * 2), 1, "#df9d43");
      if (row >= 12 && row <= 24) {
        const core = 4 + Math.floor((row - 12) * 0.35);
        px(lampCx - core, y, core * 2, 1, warmCore);
      }
    }
  } else {
    // Closed state after midnight Dec 31 PT: lamp off, cool quiet moonlight
    px(wx - 1, wy - 1, ww + 2, wh + 2, "#0b101d");
    px(wx, wy, ww, wh, "#141d31");
    px(wx + 2, wy + 2, ww - 4, wh - 2, "#19243b");
    px(wx, wy, ww, 8, "#0f1626");
  }

  // Pinboard wall behind the desk (left side)
  px(wx + 5, wy + 12, 24, 21, closedNow ? "#101726" : "#4e2f1a");
  px(wx + 6, wy + 13, 22, 19, closedNow ? "#1c2740" : "#6d4425");

  // Hang miniature visitor drawings on her pinboard (up to 6 visible thumbnails)
  if (wallItems.length > 0) {
    const shown = wallItems.slice(-6);
    shown.forEach((item, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const tx = wx + 8 + col * 7;
      const ty = wy + 15 + row * 8;
      px(tx - 1, ty - 1, 6, 6, closedNow ? "#9ca6bd" : "#f4ecda");
      px(tx + 1, ty - 1, 1, 1, closedNow ? "#6f7d99" : "#e8b954");
      // Downsample 16x16 to 4x4 crisp preview on the miniature window pinboard
      for (let my = 0; my < 4; my += 1) {
        for (let mx = 0; mx < 4; mx += 1) {
          let picked = 0;
          for (let dy = 0; dy < 4 && !picked; dy += 1) {
            for (let dx = 0; dx < 4 && !picked; dx += 1) {
              const v = item.pixels[(my * 4 + dy) * GRID + (mx * 4 + dx)];
              if (v !== 0) picked = v;
            }
          }
          if (picked !== 0) px(tx + mx, ty + my, 1, 1, PALETTE[picked].hex);
        }
      }
    });
  } else {
    // Lone pinned 0 slip & waiting brass tacks
    px(wx + 9, wy + 16, 9, 10, closedNow ? "#8c96ad" : "#f4ecda");
    px(wx + 13, wy + 15, 1, 2, closedNow ? "#62708f" : "#e8b954");
    px(wx + 12, wy + 19, 3, 4, closedNow ? "#6b3944" : "#c93b2b");
    px(wx + 13, wy + 20, 1, 2, closedNow ? "#8c96ad" : "#f4ecda");
    px(wx + 22, wy + 17, 1, 1, closedNow ? "#62708f" : "#e8b954");
    px(wx + 23, wy + 25, 1, 1, closedNow ? "#62708f" : "#e8b954");
  }

  // Whole pixel Noun sitting at the desk (when open; empty chair silhouette after she moved)
  if (!closedNow) {
    const clerk = getClerkGrid();
    const nx = wx + 49;
    const ny = wy + 11;
    for (let r = 0; r < 32; r += 1) {
      for (let c = 0; c < 32; c += 1) {
        const hex = clerk[r][c];
        if (hex && ny + r < wy + 39) px(nx + c, ny + r, 1, 1, hex);
      }
    }
  } else {
    // Quiet empty chair back in moonlight
    px(wx + 56, wy + 26, 16, 12, "#131b2e");
    px(wx + 58, wy + 28, 12, 9, "#1c2740");
  }

  // Desk
  px(wx + 3, wy + 38, ww - 6, 3, closedNow ? "#212b42" : "#9c5931");
  if (!closedNow) px(wx + 18, wy + 38, 48, 2, "#c98344");
  px(wx + 3, wy + 41, ww - 6, 7, closedNow ? "#131a2b" : "#65331a");
  px(wx + 52, wy + 39, 25, 2, closedNow ? "#192638" : "#244738");
  px(wx + 55, wy + 39, 7, 1, closedNow ? "#5d6880" : "#e8b948");

  // Red banker's desk lamp (lit when open, switched off when closed)
  px(lampCx - 4, wy + 36, 9, 2, closedNow ? "#2e384f" : "#b58234");
  px(lampCx - 1, wy + 26, 2, 10, closedNow ? "#3a455e" : "#d9a74e");
  px(lampCx - 3, wy + 25, 7, 1, closedNow ? "#3a455e" : "#d9a74e");
  px(lampCx - 6, wy + 20, 13, 2, closedNow ? "#3d2633" : "#e85d46");
  px(lampCx - 8, wy + 22, 17, 3, closedNow ? "#2d1b26" : "#c93b2b");
  px(lampCx - 9, wy + 25, 19, 1, closedNow ? "#1b121c" : "#821f17");
  if (!closedNow) px(lampCx - 5, wy + 26, 11, 2, "#fff4c6");

  // Mug
  px(wx + 83, wy + 33, 5, 5, closedNow ? "#1f2b42" : "#2b3d59");
  px(wx + 88, wy + 34, 2, 3, closedNow ? "#1f2b42" : "#2b3d59");
  if (!closedNow) px(wx + 84, wy + 34, 3, 1, "#5c769c");

  // Stack of quiet slips stamped 0
  const sx = wx + 91;
  const sy = wy + 25;
  for (let layer = 0; layer < 13; layer += 1) {
    px(
      sx,
      sy + layer,
      15,
      1,
      closedNow ? (layer % 2 === 0 ? "#7a859e" : "#626d85") : layer % 2 === 0 ? "#f4ecda" : "#d9cdb6"
    );
  }
  px(sx + 1, sy - 1, 13, 1, closedNow ? "#8b96b0" : "#fcf8ed");
  px(sx + 5, sy + 2, 5, 6, closedNow ? "#61323d" : "#c93b2b");
  px(sx + 6, sy + 3, 3, 4, closedNow ? "#7a859e" : "#f4ecda");

  // Architectural transom bar
  px(wx, wy + 8, ww, 2, closedNow ? "#0d1322" : "#241710");
  px(wx + 28, wy, 1, 9, closedNow ? "#0d1322" : "#241710");
  px(wx + 56, wy, 1, 9, closedNow ? "#0d1322" : "#241710");
  px(wx + 84, wy, 1, 9, closedNow ? "#0d1322" : "#241710");

  // Window sill
  px(wx - 3, wy + wh + 1, ww + 6, 2, closedNow ? "#28334d" : "#ba8648");
  px(wx - 2, wy + wh + 3, ww + 4, 1, closedNow ? "#151d30" : "#5e4328");
}

/* ---- Closing state switch ---- */
function applyClosingState() {
  closedNow = isClosed(Date.now());
  document.body.dataset.state = closedNow ? "closed" : "open";
  $("floor-tag").textContent = closedNow ? "floor 3 · lamp off" : "floor 3 · lamp on";
  $("closing-line").textContent = closingLine();
  $("closing-line").hidden = !closedNow;
  $("pad-section").hidden = closedNow;
  $("draw-this").hidden = closedNow;
  drawBuilding();
}

/* ---- Act 2: December slips ---- */
function formatSlipDate(isoDate) {
  const parts = String(isoDate || "").split("-");
  const dayNum = Number(parts[2]);
  return Number.isFinite(dayNum) ? `dec ${dayNum}` : isoDate;
}

function selectSlip(prompt) {
  selectedPrompt = prompt;
  $("detail-meta").textContent = `${formatSlipDate(prompt.date)} · day ${prompt.day}`;
  const stamp = $("detail-stamp");
  if (prompt.objktZeroWorks) {
    stamp.textContent = "0";
    stamp.classList.remove("is-first");
    stamp.setAttribute("aria-label", "zero works returned");
  } else {
    stamp.textContent = "day 1";
    stamp.classList.add("is-first");
    stamp.setAttribute("aria-label", "day one, first morning");
  }

  $("detail-title").textContent = prompt.title;

  let checkText = "";
  if (prompt.objktZeroWorks) {
    const missed = Array.isArray(prompt.missedPriorDays) && prompt.missedPriorDays.length
      ? `dec ${prompt.missedPriorDays.join(", ")} missed · `
      : "";
    checkText = `${missed}checked day ${prompt.checkedDay}: 0 came back.`;
  } else {
    checkText = "first morning of December · no previous day to check yet.";
  }
  $("detail-check").textContent = checkText;

  const link = $("detail-link");
  const href = taskLink(prompt.id);
  if (href) {
    link.href = href;
    link.textContent = `officenoun-tasks:${prompt.seq}`;
    link.hidden = false;
  } else {
    link.removeAttribute("href");
    link.hidden = true;
  }

  const buttons = $("slip-rail").querySelectorAll(".slip-btn");
  buttons.forEach((btn) => {
    btn.setAttribute("aria-selected", btn.dataset.day === String(prompt.day) ? "true" : "false");
  });
}

function renderSlips(prompts) {
  const rail = $("slip-rail");
  rail.textContent = "";
  prompts.forEach((p) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "slip-btn";
    btn.setAttribute("role", "option");
    btn.setAttribute("aria-selected", "false");
    btn.dataset.day = String(p.day);

    const top = document.createElement("span");
    top.className = "slip-btn-top";

    const dayEl = document.createElement("span");
    dayEl.className = "slip-btn-day";
    dayEl.textContent = `${formatSlipDate(p.date)} · #${p.seq}`;

    const badge = document.createElement("span");
    badge.className = p.objktZeroWorks ? "slip-btn-zero" : "slip-btn-zero is-first";
    badge.textContent = p.objktZeroWorks ? "0" : "1";

    top.append(dayEl, badge);

    const nameEl = document.createElement("span");
    nameEl.className = "slip-btn-name";
    nameEl.textContent = p.title;

    btn.append(top, nameEl);
    btn.addEventListener("click", () => selectSlip(p));
    btn.addEventListener("mouseenter", () => {
      if (window.matchMedia?.("(hover: hover)").matches) selectSlip(p);
    });
    btn.addEventListener("focus", () => selectSlip(p));
    rail.append(btn);
  });

  if (prompts.length) {
    // Open on Day 2 ("The laundromat at midnight"), the first 0 slip, or first available
    selectSlip(prompts.find((p) => p.day === 2) || prompts[0]);
  }
}

function setDrawPrompt(prompt) {
  if (!prompt) {
    drawPromptDay = null;
    $("prompt-chip-row").hidden = true;
    $("active-prompt").textContent = "16x16 pixels. pick any slip above, or draw whatever is in your room tonight.";
    return;
  }
  drawPromptDay = prompt.day;
  $("prompt-chip").textContent = `day ${prompt.day} · ${prompt.title}`;
  $("prompt-chip-row").hidden = false;
  $("active-prompt").textContent = `answering day ${prompt.day}: "${prompt.title}"`;
}

/* ---- Act 3: 16x16 pixel doodle pad ---- */
function drawPad() {
  const canvas = $("pad");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const cellSize = canvas.width / GRID;

  for (let y = 0; y < GRID; y += 1) {
    for (let x = 0; x < GRID; x += 1) {
      const colorIdx = cells[y * GRID + x];
      ctx.fillStyle = PALETTE[colorIdx].hex;
      ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
    }
  }

  // Quiet pixel grid lines
  ctx.strokeStyle = "rgba(28, 26, 36, 0.1)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 1; i < GRID; i += 1) {
    const pos = Math.round(i * cellSize) + 0.5;
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, canvas.height);
    ctx.moveTo(0, pos);
    ctx.lineTo(canvas.width, pos);
  }
  ctx.stroke();

  if (showKeyCursor) {
    ctx.strokeStyle = "#c93b2b";
    ctx.lineWidth = 2;
    ctx.strokeRect(keyCursor.x * cellSize + 1.5, keyCursor.y * cellSize + 1.5, cellSize - 3, cellSize - 3);
  }
}

function pushUndo() {
  undoStack.push(new Uint8Array(cells));
  if (undoStack.length > 24) undoStack.shift();
  $("btn-undo").disabled = undoStack.length === 0;
}

function setColor(index) {
  if (index > 0) prevColor = index;
  activeColor = index;
  $("btn-erase").setAttribute("aria-pressed", index === 0 ? "true" : "false");
  const buttons = $("swatches").querySelectorAll(".swatch");
  buttons.forEach((btn) => {
    btn.setAttribute("aria-pressed", btn.dataset.color === String(index) ? "true" : "false");
  });
}

function buildSwatches() {
  const wrap = $("swatches");
  wrap.textContent = "";
  PALETTE.forEach((entry) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "swatch";
    btn.dataset.color = String(entry.id);
    btn.setAttribute("aria-label", entry.id === 0 ? "paper (erase)" : entry.label);
    btn.setAttribute("aria-pressed", entry.id === activeColor ? "true" : "false");

    const dot = document.createElement("span");
    dot.className = "swatch-dot";
    dot.style.background = entry.hex;
    btn.append(dot);

    btn.addEventListener("click", () => setColor(entry.id));
    wrap.append(btn);
  });
}

function paintLine(x0, y0, x1, y1, colorIdx) {
  let dx = Math.abs(x1 - x0);
  let dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let cx = x0;
  let cy = y0;
  for (;;) {
    if (cx >= 0 && cx < GRID && cy >= 0 && cy < GRID) {
      cells[cy * GRID + cx] = colorIdx;
    }
    if (cx === x1 && cy === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      cx += sx;
    }
    if (e2 < dx) {
      err += dx;
      cy += sy;
    }
  }
}

function pointerToCell(e) {
  const rect = $("pad").getBoundingClientRect();
  const x = Math.max(0, Math.min(GRID - 1, Math.floor(((e.clientX - rect.left) / rect.width) * GRID)));
  const y = Math.max(0, Math.min(GRID - 1, Math.floor(((e.clientY - rect.top) / rect.height) * GRID)));
  return { x, y };
}

function initPad() {
  buildSwatches();
  drawPad();

  const pad = $("pad");
  let strokeColor = activeColor;

  pad.addEventListener("contextmenu", (e) => e.preventDefault());

  pad.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || closedNow) return;
    e.preventDefault();
    showKeyCursor = false;
    pushUndo();
    painting = true;
    strokeColor = e.button === 2 ? 0 : activeColor;
    const pt = pointerToCell(e);
    lastCell = pt;
    cells[pt.y * GRID + pt.x] = strokeColor;
    drawPad();
    try {
      pad.setPointerCapture(e.pointerId);
    } catch {
      /* ignore capture refusal */
    }
  });

  pad.addEventListener("pointermove", (e) => {
    if (!painting) return;
    const pt = pointerToCell(e);
    if (lastCell) paintLine(lastCell.x, lastCell.y, pt.x, pt.y, strokeColor);
    else cells[pt.y * GRID + pt.x] = strokeColor;
    lastCell = pt;
    drawPad();
  });

  const endStroke = () => {
    painting = false;
    lastCell = null;
  };
  pad.addEventListener("pointerup", endStroke);
  pad.addEventListener("pointercancel", endStroke);

  pad.addEventListener("keydown", (e) => {
    if (closedNow) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      showKeyCursor = true;
      keyCursor.x = Math.max(0, keyCursor.x - 1);
      drawPad();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      showKeyCursor = true;
      keyCursor.x = Math.min(GRID - 1, keyCursor.x + 1);
      drawPad();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      showKeyCursor = true;
      keyCursor.y = Math.max(0, keyCursor.y - 1);
      drawPad();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      showKeyCursor = true;
      keyCursor.y = Math.min(GRID - 1, keyCursor.y + 1);
      drawPad();
    } else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      showKeyCursor = true;
      pushUndo();
      const idx = keyCursor.y * GRID + keyCursor.x;
      cells[idx] = cells[idx] === activeColor ? 0 : activeColor;
      drawPad();
    } else if (e.key >= "1" && e.key <= "8") {
      setColor(Number(e.key) - 1);
    } else if (e.key === "e" || e.key === "E") {
      setColor(activeColor === 0 ? prevColor : 0);
    } else if ((e.key === "z" || e.key === "Z") && undoStack.length) {
      e.preventDefault();
      cells.set(undoStack.pop());
      $("btn-undo").disabled = undoStack.length === 0;
      drawPad();
    }
  });

  pad.addEventListener("blur", () => {
    showKeyCursor = false;
    drawPad();
  });

  $("btn-erase").addEventListener("click", () => {
    setColor(activeColor === 0 ? prevColor : 0);
  });

  $("btn-undo").addEventListener("click", () => {
    if (!undoStack.length) return;
    cells.set(undoStack.pop());
    $("btn-undo").disabled = undoStack.length === 0;
    drawPad();
  });

  $("btn-clear").addEventListener("click", () => {
    if (!cells.some((v) => v !== 0)) return;
    pushUndo();
    cells.fill(0);
    drawPad();
  });

  $("draw-this").addEventListener("click", () => {
    if (!selectedPrompt || closedNow) return;
    setDrawPrompt(selectedPrompt);
    $("pad-section").scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "start" });
    $("pad").focus({ preventScroll: true });
  });

  $("chip-clear").addEventListener("click", () => setDrawPrompt(null));
}

/* ---- Act 4: render visitor drawings on the wall ---- */
function paintMiniCanvas(canvas, pixels) {
  canvas.width = GRID * 8;
  canvas.height = GRID * 8;
  const ctx = canvas.getContext("2d");
  for (let y = 0; y < GRID; y += 1) {
    for (let x = 0; x < GRID; x += 1) {
      const idx = pixels[y * GRID + x];
      ctx.fillStyle = PALETTE[idx]?.hex || PALETTE[0].hex;
      ctx.fillRect(x * 8, y * 8, 8, 8);
    }
  }
}

function renderWall() {
  const grid = $("wall-grid");
  const count = wallItems.length;
  const countEl = $("wall-count");
  countEl.textContent = String(count);
  countEl.classList.toggle("is-zero", count === 0);
  $("wall-note").textContent = wallCountLabel(count);
  $("wall-empty").hidden = count > 0;
  grid.textContent = "";

  const titleByDay = new Map((promptsData?.prompts || []).map((p) => [p.day, p.title]));

  // Newest pinned first in the grid below so visitors see their work immediately
  [...wallItems].reverse().forEach((item) => {
    const li = document.createElement("li");
    li.className = "wall-card";

    const c = document.createElement("canvas");
    c.setAttribute("role", "img");
    const whoLabel = item.name || "somebody";
    const dayTitle = item.day && titleByDay.has(item.day) ? ` for day ${item.day} (${titleByDay.get(item.day)})` : "";
    c.setAttribute("aria-label", `16 by 16 pixel drawing by ${whoLabel}${dayTitle}`);
    paintMiniCanvas(c, item.pixels);

    const meta = document.createElement("div");
    meta.className = "wall-card-meta";

    const who = document.createElement("span");
    who.className = "wall-card-who";
    who.textContent = whoLabel;

    meta.append(who);
    if (item.day) {
      const dayEl = document.createElement("span");
      dayEl.className = "wall-card-day";
      dayEl.textContent = `day ${item.day}`;
      if (titleByDay.has(item.day)) dayEl.title = titleByDay.get(item.day);
      meta.append(dayEl);
    }

    li.append(c, meta);
    grid.append(li);
  });

  drawBuilding();
}

/* ---- Status helper ---- */
function setStatus(msg, isError = false) {
  const el = $("post-status");
  el.textContent = msg;
  el.classList.toggle("is-error", isError);
}

/* ---- Read-only #officenoun-tasks counter + #floor-three wall fetch ---- */
async function fetchTasksCounter() {
  try {
    const url = `${API}?to=${encodeURIComponent(READ_TASKS_ROOM)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
    if (!res.ok) return;
    const data = await res.json();
    const parsed = parseTasksCounter(data, promptsData?.snapshotSeq || FALLBACK_SEQ);
    $("tasks-seq").textContent = `${parsed.seq} / ${parsed.limit}`;
    $("tasks-note").textContent = parsed.label;
  } catch {
    /* keep baked fallback 585 / 600 cleanly */
  }
}

async function fetchWall() {
  try {
    const url = `${API}?to=${encodeURIComponent(POST_ROOM)}&since=0`;
    const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
    if (!res.ok) return;
    const data = await res.json();
    wallItems = readWall(data);
    renderWall();
  } catch {
    /* offline fallback keeps whatever is already hung */
  }
}

async function loadPrompts() {
  try {
    const res = await fetch("./prompts.json");
    if (!res.ok) return;
    promptsData = await res.json();
    if (Array.isArray(promptsData?.prompts)) {
      renderSlips(promptsData.prompts);
    }
    const parsed = parseTasksCounter({ seq: promptsData?.snapshotSeq }, FALLBACK_SEQ);
    $("tasks-seq").textContent = `${parsed.seq} / ${parsed.limit}`;
    $("tasks-note").textContent = parsed.label;
  } catch {
    /* static fallback already present in HTML */
  }
}

/* ---- Submit drawing ONLY to #floor-three ---- */
async function onSubmit(e) {
  e.preventDefault();
  if (closedNow) {
    setStatus("the lamp is off for the year.", true);
    return;
  }

  let lastPost = 0;
  try {
    lastPost = Number(localStorage.getItem(STORE_KEY)) || 0;
  } catch {
    lastPost = 0;
  }
  if (Date.now() - lastPost < COOLDOWN_MS) {
    setStatus("give it twenty seconds between drawings.", true);
    return;
  }

  const nameRaw = $("signer").value;
  const nameCheck = check(nameRaw);
  if (nameCheck.why) {
    setStatus(nameCheck.why, true);
    return;
  }

  const built = makeNote(cells, nameRaw, drawPromptDay);
  if (!built.ok) {
    setStatus(built.why, true);
    return;
  }

  const btn = $("btn-hang");
  btn.disabled = true;
  setStatus("pinning it beside her desk…");

  try {
    const res = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(built.payload)
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body.ok === false) {
      setStatus("the board did not take it right now. your drawing is still here.", true);
      btn.disabled = false;
      return;
    }

    try {
      localStorage.setItem(STORE_KEY, String(Date.now()));
    } catch {
      /* ignore storage failure */
    }

    const localItem = {
      id: String(body?.id || body?.message?.id || `local_${Date.now()}`),
      at: Date.now(),
      name: built.name,
      day: built.day,
      rle: built.rle,
      pixels: new Uint8Array(cells)
    };
    if (!wallItems.some((item) => item.id === localItem.id)) {
      wallItems = [...wallItems, localItem];
    }
    renderWall();
    pushUndo();
    cells.fill(0);
    drawPad();
    setStatus("hung on her wall.");
    fetchWall();
  } catch {
    setStatus("could not reach the Loom right now. your drawing is still here.", true);
  } finally {
    btn.disabled = false;
  }
}

/* ---- Boot ---- */
function boot() {
  initPad();
  applyClosingState();
  renderWall();
  $("post-form").addEventListener("submit", onSubmit);

  loadPrompts().then(() => {
    fetchTasksCounter();
    fetchWall();
  });

  if (!REDUCED) {
    setInterval(() => {
      if (!document.hidden && !closedNow) {
        lampTick += 1;
        drawBuilding();
      }
    }, 2800);
  }

  const untilClose = CLOSES_AT - Date.now();
  if (untilClose > 0 && untilClose < 86_400_000) {
    setTimeout(applyClosingState, untilClose + 100);
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot, { once: true });
} else {
  boot();
}
window.addEventListener("load", drawBuilding, { once: true });
