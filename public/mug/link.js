/* a drawing is only where the mug went, so the whole thing fits in a link: seven letters each time it's put down */
const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", TAU = Math.PI * 2, SIZES = [62, 105, 150];
export const MOST = 40;
const near = (r) => SIZES.reduce((b, s, i) => (Math.abs(s - r) < Math.abs(SIZES[b] - r) ? i : b), 0), hold = (v, a, b) => Math.min(b, Math.max(a, Math.round(v)));
export function pack(list) {
  return "a" + list.slice(0, MOST).map((s) => {
    const kind = s.kind === "spill" ? 3 : near(s.r), size = s.kind === "spill" ? hold((s.r - 8) / 3.6, 0, 15) : 0, lean = s.tilt === null || s.tilt === undefined ? 0 : 1 + ((Math.round(s.tilt / TAU * 15) % 15) + 15) % 15, seed = hold(s.seed, 0, 1023);
    let n = 0n; for (const [v, bits] of [[kind, 2n], [hold(s.x, 0, 1023), 10n], [hold(s.y, 0, 2047), 11n], [lean, 4n], [size, 4n], [seed, 10n]]) n = (n << bits) | BigInt(v);
    let o = ""; for (let i = 6; i >= 0; i--) o += ABC[Number((n >> BigInt(i * 6)) & 63n)]; return o;
  }).join("");
}
export function unpack(text) {
  if (!/^a([\w-]{7})*$/.test(text || "")) return null; const out = [];
  for (let i = 1; i < text.length && out.length < MOST; i += 7) {
    let n = 0n; for (const c of text.slice(i, i + 7)) n = (n << 6n) | BigInt(ABC.indexOf(c)); const take = (bits) => { const v = Number(n & ((1n << BigInt(bits)) - 1n)); n >>= BigInt(bits); return v; };
    const seed = take(10), size = take(4), lean = take(4), y = take(11), x = take(10), kind = take(2); if (x > 899 || y > 1124) return null;
    out.push(kind === 3 ? { kind: "spill", x, y, r: 8 + size * 3.6, tilt: null, seed } : { kind: "ring", x, y, r: SIZES[kind], tilt: lean ? (lean - 1) / 15 * TAU : null, seed });
  }
  return out.length ? out : null;
}
