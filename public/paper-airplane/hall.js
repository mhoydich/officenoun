/* drawing in the hall */
import { noun } from "../chairs/room.js";
import { paper, pose } from "./fold.js";
import { at, along, seen } from "./way.js";
export const YELLOW = { white: [255, 219, 92], dark: [176, 104, 16] };
export function fly(c, K, t, tex, long = .95) { const p = along(K, t), q = along(K, t + .03), o = along(K, t - .03), v1 = along(K, t + .2).map((a, i) => a - p[i]), v0 = p.map((a, i) => a - along(K, t - .2)[i]), turn = (Math.atan2(v1[0], -v1[2]) - Math.atan2(v0[0], -v0[2]) + Math.PI * 3) % (2 * Math.PI) - Math.PI, [x, y, s] = at(...p), k = s * long * (1 + p[2] / 26) / 11, V = seen(p, q.map((a, i) => a - o[i]), Math.max(-.9, Math.min(.9, turn * 1.3))); paper(c, tex, { p: pose(5), V, x: x - V[0][1] * 5.5 * k, y: y - V[1][1] * 5.5 * k, k, ...YELLOW }); return [x, y, k * 11]; }
/* somebody, standing in it */
export function person(c, who, x, z, { hop = 0, left = false, big = 1 } = {}) { const [px, py, s] = at(x, 0, z), k = s * big / 32; c.fillStyle = "rgba(12,10,20,.28)"; c.beginPath(); c.ellipse(px, py, k * 13, k * 2.6, 0, 0, 7); c.fill(); noun(c, who, px, py + k * .4 - hop * k, k, left); }
