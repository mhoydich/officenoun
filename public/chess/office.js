// how the office plays. it's ours, it's small, and it thinks for a second or two at most.
import { Chess } from "./rules.js";
const WORTH = { p: 100, n: 310, b: 325, r: 500, q: 930, k: 0 };
// where a piece likes to stand, from white's side, top row first
const LIKES = {
  p: [0,0,0,0,0,0,0,0, 60,60,60,60,60,60,60,60, 14,16,24,32,32,24,16,14, 6,8,14,27,27,14,8,6, 0,2,8,24,24,4,2,0, 4,-3,-6,2,2,-10,-3,4, 4,8,8,-22,-22,10,8,4, 0,0,0,0,0,0,0,0],
  n: [-50,-38,-30,-30,-30,-30,-38,-50, -38,-18,0,0,0,0,-18,-38, -30,2,12,16,16,12,2,-30, -30,6,16,21,21,16,6,-30, -30,2,16,20,20,16,2,-30, -30,6,12,14,14,12,6,-30, -38,-18,0,6,6,0,-18,-38, -50,-34,-30,-30,-30,-30,-34,-50],
  b: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,6,10,10,6,0,-10, -10,6,6,10,10,6,6,-10, -10,0,12,10,10,12,0,-10, -10,10,10,10,10,10,10,-10, -10,8,0,2,2,0,8,-10, -20,-10,-12,-10,-10,-12,-10,-20],
  r: [0,0,0,0,0,0,0,0, 8,12,12,12,12,12,12,8, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,4,8,8,6,0,0],
  q: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
  k: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 16,16,-4,-8,-8,-4,16,16, 18,34,12,0,0,8,36,20],
};
const LATE = [-50,-30,-20,-10,-10,-20,-30,-50, -30,-10,0,10,10,0,-10,-30, -20,0,20,30,30,20,0,-20, -10,10,30,40,40,30,10,-10, -10,10,30,40,40,30,10,-10, -20,0,20,30,30,20,0,-20, -30,-15,0,0,0,0,-15,-30, -50,-30,-20,-20,-20,-20,-30,-50];
export const MATE = 100000;
/** How good it looks for whoever's turn it is. */
export function look(game) {
  let sum = 0, big = 0; const kings = [];
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    const p = game._board[r * 16 + f]; if (!p) continue; const white = p.color === "w", at = white ? r * 8 + f : (7 - r) * 8 + f;
    if (p.type === "k") { kings.push([white, at]); continue; }
    if (p.type !== "p") big += WORTH[p.type]; sum += (white ? 1 : -1) * (WORTH[p.type] + LIKES[p.type][at]);
  }
  for (const [white, at] of kings) sum += (white ? 1 : -1) * (big < 2600 ? LATE : LIKES.k)[at];
  return game.turn() === "w" ? sum : -sum;
}
const order = (moves, first) => { const v = (m) => (first && m.from === first.from && m.to === first.to ? 1e6 : 0) + (m.captured ? 10 * WORTH[m.captured] - WORTH[m.piece] + 5000 : 0) + (m.promotion ? WORTH[m.promotion] : 0); return moves.map((m) => [v(m), m]).sort((a, b) => b[0] - a[0]).map((x) => x[1]); };
class Late extends Error {}
export const HOW = { monday: { deep: 1, slip: 0.45, ms: 400 }, wednesday: { deep: 2, slip: 0.08, ms: 1200 }, friday: { deep: 6, slip: 0, ms: 2600 } };
/** The office's move, as "e7e5". `luck` gives numbers from 0 to 1. */
export function think(fen, day = "wednesday", luck = Math.random, clock = () => Date.now()) {
  const game = new Chess(fen), how = HOW[day] || HOW.wednesday, all = game._moves(); if (!all.length) return null;
  const until = clock() + how.ms; let seen = 0;
  const quiet = (a, b, d) => { if ((++seen & 511) === 0 && clock() > until) throw new Late(); const now = look(game); if (now >= b) return b; if (now > a) a = now; if (d <= 0) return a;
    for (const m of order(game._moves().filter((x) => x.captured || x.promotion === "q"))) { game._makeMove(m); let v; try { v = -quiet(-b, -a, d - 1); } finally { game._undoMove(); } if (v >= b) return b; if (v > a) a = v; } return a; };
  const deep = (d, a, b, ply) => { if ((++seen & 511) === 0 && clock() > until) throw new Late(); if (d <= 0) return quiet(a, b, day === "monday" ? 0 : 5);
    const ms = game._moves(); if (!ms.length) return game.inCheck() ? -MATE + ply : 0;
    for (const m of order(ms)) { game._makeMove(m); let v; try { v = -deep(d - 1, -b, -a, ply + 1); } finally { game._undoMove(); } if (v >= b) return b; if (v > a) a = v; } return a; };
  let best = order(all)[0], scored = null;
  for (let d = 1; d <= how.deep; d++) {
    const now = []; let a = -Infinity;
    try { for (const m of order(all, best)) { game._makeMove(m); let v; try { v = game._positionCount && game.isThreefoldRepetition() ? 0 : -deep(d - 1, -Infinity, d > 2 ? -a + 12 : Infinity, 1); } finally { game._undoMove(); } now.push([v, m]); if (v > a) { a = v; } } } catch (e) { if (!(e instanceof Late)) throw e; break; }
    now.sort((x, y) => y[0] - x[0]); scored = now; best = now[0][1]; if (now[0][0] > MATE - 50) break;
  }
  if (scored) { const top = scored[0][0], near = scored.filter(([v]) => v >= top - (how.slip && luck() < how.slip ? (day === "monday" ? 160 : 60) : 8)); best = near[Math.floor(luck() * near.length)][1]; }
  const sq = (i) => "abcdefgh"[i & 15] + (8 - (i >> 4)); return sq(best.from) + sq(best.to) + (best.promotion || "");
}
if (typeof self !== "undefined" && typeof window === "undefined" && typeof self.postMessage === "function") self.onmessage = (e) => self.postMessage({ n: e.data.n, move: think(e.data.fen, e.data.day) });
