/* Who's at the desk: the Office Noun for the day, the same one the front page has. Here it's turned into
   letters, so the poster can print it in its own inks instead of the Noun's colours. The phone apps follow
   the same rules, and vectors.json, beside this file, holds them to it. */
import "../office-traits.js";
import "../office-noun.js";

const traits = globalThis.OFFICE_TRAITS, office = globalThis.OfficeNoun;

/** Day one, and the clock the office keeps. The day turns over at midnight in Los Angeles. */
export const OFFICE = { start: "2026-08-24", zone: "America/Los_Angeles" };
export const SIZE = 32;
/** Where every pair of noggles sits on the grid, and the two lenses inside them. Rows and columns count from 0. */
export const SPECS = { left: 7, right: 22, top: 11, bottom: 16, lensTop: 12, lensBottom: 15, lenses: [[11, 14], [18, 21]] };

export const officeDay = (now = new Date()) => office.dayNumber(OFFICE.start, OFFICE.zone, now);

/** How light a colour is, 0 to 255, in whole numbers so a phone gets the same answer. */
export function light(hex) {
  const n = parseInt(hex.slice(1), 16);
  return Math.floor((299 * (n >> 16) + 587 * ((n >> 8) & 255) + 114 * (n & 255)) / 1000);
}

/** Four tones. "0" is the lightest and "3" the darkest. */
export const tone = (hex) => { const l = light(hex); return l >= 218 ? "0" : l >= 150 ? "1" : l >= 80 ? "2" : "3"; };

const inLens = (x, y) => y >= SPECS.lensTop && y <= SPECS.lensBottom && SPECS.lenses.some(([a, b]) => x >= a && x <= b);

/** On noggles the frame is "g", and inside a lens the light half is "w" and the dark half "k". */
export const specs = (hex, x, y) => (!inLens(x, y) ? "g" : light(hex) >= 218 ? "w" : "k");

/** One trait as [x, y, colour], read the way the front page reads it: bounds first, then runs of one colour. */
export function cells(trait) {
  const bytes = trait.data.slice(2).match(/../g).map((hex) => parseInt(hex, 16)), top = bytes[1], right = bytes[2], left = bytes[4], out = [];
  let x = left, y = top;
  for (let i = 5; i < bytes.length; i += 2) for (let n = 0; n < bytes[i]; n++) {
    if (bytes[i + 1] && traits.palette[bytes[i + 1]]) out.push([x, y, traits.palette[bytes[i + 1]]]);
    x += 1; if (x >= right) { x = left; y += 1; }
  }
  return out;
}

/** What it's wearing, for a screen reader: the head, the noggles, and the accessory if there is one. */
export const wearing = (parts) => [parts.head.label, parts.glasses.label, ...(parts.accessory.filename === "accessory-none" ? [] : [parts.accessory.label])].join(", ");

/**
 * The Noun for an office day as 32 rows of 32 letters. "." is bare paper, "0" to "3" are tones from light
 * to dark, and "g", "w" and "k" are the noggles. It's always the whole Noun: body, head and noggles.
 * Days one to ten were drawn by hand and have no grid, so they come back as null.
 */
export function deskNoun(day) {
  const noun = office.forDay(day);
  if (!noun.parts) return null;
  const grid = Array.from({ length: SIZE }, () => new Array(SIZE).fill("."));
  for (const part of [noun.parts.body, noun.parts.accessory, noun.parts.head]) for (const [x, y, hex] of cells(part)) grid[y][x] = tone(hex);
  for (const [x, y, hex] of cells(noun.parts.glasses)) grid[y][x] = specs(hex, x, y);
  return { day: noun.day, says: wearing(noun.parts), rows: grid.map((row) => row.join("")) };
}
