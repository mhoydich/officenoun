/* Office Cast · Deterministic pixel-art Office Noun avatars · CC0
   Reuses ../open/cast.js and ../open/copied/noun.js so a visitor gets the exact same Noun everywhere. */

import { cast, palette } from "../open/cast.js";
import { seedFor } from "../open/copied/noun.js";

const BG_PALETTE = [
  "#d5d7e1",
  "#ffeecb",
  "#c6e6dc",
  "#cddcff",
  "#ffd9c9",
  "#f4d7e6",
];

function bgColor(key) {
  let h = 2166136261;
  const s = String(key || "noun");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return BG_PALETTE[(h >>> 0) % BG_PALETTE.length];
}

export function drawNoun(canvas, identityKey, opts = {}) {
  if (!canvas) return;
  const size = opts.size || 64;
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext("2d");
  if (!g) return;
  g.imageSmoothingEnabled = false;
  g.fillStyle = opts.bg || bgColor(identityKey);
  g.fillRect(0, 0, size, size);

  const q = cast(seedFor(identityKey || "visitor"));
  const k = size / 32;
  for (const [, hex] of [q.body, q.acc, q.head, q.glasses]) {
    const b = hex.match(/../g).map((h) => parseInt(h, 16));
    const [, top, right, , left] = b;
    let x = left;
    let y = top;
    for (let n = 5; n < b.length; n += 2) {
      for (let m = 0; m < b[n]; m++) {
        if (b[n + 1]) {
          g.fillStyle = "#" + palette[b[n + 1]].replace("#", "");
          g.fillRect(Math.floor(x * k), Math.floor(y * k), Math.ceil(k), Math.ceil(k));
        }
        if (++x >= right) {
          x = left;
          y++;
        }
      }
    }
  }
}

export function createAvatarCanvas(identityKey, label, size = 44) {
  const cv = document.createElement("canvas");
  cv.className = "oc-avatar";
  cv.width = size;
  cv.height = size;
  cv.setAttribute("role", "img");
  cv.setAttribute("aria-label", `${label || "visitor"}'s Office Noun`);
  drawNoun(cv, identityKey, { size });
  return cv;
}
