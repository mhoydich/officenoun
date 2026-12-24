/* theirs on its own: framed on a gallery wall, with its label. 1080 by 1350 */
import { unpack } from "./rules.js";
import { path, INK } from "./wall.js";

export const label = (number, hand, date) => [
  `untitled line, no. ${number}.`,
  `${hand}, ${date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }).toLowerCase()}.`,
  "no ai could do this."
];

export function picture(line, words) {
  const canvas = document.createElement("canvas"); canvas.width = 1080; canvas.height = 1350;
  const c = canvas.getContext("2d");
  c.fillStyle = "#e6e0d2"; c.fillRect(0, 0, 1080, 1350);
  /* the frame, the mount, the paper */
  c.save(); c.shadowColor = "rgba(19,32,77,.3)"; c.shadowBlur = 44; c.shadowOffsetY = 22; c.fillStyle = "#0b1533"; c.fillRect(90, 110, 900, 760); c.restore();
  c.fillStyle = "#fdfbf5"; c.fillRect(108, 128, 864, 724);
  c.strokeStyle = "#d9d2c0"; c.lineWidth = 2; c.strokeRect(160, 180, 760, 620);
  c.strokeStyle = c.fillStyle = INK; c.lineWidth = 5; c.lineJoin = c.lineCap = "round";
  path(c, unpack(line), 220, 490, 640);
  for (const x of [220, 860]) { c.beginPath(); c.arc(x, 490, 8, 0, 7); c.fill(); }
  /* the card beside it, underneath */
  c.save(); c.shadowColor = "rgba(19,32,77,.18)"; c.shadowBlur = 18; c.shadowOffsetY = 8; c.fillStyle = "#fdfbf5"; c.fillRect(230, 935, 620, 230); c.restore();
  c.textAlign = "center"; c.textBaseline = "alphabetic";
  const fit = (text, weight, size, y) => { let s = size; do c.font = `${weight} ${s}px Jost, Futura, sans-serif`; while (c.measureText(text).width > 570 && --s > 20); c.fillStyle = INK; c.fillText(text, 540, y); };
  fit(words[0], 700, 44, 1010);
  fit(words[1], 500, 32, 1066);
  fit(words[2], 500, 32, 1122);
  c.font = "700 30px Jost, Futura, sans-serif";
  c.textAlign = "left"; c.fillText("@officenoun", 90, 1280);
  c.textAlign = "right"; c.fillText("officenoun.xyz/straight-line", 990, 1280);
  return canvas;
}
