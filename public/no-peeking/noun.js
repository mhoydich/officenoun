// Whole Nouns from the official CC0 parts: flat for the pickers, and with some depth for the desk.

export const ORDER = ['body', 'accessory', 'head', 'glasses'];
const DEEP = { body: 4, accessory: 4.15, head: 6.5, glasses: 7.6 };
const CARD = [[0, 9, 21, 14, 11], [2, 8, 4, 16, 17]]; // the stand-in: a plain body and a plain head, so a part is always seen on somebody
const PAPER = ['#d9cfb8', '#ebe3d0'];

export class Parts {
  constructor(data) {
    this.palette = data.palette.map((h) => [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0]);
    this.list = {}; this.code = {}; this.rle = {};
    for (const k of ORDER) {
      this.rle[k] = new Map(data[k].map(([n, h]) => [n, h])); this.list[k] = data[k].map(([n]) => n);
      this.code[k] = new Map(this.list[k].map((n) => [mark(n), n]));
    }
  }
  /** Calls back with (x, y, color index) for every colored square of one part. y counts down from the top. */
  each(kind, name, tell) {
    const h = this.rle[kind].get(name); if (!h) return;
    const b = h.slice(2).match(/../g).map((x) => parseInt(x, 16)), top = b[1], right = b[2], left = b[4]; let x = left, y = top;
    for (let i = 5; i < b.length; i += 2) for (let n = b[i], c = b[i + 1]; n > 0; n -= 1) { if (c) tell(x, y, c); x += 1; if (x >= right) { x = left; y += 1; } }
  }
  /** 32 rows of 32: which color, and which part it came from. With `paper`, whatever nobody's picked is a blank cut from card. */
  grid(picks, paper = false) {
    const color = Array.from({ length: 32 }, () => new Array(32).fill(0)), from = Array.from({ length: 32 }, () => new Array(32).fill(-1));
    if (paper) for (const [i, x, y, w, h] of CARD) if (!picks[ORDER[i]]) for (let r = y; r < y + h; r += 1) for (let c = x; c < x + w; c += 1) { color[r][c] = -1; from[r][c] = i; }
    ORDER.forEach((k, i) => { if (picks[k]) this.each(k, picks[k], (x, y, c) => { if (y < 32 && x < 32) { color[y][x] = c; from[y][x] = i; } }); });
    return { color, from };
  }
  paint(ctx, picks, px, { x = 0, y = 0, paper = false } = {}) {
    const { color, from } = this.grid(picks, paper);
    for (let r = 0; r < 32; r += 1) for (let c = 0; c < 32; c += 1) if (from[r][c] >= 0) { ctx.fillStyle = color[r][c] < 0 ? (from[r][c] ? PAPER[1] : PAPER[0]) : `rgb(${this.palette[color[r][c]]})`; ctx.fillRect(x + c * px, y + r * px, px, px); }
  }
  depths(picks) { const { from } = this.grid(picks); return from.map((r) => r.map((i) => (i < 0 ? 0 : DEEP[ORDER[i]]))); }
}

/** Four letters for a name, so a link keeps working when parts are added or moved around. */
export function mark(name) { let h = 2166136261; for (let i = 0; i < name.length; i += 1) { h ^= name.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1679616).toString(36).padStart(4, '0'); }

/** Squares with depth. Returns flat arrays: corners, colors and which way each side faces. */
export function solidShape(parts, picks, { paper = false } = {}) {
  const { color, from } = parts.grid(picks, paper), pos = [], col = [], nor = [];
  const deep = (r, x) => (r < 0 || r > 31 || x < 0 || x > 31 || from[r][x] < 0 ? 0 : DEEP[ORDER[from[r][x]]]);
  const lin = (v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  const quad = (A, B, C, D, n, c) => { for (const v of [A, B, C, A, C, D]) { pos.push(...v); nor.push(...n); col.push(...c); } };
  for (let r = 0; r < 32; r += 1) for (let x = 0; x < 32; x += 1) {
    const d = deep(r, x); if (!d) continue;
    const c = (color[r][x] < 0 ? (from[r][x] ? [235, 227, 208] : [217, 207, 184]) : parts.palette[color[r][x]]).map(lin), X = x - 16, Y = 31 - r, b = from[r][x] === 3 ? -6.5 : from[r][x] === 1 ? -4 : -d; // glasses and what's on the front don't show from behind
    quad([X, Y, d], [X + 1, Y, d], [X + 1, Y + 1, d], [X, Y + 1, d], [0, 0, 1], c);
    quad([X + 1, Y, b], [X, Y, b], [X, Y + 1, b], [X + 1, Y + 1, b], [0, 0, -1], c);
    const side = (e, make, n) => { if (e >= d) return; make(Math.max(e, -99), n); };
    side(deep(r, x - 1), (e) => { quad([X, Y, e || b], [X, Y, d], [X, Y + 1, d], [X, Y + 1, e || b], [-1, 0, 0], c); });
    side(deep(r, x + 1), (e) => { quad([X + 1, Y, d], [X + 1, Y, e || b], [X + 1, Y + 1, e || b], [X + 1, Y + 1, d], [1, 0, 0], c); });
    side(deep(r - 1, x), (e) => { quad([X, Y + 1, d], [X + 1, Y + 1, d], [X + 1, Y + 1, e || b], [X, Y + 1, e || b], [0, 1, 0], c); });
    side(deep(r + 1, x), (e) => { quad([X, Y, e || b], [X + 1, Y, e || b], [X + 1, Y, d], [X, Y, d], [0, -1, 0], c); });
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), col: new Float32Array(col) };
}
