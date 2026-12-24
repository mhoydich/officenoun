/* the picture to save, 1080 by 1350: the map as it is now, the headline, and where you've got to. whole numbers for every square and Noun */
import * as R from "./rules.js";
import { noun } from "../returns/art.js";

const C = { sea: "#0b1533", navy: "#13204d", off: "#33488f", on: "#ffb81f", new: "#ffeecb", sky: "#8fb4ff", mint: "#79d3bd" };
const font = (z, w = 700) => `${w} ${z}px Jost, Futura, "Noto Sans CJK SC", sans-serif`;
const wrap = (ctx, text, width) => {
  const out = [""];
  for (const [bit] of String(text).matchAll(/[\u2e80-\u9fff\uff00-\uffef]|[^\s\u2e80-\u9fff\uff00-\uffef]+\s*|\s+/g)) {
    if (out[out.length - 1] && ctx.measureText(out[out.length - 1] + bit.trimEnd()).width > width && !/^[。，、！？]/.test(bit)) out.push("");
    out[out.length - 1] += bit;
    while (ctx.measureText(out[out.length - 1].trimEnd()).width > width) { const c = [...out[out.length - 1]]; let i = c.length - 1; while (i > 1 && ctx.measureText(c.slice(0, i).join("")).width > width) i--; out[out.length - 1] = c.slice(0, i).join(""); out.push(c.slice(i).join("")); }
  }
  return out.map((s) => s.trim()).filter(Boolean);
};
export function picture(canvas, { world, cells, t, title1, title2, big, nobody, beside, who, under }) {
  canvas.width = 1080; canvas.height = 1350;
  const ctx = canvas.getContext("2d"), u = 4, x0 = 60, y0 = 470, state = R.now(t, world);
  ctx.fillStyle = C.sea; ctx.fillRect(0, 0, 1080, 1350);
  const fit = (text, most, width) => { let z = most; for (; z > 24; z -= 2) { ctx.font = font(z); if (ctx.measureText(text).width <= width) break; } return z; };
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  const size = Math.min(fit(title1, 236, 972), fit(title2, 236, 972));
  ctx.font = font(size); ctx.fillStyle = C.new; ctx.fillText(title1, 54, 212); ctx.fillStyle = C.on; ctx.fillText(title2, 54, 412);
  cells.forEach((row, y) => row.forEach((z, x) => { if (z < 0) return; ctx.fillStyle = z === state.happened - 1 ? C.new : z < state.happened - 1 ? C.on : C.off; ctx.fillRect(x0 + x * u, y0 + y * u, 3, 3); }));
  /* whoever's picture it is stands by their own spot */
  const sx = x0 + who.spot.column * u, sy = y0 + who.spot.row * u, z = 3, left = sx - 96 - 8 >= 8 ? sx - 96 - 8 : sx + 14;
  if (who.mine) { ctx.fillStyle = C.sea; ctx.fillRect(sx - 8, sy - 8, 20, 20); ctx.fillStyle = C.mint; ctx.fillRect(sx - 4, sy - 4, 12, 12); }
  noun(ctx, who.noun, left, Math.max(440, sy - 64), z);
  if (under.note !== undefined) {
    ctx.fillStyle = C.on; ctx.font = font(fit(under.head, 170, 972)); ctx.fillText(under.head, 54, 1010);
    ctx.fillStyle = C.new; ctx.font = font(52, 500);
    wrap(ctx, under.note, 972).slice(0, 3).forEach((s, i) => ctx.fillText(s, 54, 1092 + i * 62));
  } else {
    ctx.fillStyle = nobody ? C.sky : C.on; const n = fit(big, 186, 972); ctx.font = font(n); ctx.fillText(big, 54, 1040);
    const after = 54 + ctx.measureText(big).width + 34, room = 1040 - after;
    ctx.fillStyle = C.new; ctx.font = font(36, 500);
    let y = 1100;
    if (beside && room >= 320) { const rows = wrap(ctx, beside, room).slice(0, 4); rows.forEach((s, i) => ctx.fillText(s, after, 1040 - (rows.length - 1 - i) * 44)); }
    else if (beside) { wrap(ctx, beside, 972).slice(0, 2).forEach((s) => { ctx.fillText(s, 54, y); y += 44; }); }
    if (under.head) { ctx.fillStyle = who.mine ? C.mint : C.sky; ctx.font = font(fit(under.head, 56, 972)); ctx.fillText(under.head, 54, Math.max(1190, y + 24)); }
  }
  ctx.fillStyle = C.navy; ctx.fillRect(0, 1240, 1080, 110);
  ctx.fillStyle = C.new; ctx.font = font(40); ctx.fillText("@officenoun", 54, 1310); ctx.textAlign = "right"; ctx.font = font(40, 500); ctx.fillText("officenoun.xyz/2027", 1026, 1310);
}
