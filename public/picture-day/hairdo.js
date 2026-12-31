/* somebody's hairdo, small enough to go in a link. what's in the link never reaches us */
import { SITTERS } from "./sitters.js";
import { curve, walk } from "./comb.js";
export const NAME = 14, PULLS = 24, STEP = 26, LONG = 120;
export const clean = (s, n) => [...String(s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, " ").replace(/\s+/g, " ").trim()].slice(0, n).join("").trim();
const b64 = (u) => btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
/* where a pull of the comb starts takes two bytes. after that it's one byte every 26 pixels: which way next */
export function seal({ who, by = "", pulls = [] }) {
  const w = SITTERS.findIndex((s) => s.id === who), name = new TextEncoder().encode(clean(by, NAME)), P = pulls.filter((p) => p.length > 1).slice(-PULLS), out = [1, Math.max(0, w), name.length, ...name, P.length];
  for (const p of P) { const l = walk(p), n = Math.max(1, Math.min(LONG, Math.round(l.d / STEP))); let x = Math.max(0, Math.min(255, Math.round(p[0][0] / 800 * 255))), y = Math.max(0, Math.min(255, Math.round(p[0][1] / 1000 * 255))); out.push(x, y, n); x *= 800 / 255; y *= 1000 / 255; for (let i = 1; i <= n; i++) { const q = l.at(l.d * i / n), t = Math.round((Math.atan2(q[1] - y, q[0] - x) + 2 * Math.PI) / (2 * Math.PI) * 256) & 255; out.push(t); x += STEP * Math.cos(t / 128 * Math.PI); y += STEP * Math.sin(t / 128 * Math.PI); } }
  return b64(out);
}
export function unseal(q) {
  if (!/^[\w-]{6,5000}$/.test(q || "")) return null;
  try {
    const u = Uint8Array.from(atob(q.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)); let i = 0; if (u[i++] !== 1) return null; const s = SITTERS[u[i++]], k = u[i++]; if (!s || i + k > u.length) return null; const by = clean(new TextDecoder("utf-8", { fatal: true }).decode(u.subarray(i, i + k)), NAME); i += k; const n = u[i++]; if (!(n > 0 && n <= PULLS)) return null; const pulls = [];
    for (let j = 0; j < n; j++) { let x = u[i++] / 255 * 800, y = u[i++] / 255 * 1000; const c = u[i++]; if (!(c > 0 && c <= LONG) || i + c > u.length) return null; const p = [[x, y]]; for (let h = 0; h < c; h++) { const t = u[i++] / 128 * Math.PI; x += STEP * Math.cos(t); y += STEP * Math.sin(t); p.push([x, y]); } pulls.push(p); }
    return i === u.length ? { who: s.id, by, pulls } : null;
  } catch { return null; }
}
export const smooth = (p) => walk(curve(p, 6));
