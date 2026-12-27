/* writes the live numbers on a finished film · CC0
   the panel's part of the picture is plain pixels inside ordinary h.264, always the same number of bytes, so the film,
   the sound and the wrapping are made once and only those bytes change. nothing gets encoded here. */
export const W = 640, H = 336;
/* text colours, in video numbers */
export const INK = { cream: [221, 98, 137], sun: [178, 41, 172], soft: [200, 144, 120], blue: [165, 174, 104], mint: [180, 121, 86], coral: [139, 82, 203], navy: [44, 149, 120] };

export function letters(buf) {
  const n = new DataView(buf).getUint32(0, true); return { sets: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), alpha: new Uint8Array(buf, 4 + n) };
}
/* a panel is brightness, then two colours at half the size, the way video keeps them */
export const sheet = (blank) => { const b = blank.slice(); return { y: b.subarray(0, W * H), u: b.subarray(W * H, W * H * 5 / 4), v: b.subarray(W * H * 5 / 4) }; };
export const wide = (L, set, s) => { let x = 0; for (const c of s) x += (L.sets[set][c] || L.sets[set][" "] || [0])[0]; return x; };
/* x is the left edge, or the right one if right is true. y is the line the letters stand on. the ground under them is navy */
export function write(P, L, set, s, x, y, ink, right = false) {
  const g = L.sets[set], [Y, U, V] = INK[ink], [y0, u0, v0] = INK.navy; let at = right ? x - wide(L, set, s) : x;
  for (const c of s) {
    const q = g[c] || g[" "]; if (!q) continue; const [adv, gx, gy, w, h, o] = q, X = Math.round(at) + gx, T = y + gy;
    for (let j = 0; j < h; j++) {
      const row = T + j; if (row < 0 || row >= H) continue; let i = o + j * w, d = row * W + X, k = (row >> 1) * (W / 2);
      for (let e = 0; e < w; e++, i++, d++) {
        const a = L.alpha[i], col = X + e; if (!a || col < 0 || col >= W) continue;
        P.y[d] += ((Y - P.y[d]) * a / 255) | 0; const n = k + (col >> 1); P.u[n] += Math.round((U - u0) * a / 1020); P.v[n] += Math.round((V - v0) * a / 1020);
      }
    }
    at += adv;
  }
}
/* the panel's pixels in the order the film wants them: sixteen by sixteen of brightness, then eight by eight of each colour */
export function inOrder({ y, u, v }) {
  const out = new Uint8Array(W * H * 3 / 2), C = W / 2; let o = 0;
  for (let r = 0; r < H / 16; r++) for (let m = 0; m < W / 16; m++) {
    let p = r * 16 * W + m * 16; for (let j = 0; j < 16; j++, p += W, o += 16) for (let i = 0; i < 16; i++) out[o + i] = y[p + i];
    const c = r * 8 * C + m * 8; p = c; for (let j = 0; j < 8; j++, p += C, o += 8) for (let i = 0; i < 8; i++) out[o + i] = u[p + i];
    p = c; for (let j = 0; j < 8; j++, p += C, o += 8) for (let i = 0; i < 8; i++) out[o + i] = v[p + i];
  }
  return out;
}
/* spots: where in one finished piece the panel's bytes are. first how many runs, then where each starts and how long it is */
export function put(piece, spots, panels) {
  const d = new DataView(spots), n = d.getUint32(0, true), size = W * H * 3 / 2; let k = 0, i = 0;
  for (let r = 0, o = 4; r < n; r++, o += 6) {
    let at = d.getUint32(o, true), len = d.getUint16(o + 4, true);
    while (len) { const p = panels[Math.min(k, panels.length - 1)], take = Math.min(len, size - i); piece.set(p.subarray(i, i + take), at); at += take; len -= take; i += take; if (i === size) { i = 0; k++; } }
  }
  if (i || k < 1) throw new Error("the panel doesn't fit this piece"); return piece;
}
const money = (n) => !Number.isFinite(n) ? "-" : n >= 1e6 ? "$" + (n / 1e6).toFixed(2) + "M" : n >= 1e5 ? "$" + Math.round(n / 1000) + "K" : n >= 1e4 ? "$" + (n / 1000).toFixed(1) + "K" : "$" + Math.round(n).toLocaleString("en-US");
const cents = (n) => "$" + (n >= 1000 ? Math.round(n).toLocaleString("en-US") : n.toFixed(2)), price = (n) => "$" + n.toFixed(Math.min(12, Math.floor(-Math.log10(n)) + 3));
const clock = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", minute: "2-digit", second: "2-digit" });
export const ago = (s) => (s < 60 ? "just now" : s < 3600 ? Math.floor(s / 60) + " min ago" : s < 86400 ? Math.floor(s / 3600) + (s < 7200 ? " hour ago" : " hours ago") : "a while ago");
/* the numbers panel, at one moment */
export function numbers(blank, L, s, now) {
  const P = sheet(blank); if (!s) { write(P, L, "bold", clock.format(now * 1000).toLowerCase(), 616, 76, "cream", true); write(P, L, "bold", "the numbers are running late.", 24, 132, "sun"); write(P, L, "text", "they'll be back in a minute.", 24, 166, "soft"); return inOrder(P); } write(P, L, "price", price(s.price), 22, 160, "sun"); write(P, L, "bold", clock.format(now * 1000).toLowerCase(), 616, 76, "cream", true);
  write(P, L, "stat", money(s.cap), 24, 241, "cream"); write(P, L, "stat", money(s.pool), 184, 241, "cream"); write(P, L, "stat", money(s.day), 372, 241, "cream");
  const day = (s.change > 0 ? "+" : "") + s.change.toFixed(Math.abs(s.change) < 100 ? 1 : 0) + "%"; write(P, L, "stat", day, Math.min(520, 618 - wide(L, "stat", day)), 241, s.change > 0 ? "mint" : s.change < 0 ? "coral" : "cream");
  if (!s.trades.length && s.hour) { /* nobody would read us the trades, so the last hour added up */
    [["bought", s.hour.in, s.hour.buys, "mint"], ["sold", s.hour.out, s.hour.sells, "coral"]].forEach(([w, usd, n, ink], i) => { const y = 288 + i * 33, a = w + (usd ? " " + cents(usd) : ""); write(P, L, "bold", a, 24, y, n ? ink : "soft"); write(P, L, "text", (n === 1 ? "1 trade" : n + " trades") + " in the last hour", 24 + wide(L, "bold", a) + 12, y, "soft"); });
  }
  s.trades.slice(0, 4).forEach((t, i) => { const x = i % 2 ? 330 : 24, y = 288 + (i >> 1) * 33, w = t.in ? "bought " : "sold "; write(P, L, "bold", w + cents(t.usd), x, y, t.in ? "mint" : "coral"); write(P, L, "text", ago(now - t.at), x + wide(L, "bold", w + cents(t.usd)) + 12, y, "soft"); });
  return inOrder(P);
}
/* the other one: what you'd get */
export function sold(blank, L, s, now) {
  const P = sheet(blank); write(P, L, "bold", clock.format(now * 1000).toLowerCase(), 616, 76, "cream", true);
  s.sell.forEach((v, i) => write(P, L, "mid", cents(v), 616, [150, 210, 270][i], "sun", true)); return inOrder(P);
}
