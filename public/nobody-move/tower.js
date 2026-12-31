/* the building. 1080 across and 1658 down, the same as the print it's standing in */
import { block, box, disc, line, fade, KEY } from "./rooms.js";
export const COLS = [376, 612, 848], ROWS = [716, 932, 1148, 1364], ORDER = ["guard", "kettle", "books", "wave", "plants", "server", "boxes", "board", "cooler", "mop", "sofa", "stove"];
export const WIN = ORDER.map((name, i) => ({ name, c: i % 3, r: i / 3 | 0, x: COLS[i % 3], y: ROWS[i / 3 | 0] }));
export function tower(g) {
  /* a tank, an aerial, and something with a fan in it */
  for (const x of [872, 906, 940]) line(g, [[x, 664], [x + (906 - x) * .1, 606]], 4); block(g, [[866, 548], [946, 548], [950, 612], [862, 612]], "#7b5a43", { k: 2 }); for (let i = 1; i < 6; i++) line(g, [[866 + i * 13.6, 549], [864 + i * 14.4, 611]], 1); line(g, [[865, 566], [947, 566]], 1.8); line(g, [[863, 596], [949, 596]], 1.8); block(g, [[858, 549], [906, 516], [954, 549]], "#59605f", { k: 2 });
  line(g, [[436, 664], [436, 540]], 3); line(g, [[422, 572], [450, 572]], 2); line(g, [[426, 558], [446, 558]], 2); box(g, 640, 616, 92, 48, "#5c6566", { k: 2 }); for (let i = 0; i < 5; i++) line(g, [[650, 626 + i * 7], [722, 626 + i * 7]], 1.2);
  /* the wall, with a bit of its side showing */
  const w = g.createLinearGradient(344, 0, 1080, 0); w.addColorStop(0, "#4b5559"); w.addColorStop(1, "#343d42"); block(g, [[332, 676], [350, 664], [350, 1700], [332, 1700]], "#262e32", { k: 2 }); box(g, 350, 664, 760, 1040, w, { k: 2.2, w: 1 }); box(g, 326, 646, 790, 22, "#6b7371", { k: 2.2, w: .8 }); line(g, [[330, 658], [1080, 658]], 1.2);
  for (const y of ROWS) { box(g, 352, y + 188, 758, 12, "#5a6467", { k: 1.4 }); line(g, [[352, y - 9], [1080, y - 9]], 1, "#2a3236"); } for (const x of [596, 832, 1066]) box(g, x - 4, 668, 8, 1000, "#424c50", { k: 1.1 });
  /* the sign */
  line(g, [[350, 716], [304, 716]], 3.4); line(g, [[350, 902], [304, 902]], 3.4); box(g, 296, 704, 36, 212, "#d86c4b", { k: 2.2, w: .8 }); box(g, 300, 708, 28, 204, null, { k: 1 }); g.fillStyle = "#1f1b1c"; g.font = "700 31px Jost, sans-serif"; g.textAlign = "center"; [..."OFFICE"].forEach((c, i) => g.fillText(c, 314, 741 + i * 33)); g.textAlign = "left";
  /* the holes, and what's round them */
  for (const { x, y } of WIN) { box(g, x - 7, y - 7, 218, 186, "#1d2529", { k: 1.6 }); g.save(); g.globalCompositeOperation = "destination-out"; g.fillRect(x, y, 204, 172); g.restore(); box(g, x - 11, y + 174, 226, 9, "#7b8582", { k: 1.6 }); }
  /* a door down there somewhere */
  box(g, 612, 1590, 204, 90, "#1d2529", { k: 2 }); line(g, [[714, 1590], [714, 1670]], 2);
}
