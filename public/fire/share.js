/* the picture you can send: the sheet half burned, the words still there. 1080 by 1350, made here, goes nowhere unless you send it. */
import * as R from "./room.js";
import { makeFire, random } from "./flames.js";
import { sheet, burning, PAD } from "./paper.js";

const font = (z) => `700 ${z}px Jost, Futura, sans-serif`;
export function picture(words, name, date) {
  const W = 1080, H = 1350, S = 1.5, OXP = 540 - 640 * S, OYP = 340;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d"), room = R.lit(W, H, S, OXP, OYP, R.TALL, date), fire = makeFire();
  c.drawImage(room.dark, 0, 0); c.globalCompositeOperation = "lighter"; c.drawImage(room.add, 0, 0); c.drawImage(room.add, 0, 0, W, H); c.globalCompositeOperation = "source-over";
  c.imageSmoothingEnabled = false; c.setTransform(S, 0, 0, S, OXP, OYP); R.frame(c, R.TALL);
  fire.paint(0); c.drawImage(fire.back, R.OX, R.OY, R.OW, R.OH);
  c.setTransform(1, 0, 0, 1, 0, 0);
  /* a longer sheet: the words in the top of it, and the bottom third gone */
  const paper = sheet(words, name, { tall: 840, low: .6 });
  const burnt = burning(paper, { from: "bottom", seed: [...words].reduce((a, ch) => (a * 31 + ch.codePointAt(0)) | 0, 3) >>> 0, w: 540, h: 630 }).at(.6, 0, .3);
  const w = 880, k = w / 540, x = 100 - PAD * k, y = 76 - PAD * k;
  c.shadowColor = "rgba(4,6,18,.5)"; c.shadowBlur = 30; c.shadowOffsetY = 14; c.imageSmoothingEnabled = true;
  c.drawImage(burnt.image, x, y, burnt.image.width * k, burnt.image.height * k);
  c.shadowColor = "transparent";
  /* flames along the edge that's alight, in the fire's own squares */
  const r = random(9), q = 9;
  for (let i = 0; i < burnt.edge.length; i += 2) {
    if (r() > .28) continue;
    const ex = Math.floor((x + (burnt.edge[i] + PAD) * k) / q) * q, ey = Math.floor((y + (burnt.edge[i + 1] + PAD) * k) / q) * q;
    const up = r() ** 2 * 110;
    c.fillStyle = up < 12 ? "#fff1bd" : up < 30 ? "#ffc83c" : up < 60 ? "#ff861c" : "#bc2a10";
    c.fillRect(ex, Math.floor((ey - up) / q) * q, q, up < 40 ? q * 2 : q);
  }
  c.setTransform(S, 0, 0, S, OXP, OYP); c.imageSmoothingEnabled = true; c.drawImage(front(), 640 - 172, 540);
  c.setTransform(1, 0, 0, 1, 0, 0);
  const chip = (text, cx, align) => {
    c.font = font(38); const tw = c.measureText(text).width, left = align === "left" ? cx : cx - tw;
    c.fillStyle = "#0b1533"; c.beginPath(); c.roundRect(left - 18, H - 80, tw + 36, 58, 12); c.fill();
    c.fillStyle = "#ffeecb"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(text, left, H - 50);
  };
  chip("@officenoun", 48, "left"); chip("officenoun.xyz/fire", W - 48, "right");
  return cv;
}
function front() { const t = document.createElement("canvas"); t.width = 344; t.height = 66; R.tray(t.getContext("2d")); return t; }
