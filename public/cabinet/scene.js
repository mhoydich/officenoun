/* one whole picture for one moment: wall, floor, cabinet, the Nouns, paper, what's said */
import { cabinet, C, WIDE_W, HIGH } from "./draw.js";
import { FALL, SAY, UP, STOOD, DONE } from "./motion.js";
import { TIP } from "./rules.js";
import { stand } from "./noun.js";

const ONES = "no one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(" ");
export const said = (n) => `that's ${ONES[n]}. ${ONES[n - 1]}'s the most it'll take.`;
const rnd = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

/* where everything goes on a canvas W by H. upright: the helper's underneath. wide: beside */
export function layout(W, H, dpr = 1) {
  const up = W < H * .95;
  const above = HIGH + .5, below = up ? 2.35 : .95;
  const s = Math.min((W - 8) / (WIDE_W + (up ? .62 : 4.2)), (H - 8) / (above + below));
  const slack = H - s * (above + below);
  const view = { cx: W / 2 + (up ? 0 : s * .7), s, floor: slack / 2 + s * above };
  /* a whole number of the screen's own pixels to each of the noun's, so they stay square */
  const px = Math.max(1, Math.floor(s * (up ? 1.65 : 2) / 32 * dpr)) / dpr;
  const helper = up ? { x: view.cx - s * (WIDE_W / 2) + px * 18, y: view.floor + s * 2.22, size: px }
    : { x: view.cx - s * (WIDE_W / 2 + .5) - px * 16, y: view.floor + s * .35, size: px };
  return { up, view, helper };
}

export function scene(g, W, H, state, people, opts = {}) {
  const dpr = opts.dpr || 1, L = layout(W, H, dpr), { view } = L, { s, floor, cx } = view, t = state.t, fall = state.fall;
  g.fillStyle = C.wall; g.fillRect(0, 0, W, H);
  g.fillStyle = C.floor; g.fillRect(0, floor - .34 * s, W, H - floor + .34 * s);
  g.fillStyle = C.skirting; g.fillRect(0, floor - .34 * s - 3, W, 4);
  const u = fall ? t - fall.t0 : 0;
  const drawn = opts.still && fall ? { ...state, lean: 0, fall: null } : state;
  cabinet(g, view, drawn, opts);
  if (people) {
    /* the helper leans the other way */
    const slip = opts.still ? 0 : -Math.round(Math.min(1, Math.abs(state.lean) / TIP) * 7);
    stand(g, people.helper, L.helper.x, L.helper.y, L.helper.size, fall && u < UP ? -7 : slip, false, dpr);
    if (fall && !opts.still && u > UP - 1.1 && u < DONE) {
      /* two come in from the right, stand it up, and go back. never past the first noun */
      const come = Math.min(1, (u - (UP - 1.1)) / 1.1), go = Math.max(0, (u - STOOD - .2) / .9), size = L.helper.size;
      const push = u > UP && u < STOOD ? 6 : 0, hop = (come < 1 || go > 0) && Math.floor(u * 9) % 2 ? size * 2 : 0;
      for (const [i, side] of [-1, 1].entries()) {
        const x = cx + side * (WIDE_W / 2 * s * .72) + W * (1 - come * (2 - come) + go * go);
        stand(g, people.movers[i], x, floor + s * .95 - hop, size, -side * push, side > 0 && push > 0, dpr);
      }
    }
  }
  if (fall && !opts.still && u > FALL && u < UP + .6) paper(g, view, W, u - FALL);
  if (fall && u > SAY && u < DONE - .2) {
    const size = Math.max(18, Math.min(34, W / 18));
    g.font = `700 ${size}px Jost, Futura, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    const [a, b] = said(fall.count).split(/(?<=\.) /);
    const y = floor - s * HIGH * .62, w = Math.max(g.measureText(a).width, g.measureText(b).width) + size * 1.6;
    g.fillStyle = C.paper; g.fillRect(W / 2 - w / 2, y - size * 1.7, w, size * 3.4);
    g.fillStyle = C.ink; g.fillText(a, W / 2, y - size * .65); g.fillText(b, W / 2, y + size * .7);
  }
  return L;
}

/* sheets go up, turn over and come down */
function paper(g, view, W, u) {
  const { s, floor, cx } = view;
  for (let i = 0; i < 46; i++) {
    const vx = (rnd(i) - .5) * 3.4, vy = 2.5 + rnd(i + 50) * 5, x = cx + (rnd(i + 9) - .5) * s * 3 + vx * s * Math.min(u, 1.8);
    const rise = vy * (1 - Math.exp(-u * 2.2)) / 2.2 - Math.max(0, u - .5) * (.55 + rnd(i + 3) * .8);
    const y = Math.min(floor + s * (.1 + rnd(i + 7) * .9), floor - s * .5 - rise * s);
    const turn = Math.sin(u * (3 + rnd(i + 2) * 5) + i), w = s * .24, h = s * .32;
    g.save(); g.translate(x + Math.sin(u * 2 + i) * s * .15, y); g.rotate(turn * .8);
    g.fillStyle = i % 7 === 3 ? C.folder : C.paper; g.fillRect(-w / 2, -h / 2 * Math.abs(Math.cos(turn * 2)) - 1, w, h * Math.abs(Math.cos(turn * 2)) + 2);
    g.restore();
  }
}
