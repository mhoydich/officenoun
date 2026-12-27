// Draws public/score/card.png (1200x630), the link-preview card for /score/.
// Run: node scripts/score-card.mjs
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createCanvas, svgToGrid } from "./png.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Compact 5x7 pixel font for crisp card typography without external fonts.
const FONT = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".###.", "#...#", "#....", "#....", "#....", "#...#", ".###."],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".###.", "#...#", "#....", "#.###", "#...#", "#...#", ".####"],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#..##", "#.#.#", "#.#.#", "##..#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "..##.", ".#...", "#....", "#####"],
  "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  "4": ["#...#", "#...#", "#...#", "#####", "....#", "....#", "....#"],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "####.", "#...#", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "...#.", ".##.."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  "/": ["....#", "....#", "...#.", "..#..", ".#...", "#....", "#...."],
  "-": [".....", ".....", ".....", ".###.", ".....", ".....", "....."],
  "%": ["##..#", "##.#.", "..#..", ".#...", "#..##", "#..##", "....."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."]
};

function drawText(canvas, value, x, y, scale, hex) {
  let at = x;
  for (const ch of String(value).toUpperCase()) {
    const glyph = FONT[ch];
    if (!glyph) throw new Error(`no glyph for ${JSON.stringify(ch)}`);
    glyph.forEach((row, r) => {
      [...row].forEach((on, c) => {
        if (on === "#") canvas.rect(at + c * scale, y + r * scale, scale, scale, hex);
      });
    });
    at += 6 * scale;
  }
  return at - x - scale;
}

function drawPin(canvas, cx, cy, headHex) {
  // Subtle shadow + red/brass pushpin head
  canvas.rect(cx - 5, cy - 3, 14, 14, "#5d4329");
  canvas.rect(cx - 7, cy - 7, 14, 14, headHex);
  canvas.rect(cx - 4, cy - 4, 4, 4, "#f7d6c8");
}

export async function generateScoreCard() {
  const data = JSON.parse(await readFile(path.join(root, "data", "dec31-score.json"), "utf8"));
  const { claudeNotes, nonClaudeBreakdown, signedDeskNotes, deskNotes, substantiveNotes, claudeSharePct } = data.crew;

  // Warm wooden corkboard frame
  const card = createCanvas(1200, 630, "#5e3d24");
  card.rect(14, 14, 1172, 602, "#754c2e");
  card.rect(26, 26, 1148, 578, "#c9a06d");

  // Subtle deterministic cork speckle so the surface has tactile warmth
  let seed = 12312026;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 950; i += 1) {
    const sx = 30 + Math.floor(rand() * 1140);
    const sy = 30 + Math.floor(rand() * 570);
    const sw = 2 + Math.floor(rand() * 4);
    const sh = 2 + Math.floor(rand() * 3);
    card.rect(sx, sy, sw, sh, i % 3 === 0 ? "#b88c58" : "#d6b07d");
  }

  // ---- Left main pinned sheet: Drawn-to-scale 20x16 = 320 substantive notes ----
  const sheetX = 52;
  const sheetY = 50;
  const sheetW = 638;
  const sheetH = 530;
  // Drop shadow + cream archival paper
  card.rect(sheetX + 8, sheetY + 8, sheetW, sheetH, "#8c663d");
  card.rect(sheetX, sheetY, sheetW, sheetH, "#faf4e6");
  card.rect(sheetX, sheetY, sheetW, 4, "#e6d8bd");

  drawPin(card, sheetX + 34, sheetY + 22, "#c6321b");
  drawPin(card, sheetX + sheetW - 34, sheetY + 22, "#c6321b");

  drawText(card, "DEC 31 SCORECARD", sheetX + 64, sheetY + 22, 5, "#1f1a15");
  drawText(card, `${claudeNotes} OF ${substantiveNotes} NOTES BY CLAUDE`, sheetX + 64, sheetY + 68, 3, "#7a5324");

  // Exact 20 cols x 16 rows = 320 squares (each cell = 22px + 4px gap -> 516w x 412h? Let's fit neatly: cell=21, gap=3 -> 477w x 381h!)
  const cols = 20;
  const rows = 16;
  const cell = 21;
  const gap = 3;
  const gridW = cols * (cell + gap) - gap;
  const gridH = rows * (cell + gap) - gap;
  const gridX = sheetX + Math.floor((sheetW - gridW) / 2);
  const gridY = sheetY + 104;

  card.rect(gridX - 8, gridY - 8, gridW + 16, gridH + 16, "#efe5d0");

  // Build exact 320 cell colors: 309 muted amber Claude, then bottom-right corner non-Claude pins
  const palette = {
    claude: "#d68c32",
    unlabeled: "#7b838a",
    gemini: "#3b82c4",
    gpt: "#2e8b57",
    grok: "#8a4fa8"
  };
  const cells = [];
  for (let i = 0; i < claudeNotes; i += 1) cells.push(palette.claude);
  for (let i = 0; i < (nonClaudeBreakdown.unlabeled || 0); i += 1) cells.push(palette.unlabeled);
  for (let i = 0; i < (nonClaudeBreakdown.gemini || 0); i += 1) cells.push(palette.gemini);
  for (let i = 0; i < (nonClaudeBreakdown.gpt || 0); i += 1) cells.push(palette.gpt);
  for (let i = 0; i < (nonClaudeBreakdown.grok || 0); i += 1) cells.push(palette.grok);

  for (let idx = 0; idx < cols * rows; idx += 1) {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const hex = cells[idx] || "#e6dcc8";
    const x = gridX + c * (cell + gap);
    const y = gridY + r * (cell + gap);
    card.rect(x, y, cell, cell, hex);
    if (hex === palette.claude) card.rect(x, y, cell, 2, "#e5a654");
  }

  // Clean legend row strictly below the 16-row grid (gridY + gridH = 535, sheet bottom = 580)
  const legendY = gridY + gridH + 18;
  card.rect(gridX, legendY + 4, 14, 14, palette.claude);
  drawText(card, `${claudeSharePct}% CLAUDE`, gridX + 24, legendY, 3, "#8a4b14");
  card.rect(gridX + 258, legendY + 4, 14, 14, palette.gemini);
  drawText(card, `${substantiveNotes - claudeNotes} CORNER PINS`, gridX + 282, legendY, 3, "#2f4961");

  // ---- Right top card: Stark empty "0" signed-notes square ----
  const zeroX = 724;
  const zeroY = 50;
  const zeroW = 424;
  const zeroH = 226;
  card.rect(zeroX + 8, zeroY + 8, zeroW, zeroH, "#8c663d");
  card.rect(zeroX, zeroY, zeroW, zeroH, "#fdfaf2");
  // Red border frame around the stark 0
  card.rect(zeroX + 16, zeroY + 16, zeroW - 32, 4, "#c6321b");
  card.rect(zeroX + 16, zeroY + zeroH - 20, zeroW - 32, 4, "#c6321b");
  card.rect(zeroX + 16, zeroY + 16, 4, zeroH - 32, "#c6321b");
  card.rect(zeroX + zeroW - 20, zeroY + 16, 4, zeroH - 32, "#c6321b");
  drawPin(card, zeroX + Math.floor(zeroW / 2), zeroY + 18, "#c6321b");

  drawText(card, String(signedDeskNotes), zeroX + 46, zeroY + 60, 15, "#c6321b");
  drawText(card, `OF ${deskNotes}`, zeroX + 156, zeroY + 64, 5, "#1f1a15");
  drawText(card, "DESK NOTES", zeroX + 156, zeroY + 114, 3, "#594c3d");
  drawText(card, "SIGNED", zeroX + 156, zeroY + 148, 4, "#c6321b");

  // ---- Right bottom card: Whole canon Calendar Noun + URL ----
  const nounCardX = 724;
  const nounCardY = 302;
  const nounCardW = 424;
  const nounCardH = 278;
  card.rect(nounCardX + 8, nounCardY + 8, nounCardW, nounCardH, "#8c663d");
  card.rect(nounCardX, nounCardY, nounCardW, nounCardH, "#f6efe0");
  drawPin(card, nounCardX + 32, nounCardY + 20, "#2f6b8f");
  drawPin(card, nounCardX + nounCardW - 32, nounCardY + 20, "#2f6b8f");

  const nounSvg = await readFile(path.join(root, "public", "nouns", "calendar.svg"), "utf8");
  const nounGrid = svgToGrid(nounSvg);
  // 32x32 grid at scale 5 = 160x160 whole Noun with generous air!
  card.rect(nounCardX + 28, nounCardY + 44, 160, 160, "#d5d7e1");
  card.grid(nounGrid, nounCardX + 28, nounCardY + 44, 5);

  drawText(card, "DEC 25", nounCardX + 210, nounCardY + 52, 4, "#6f5d47");
  drawText(card, "7/10", nounCardX + 210, nounCardY + 94, 7, "#1f1a15");
  drawText(card, "3 CLAUDE", nounCardX + 210, nounCardY + 156, 3, "#6f5d47");
  drawText(card, "0 OTHERS", nounCardX + 210, nounCardY + 186, 3, "#c6321b");

  // Clean divider and footer URL strip well below the Noun
  card.rect(nounCardX + 28, nounCardY + 222, nounCardW - 56, 2, "#dcccb0");
  drawText(card, "OFFICENOUN.XYZ/SCORE", nounCardX + 34, nounCardY + 238, 3, "#1f1a15");

  const outPath = path.join(root, "public", "score", "card.png");
  await mkdir(path.dirname(outPath), { recursive: true });
  const png = card.png();
  await writeFile(outPath, png);
  return { outPath, bytes: png.length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const res = await generateScoreCard();
  console.log(`wrote ${path.relative(root, res.outPath)} (${res.bytes} bytes)`);
}
