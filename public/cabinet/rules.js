/* the cabinet: the sums. pure, nothing here touches the page.

   twenty drawers, four across and five up. drawer 0 is top left, 19 is bottom right.
   lengths are in drawer-widths, weights in drawers.

   WHEN IT GOES OVER. it's standing on carpet, and the carpet is a spring. lean it forward by an angle a
   and it pushes back with STIFF x a. each open drawer pushes the other way about the front edge:
       weight 1 x ( reach x cos a  +  height x sin a ),  times how far out it is.
   standing flat only the reach counts. once it's leaning, a high drawer is carried further forward than a
   low one, which leans it more, which carries it further. so the lean is wherever
       STIFF x a  =  sum of out x (TRAVEL x cos a + height x sin a)
   settles. if there's no such a before TIP, the angle at which the weight of the whole cabinet is past its
   front edge (half the depth over half the height, about 11 degrees), then nothing is bringing it back.
   the one liberty: a drawer's height would really count shut as well as open. here shut ones are folded
   into the carpet, along with the steel shell and a full bottom drawer of phone books that doesn't open. */

export const OPENS = Date.parse("2027-01-09T00:00:00-08:00");
export const COLS = 4, ROWS = 5, N = COLS * ROWS;
export const CELL_W = 1, CELL_H = 1.06, TRAVEL = 1, DEPTH = 1.14, PLINTH = .34, TOP = .1, SIDE = .1;
export const SHELL = 4, BALLAST = 6, CARPET = 1.7;
export const STIFF = CARPET * (SHELL + N + BALLAST);
export const TIP = Math.atan((DEPTH / 2) / ((PLINTH + ROWS * CELL_H + TOP) / 2));

export const col = (d) => d % COLS, row = (d) => Math.floor(d / COLS);        /* row 0 is the top */
export const height = (d) => PLINTH + (ROWS - row(d) - .5) * CELL_H;          /* its middle, off the floor */
/* out: twenty numbers, 0 shut to 1 right out. gives the lean in radians, or null if there isn't one.
   newton from upright. the sum is convex in a, so it walks up to the first place the two sides meet */
export function lean(out, stiff = STIFF) {
  let reach = 0, high = 0;
  out.forEach((p, d) => { if (p > 0) { reach += p * TRAVEL; high += p * height(d); } });
  let a = 0;
  for (let i = 0; i < 12; i++) {
    const short = stiff * a - reach * Math.cos(a) - high * Math.sin(a), slope = stiff + reach * Math.sin(a) - high * Math.cos(a);
    if (slope <= 0) return null;
    const step = short / slope;
    a -= step;
    if (a > TIP) return null;
    if (Math.abs(step) < 1e-7) break;
  }
  return a;
}

export const LABELS = ["taxes", "receipts", "menus", "cables", "keys", "lost", "found", "soup", "later", "soon",
  "why", "misc.", "misc. 2", "birthdays", "manuals", "old passwords (empty)", "maps", "warranties", "string", "do not open"];

/* C major, low at the bottom. left to right, then up a row */
const BY_HEIGHT = [36, 41, 43, 48, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79];  /* midi */
export const midi = (d) => BY_HEIGHT[(ROWS - 1 - row(d)) * COLS + col(d)];
export const hz = (m) => 440 * 2 ** ((m - 69) / 12);

export const KEYS = ["1", "2", "3", "4", "q", "w", "e", "r", "a", "s", "d", "f", "z", "x", "c", "v", "b", "n", "m", ","];
