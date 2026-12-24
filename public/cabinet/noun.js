/* the whole 32 by 32, drawn in whole pixels. leaning is each row slid across by a whole number of them */
import { unpack } from "../pets/pets.js";

export const HELPER = { body: "blue sky", head: "index card", glasses: "square black" };
export const MOVERS = [{ body: "rust", head: "cash register", glasses: "square black" }, { body: "gold", head: "duck", glasses: "square red" }];

export function noun(staff, who) {
  const same = (a, b) => a.replace(/[-_]/g, " ") === b.replace(/[-_]/g, " ");
  const g = Array.from({ length: 32 }, () => new Array(32).fill(0));
  for (const [kind, name] of [["bodies", who.body], ["heads", who.head], ["glasses", who.glasses]]) {
    const hit = staff.images[kind].find((x) => same(x[0], name)) || staff.images[kind][0];
    unpack(hit[1], g);
  }
  return g.map((r) => r.map((c) => (c ? "#" + staff.palette[c] : "")));
}
/* x: its middle. y: its feet. size: a whole number of pixels per pixel. lean: pixels of slide at the top */
export function stand(g2, grid, x, y, size, lean = 0, flip = false, dpr = 1) {
  const left = Math.round((x - size * 16) * dpr) / dpr, top = Math.round((y - size * 32) * dpr) / dpr;
  grid.forEach((row, j) => {
    const slip = Math.round(lean * (31 - j) / 31) * size;
    row.forEach((c, i) => { if (c) { g2.fillStyle = c; g2.fillRect(left + (flip ? 31 - i : i) * size + slip, top + j * size, size, size); } });
  });
}
