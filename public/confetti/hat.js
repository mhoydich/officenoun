/* he'd like to graduate. the hat's on a string, and it comes down as the coin fills up.
   pump moves a coin to an ordinary market once about 85 SOL has gone into it. the number's from the office's own lookup, and nothing about you goes with it */
import { noun } from "../returns/art.js";
import { SWEEPER } from "./street.js";
import { COIN, real } from "./coin.js";
export const ASK = (a) => `https://officenoun.pages.dev/coin?address=${a}`, GOAL = 5000, W = 48, H = 78;
export const far = (usd) => (Number.isFinite(usd) ? Math.min(1, Math.max(0, usd / GOAL)) : 0), done = (usd) => usd >= GOAL * .95;
export const told = (usd) => (done(usd) ? "He’s there. The hat’s his to keep." : `$${Math.round(usd).toLocaleString("en-US")} so far, out of about $${GOAL.toLocaleString("en-US")}.`);
export function draw(c, k, z = 5) {
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x * z, y * z, w * z, h * z); }; c.clearRect(0, 0, W * z, H * z); R(0, 0, W, H, "#1a2350"); for (let y = 2; y < 72; y += 6) for (let x = (y / 6) % 2 < 1 ? 0 : 7; x < W; x += 14) R(x, y, 13, 1, "#202b61"); R(0, 72, W, 6, "#5d6280"); R(0, 72, W, 1, "#7d83a3");
  noun(c, SWEEPER, 8 * z, 42 * z, z); const y = Math.round(4 + 33 * k);
  R(24, 0, 1, y, "#fff1d2"); R(17, y + 4, 15, 5, "#a32a1a"); R(17, y + 8, 15, 1, "#7d1e12"); [[18, 13], [12, 25], [6, 37], [12, 25], [18, 13]].forEach(([x, w], j) => R(x, y + j, w, 1, j < 1 ? "#f0715c" : "#d9432e")); R(24, y + 1, 1, 1, "#f2b02b"); R(25, y + 2, 14, 1, "#f2b02b"); R(39, y + 2, 1, 6, "#f2b02b"); R(38, y + 8, 3, 4, "#f2b02b"); R(38, y + 9, 3, 1, "#fff1d2");
}
export async function hat($, ask = fetch) {
  const cv = $("cap"); if (!cv || $("how").hidden || !real(COIN)) return; const c = cv.getContext("2d"); let k = 0, to = 0; cv.width = W * 5; cv.height = H * 5; draw(c, 0);
  const move = () => { k += (to - k) * .08; draw(c, k); if (Math.abs(to - k) > .004) requestAnimationFrame(move); else draw(c, to); };
  const look = async () => { try { const j = await (await ask(ASK(COIN), { signal: AbortSignal.timeout(12000) })).json(), usd = j?.money?.inside_usd; if (!Number.isFinite(usd)) return; $("far").textContent = told(usd); to = far(usd); move(); } catch { /* he'll ask again */ } }; await look(); setInterval(() => { if (!document.hidden) look(); }, 90000);
}
