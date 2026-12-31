/* a finished piece of film with a box in it that gets written at the last moment · CC0
   the race keeps 640 by 336 free at the top right for the card. the box isn't in the film at all: on a key picture, every three
   seconds, its strips are written here, and in between they say "same as before". the front door does its sign the same way. */
import { open } from "../door/clip.js";
import { row } from "../door/h264.js";
import { FILMS, film } from "./race.js";

export { open };
export const BOX = { x: 40, y: 0, n: 40, rows: 21, across: 80 }; /* in squares of sixteen */
export const FPS = 30, SECS = 6, KEY = 90, LONG = 300;
export const SAME = 114; /* the first 114 seconds are one film, whoever wins. the number comes at 113 */

/* the file a second of the race is in. winner is 1 to 8, and before the number's out it can be null */
export function piece(second, winner) {
  if (!(second >= 0 && second < LONG)) return "";
  const n = String(Math.floor(second / SECS)).padStart(3, "0");
  return second < SAME ? `all-${n}.bin` : winner >= 1 && winner <= FILMS.length ? `${winner}-${n}.bin` : "";
}
/* the same, from a race on the track and its public number */
export const pieceOf = (second, race, hex) => piece(second, second < SAME ? null : film(race, hex));

/* every picture in the piece, in order, as a list of parts. draw(i) says what the box looks like from picture i on, as
   { y, u, v }. it's only asked on key pictures, so the card can change every three seconds and no more often */
export function pictures(clip, draw, box = BOX) {
  return clip.bodies.map((b, i) => {
    const c = clip.cuts.get(i);
    if (!c) return [b];
    const sheet = { ...draw(i), w: box.n * 16 }, out = [];
    let o = 0;
    c.at.forEach((cut, r) => {
      if (cut > o) out.push(b.subarray(o, cut));
      out.push(row(sheet, r, box.n, (box.y + r) * box.across + box.x, { bits: clip.bits, head: clip.head, id: c.id }));
      o = cut;
    });
    out.push(b.subarray(o));
    return out;
  });
}
