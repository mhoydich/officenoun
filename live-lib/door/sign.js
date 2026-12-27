/* where the sign is, in sixteen-pixel squares: it takes up the right half of the picture, twenty-one rows of it, from the third row down */
export const SIGN = { x: 40, y: 2, n: 40, rows: 21, across: 80 };
export const WIDE = SIGN.n * 16, TALL = SIGN.rows * 16;
