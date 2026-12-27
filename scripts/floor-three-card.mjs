// Generate public/floor-three/card.png (1200x630, < 50 KB) with zero external deps.
// Draws a midnight office facade with one warm amber third-floor window,
// the clerk's whole official pixel Noun, a red desk lamp, and the stack of 0 slips.

import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createCanvas } from "./png.mjs";
import { buildClerkGrid } from "../public/floor-three/rules.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
await import(pathToFileURL(path.join(root, "public/office-traits.js")));

const SCALE = 5;
const GW = 240; // 240 * 5 = 1200
const GH = 126; // 126 * 5 = 630

export function renderFloorThreeCard() {
  const canvas = createCanvas(GW * SCALE, GH * SCALE, "#080c17");
  const px = (x, y, w, h, hex) => canvas.rect(x * SCALE, y * SCALE, w * SCALE, h * SCALE, hex);

  // 1. Midnight December sky
  px(0, 0, GW, 11, "#080c17");
  px(0, 11, GW, 9, "#0c1222");
  px(0, 20, GW, 10, "#10182b");

  // Clean pixel crescent moon (upper right, no mismatched cutout box)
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

  // Quiet winter stars
  for (const [sx, sy, hex] of [
    [14, 7, "#d9dfef"], [38, 12, "#8f9bb8"], [64, 5, "#c4cde0"],
    [92, 11, "#7b87a6"], [124, 6, "#d9dfef"], [156, 10, "#97a3bf"],
    [182, 5, "#cfd7ea"], [227, 15, "#8f9bb8"], [8, 18, "#6f7b99"]
  ]) {
    px(sx, sy, 1, 1, hex);
  }

  // Neighboring dark buildings at edges
  px(0, 56, 15, 70, "#0b101d");
  px(225, 62, 15, 64, "#0b101d");

  // 2. Main four-story brick office facade
  const bx = 18;
  const bw = 204;

  // Rooftop water tank (left) and vents (right)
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

  // Main brick facade
  px(bx, 29, bw, 97, "#141a2a");
  for (let row = 30; row < 126; row += 4) {
    const offset = ((row - 30) / 4) % 2 === 0 ? 0 : 5;
    for (let col = bx + offset; col < bx + bw - 5; col += 10) {
      px(col, row, 6, 2, (col + row) % 3 === 0 ? "#192135" : "#111624");
    }
  }

  // Stone belt courses between floors
  px(bx - 1, 52, bw + 2, 2, "#202940");
  px(bx - 1, 106, bw + 2, 2, "#202940");

  // Helper: dark unlit office window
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

  // Floor 4 dark windows
  for (const wx of [30, 74, 134, 178]) darkWindow(wx, 33, 32, 16);

  // Floor 3 dark side windows
  darkWindow(30, 62, 26, 34);
  darkWindow(184, 62, 26, 34);

  // Floor 2 dark windows peeking along bottom
  for (const wx of [30, 74, 134, 178]) darkWindow(wx, 111, 32, 15);

  // 3. THE ONE LIT WINDOW ON FLOOR THREE (wide Hopper-style center bay)
  const wx = 64;
  const wy = 55;
  const ww = 112;
  const wh = 48;

  // Warm amber spill on surrounding dark brickwork
  px(wx - 5, wy - 3, ww + 10, wh + 8, "#1e1a24");
  px(wx - 3, wy - 2, ww + 6, wh + 6, "#2c221f");
  px(wx - 1, wy - 1, ww + 2, wh + 2, "#2a1a11");

  // Interior warm plaster walls with layered glow from the red lamp
  px(wx, wy, ww, wh, "#362215");
  px(wx + 2, wy + 2, ww - 4, wh - 2, "#4c2e19");
  px(wx + 6, wy + 7, ww - 12, wh - 7, "#693f1f");
  // Upper transom subtle warm plaster & ceiling shadow
  px(wx, wy, ww, 8, "#2d1c12");
  px(wx + 12, wy + 1, ww - 24, 7, "#3f2616");

  // Conical warm light pool radiating from the red banker's lamp (centered around x = wx + 36)
  const lampCx = wx + 36;
  for (let row = 0; row < 28; row += 1) {
    const y = wy + 11 + row;
    const spreadOuter = 20 + Math.floor(row * 1.15);
    const spreadMid = 12 + Math.floor(row * 0.85);
    const spreadInner = 6 + Math.floor(row * 0.55);
    px(Math.max(wx + 2, lampCx - spreadOuter), y, Math.min(ww - 4, spreadOuter * 2), 1, "#8d5725");
    if (row >= 3) {
      px(Math.max(wx + 4, lampCx - spreadMid), y, Math.min(ww - 8, spreadMid * 2), 1, "#b8762f");
    }
    if (row >= 8) {
      px(Math.max(wx + 6, lampCx - spreadInner), y, Math.min(ww - 12, spreadInner * 2), 1, "#df9d43");
    }
    if (row >= 12 && row <= 24) {
      const core = 4 + Math.floor((row - 12) * 0.35);
      px(lampCx - core, y, core * 2, 1, "#f4c466");
    }
  }

  // Pinboard wall behind left side of desk (ready for visitor drawings)
  px(wx + 5, wy + 12, 24, 21, "#4e2f1a");
  px(wx + 6, wy + 13, 22, 19, "#6d4425");
  // One pinned quiet slip stamped 0 + two waiting brass pushpins
  px(wx + 9, wy + 16, 9, 10, "#f4ecda");
  px(wx + 13, wy + 15, 1, 2, "#e8b954");
  px(wx + 12, wy + 19, 3, 4, "#c93b2b");
  px(wx + 13, wy + 20, 1, 2, "#f4ecda");
  px(wx + 22, wy + 17, 1, 1, "#e8b954");
  px(wx + 23, wy + 25, 1, 1, "#e8b954");

  // Clerk's whole official pixel Noun (32x32) sitting calmly at center-right
  const clerk = buildClerkGrid(globalThis.OFFICE_TRAITS);
  const nx = wx + 49;
  const ny = wy + 11;
  for (let r = 0; r < 32; r += 1) {
    for (let c = 0; c < 32; c += 1) {
      const hex = clerk[r][c];
      if (hex && ny + r < wy + 39) px(nx + c, ny + r, 1, 1, hex);
    }
  }

  // Walnut desk surface & apron
  px(wx + 3, wy + 38, ww - 6, 3, "#9c5931");
  px(wx + 18, wy + 38, 48, 2, "#c98344"); // bright lamp glow on wood
  px(wx + 3, wy + 41, ww - 6, 7, "#65331a");
  px(wx + 52, wy + 39, 25, 2, "#244738"); // dark green desk blotter
  // Tiny yellow pencil resting on the blotter
  px(wx + 55, wy + 39, 7, 1, "#e8b948");
  px(wx + 62, wy + 39, 1, 1, "#d97fa0");

  // Red banker's desk lamp (left of clerk, unobstructed!)
  px(lampCx - 4, wy + 36, 9, 2, "#b58234"); // brass base
  px(lampCx - 1, wy + 26, 2, 10, "#d9a74e"); // brass stem
  px(lampCx - 3, wy + 25, 7, 1, "#d9a74e"); // brass neck
  px(lampCx - 6, wy + 20, 13, 2, "#e85d46"); // shade top highlight
  px(lampCx - 8, wy + 22, 17, 3, "#c93b2b"); // crimson shade
  px(lampCx - 9, wy + 25, 19, 1, "#821f17"); // shade bottom rim
  px(lampCx - 5, wy + 26, 11, 2, "#fff4c6"); // bright warm bulb spill

  // Small dark blue mug between clerk and stack
  px(wx + 83, wy + 33, 5, 5, "#2b3d59");
  px(wx + 88, wy + 34, 2, 3, "#2b3d59");
  px(wx + 84, wy + 34, 3, 1, "#5c769c");

  // Tall neat stack of 19 quiet paper slips stamped 0 (right side of desk, unobstructed!)
  const sx = wx + 91;
  const sy = wy + 25;
  for (let layer = 0; layer < 13; layer += 1) {
    px(sx, sy + layer, 15, 1, layer % 2 === 0 ? "#f4ecda" : "#d9cdb6");
  }
  px(sx + 1, sy - 1, 13, 1, "#fcf8ed"); // crisp top sheet
  // Red rubber-stamped 0 on the front of the slip stack
  px(sx + 5, sy + 2, 5, 6, "#c93b2b");
  px(sx + 6, sy + 3, 3, 4, "#f4ecda");

  // Architectural upper transom bar & mullions (leaving lower viewing pane wide open!)
  px(wx, wy + 8, ww, 2, "#241710");
  px(wx + 28, wy, 1, 9, "#241710");
  px(wx + 56, wy, 1, 9, "#241710");
  px(wx + 84, wy, 1, 9, "#241710");
  // Subtle corner glass sheen
  px(wx + 2, wy + 12, 1, 8, "#6e4b2a");
  px(wx + ww - 3, wy + 12, 1, 6, "#5c3b20");

  // Warm lit stone sill below the lit 3rd-floor window
  px(wx - 3, wy + wh + 1, ww + 6, 2, "#ba8648");
  px(wx - 2, wy + wh + 3, ww + 4, 1, "#5e4328");

  return canvas.png();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const outPath = path.join(root, "public/floor-three/card.png");
  const buf = renderFloorThreeCard();
  await writeFile(outPath, buf);
  console.log(`Wrote ${outPath} (${buf.length} bytes, ${GW * SCALE}x${GH * SCALE})`);
}
