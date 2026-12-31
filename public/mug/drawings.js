/* things we've drawn with a mug. r: 62 is an espresso cup, 105 is a mug, 150 is the big one */
const E = 62, M = 105, B = 150, up = -Math.PI / 2, down = Math.PI / 2, left = Math.PI, right = 0, ring = (x, y, r, tilt = null, seed) => ({ kind: "ring", x, y, r, tilt, seed }), spill = (x, y, r, seed) => ({ kind: "spill", x, y, r, tilt: null, seed });
const list = (a) => a.map((s, i) => ({ ...s, seed: s.seed ?? i * 7 + 3 }));
export const DRAWN = {
  bicycle: list([ring(372, 700, B, null, 3), ring(668, 788, E), ring(515, 672, B, -.72), ring(392, 560, E, up, 9), spill(470, 516, 20), spill(372, 700, 12), spill(410, 756, 10)]),
  owl: list([ring(348, 520, M, null, 6), ring(552, 520, M, null, 17), spill(362, 528, 32), spill(538, 528, 32), ring(450, 590, E, down), ring(450, 800, B, left, 4), ring(450, 800, B, right, 12), ring(390, 760, E, down), ring(510, 760, E, down), ring(450, 830, E, down)]),
  flower: list([ring(450, 362, E, null, 2), ring(552, 421, E, null, 7), ring(552, 539, E, null, 12), ring(450, 598, E, null, 17), ring(348, 539, E, null, 22), ring(348, 421, E, null, 27), spill(450, 480, 37, 4), ring(598, 800, B, left, 26), ring(372, 800, M, .55, 4)]),
  snail: list([ring(380, 650, B, null, 5), ring(396, 664, M, null, 21), ring(412, 676, E), spill(420, 684, 15), ring(470, 706, B, 1.75, 12), ring(612, 730, M, .75, 9), ring(706, 612, E, null, 33), spill(676, 512, 11), spill(740, 516, 11), spill(724, 604, 9)]),
};
