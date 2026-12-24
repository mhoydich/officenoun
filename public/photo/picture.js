/* somebody's own picture, 1080 by 1350, drawn from the photo itself */
import { cropFor, everybody, ringPath } from "./rules.js";

const FONT = 'Jost, Futura, "Avenir Next", "PingFang SC", "Hiragino Sans", "Apple SD Gothic Neo", "Noto Sans CJK SC", system-ui, sans-serif';

/* the biggest size, up to max, that fits the words into the width */
function fit(g, text, max, width) {
  let size = max;
  do { g.font = `700 ${size}px ${FONT}`; } while (g.measureText(text).width > width && (size -= 2) > 24);
  return size;
}

export function drawPicture(canvas, photo, data, p) {
  const W = (canvas.width = 1080), H = (canvas.height = 1350), g = canvas.getContext("2d");
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#0b1236"); sky.addColorStop(1, "#6d5aa6");
  g.fillStyle = sky; g.fillRect(0, 0, W, H);

  /* the moon, and a few stars that are always in the same places */
  const disc = (x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  disc(930, 140, 118, "rgba(255,238,203,.12)"); disc(930, 140, 92, "#ffeecb");
  disc(895, 115, 20, "#ecdcaa"); disc(958, 168, 27, "#ecdcaa"); disc(962, 98, 11, "#ecdcaa");
  for (let i = 1; i < 40; i++) disc((i * 397) % W, (i * 83) % 270, i % 5 ? 2 : 3.5, "rgba(255,238,203,.5)");

  g.textBaseline = "alphabetic"; g.textAlign = "left"; g.fillStyle = "#ffeecb";
  g.font = `700 126px ${FONT}`;
  g.fillText("i'm in the", 44, 140);
  g.fillStyle = "#ffb81f";
  g.fillText("team photo.", 44, 260);

  /* the piece of the photo, smoothing off so the Nouns stay square */
  const c = cropFor(p, data), k = c.k;
  const w = Math.round(c.w * k), h = Math.round(c.h * k), x = Math.round((W - w) / 2), y = 300;
  g.fillStyle = "#ffeecb"; g.fillRect(x - 8, y - 8, w + 16, h + 16);
  g.imageSmoothingEnabled = false;
  g.drawImage(photo, c.x, c.y, c.w, c.h, x, y, w, h);
  /* then the names again, smooth, so the letters don't go jagged */
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
  for (const o of everybody(data)) {
    const top = o.y + (o.big ? 96 : 8), bottom = Math.min(o.y + (o.big ? 176 : data.strip || 44), c.y + c.h); // right across, so no name has a seam in it
    if (top < c.y || top >= bottom) continue;
    g.drawImage(photo, c.x, top, c.w, bottom - top, x, y + (top - c.y) * k, w, (bottom - top) * k);
  }
  g.save();
  g.translate(x, y); g.scale(k, k); g.translate(-c.x, -c.y);
  g.lineCap = g.lineJoin = "round";
  const ring = new Path2D(ringPath(p, data));
  g.strokeStyle = "#0b1236"; g.lineWidth = 11; g.stroke(ring);
  g.strokeStyle = "#ffb81f"; g.lineWidth = 7; g.stroke(ring);
  g.restore();

  /* underneath: who, and where they are in the whole thing */
  const low = y + h + 8, room = H - low;
  const mh = Math.min(330, room - 40), mw = Math.round(mh * data.w / data.h), mx = W - 36 - mw, my = low + Math.round((room - mh) / 2);
  g.fillStyle = "#ffeecb"; g.fillRect(mx - 5, my - 5, mw + 10, mh + 10);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
  g.drawImage(photo, mx, my, mw, mh);
  const px = mx + (p.x / data.w) * mw, py = my + ((p.y - (p.big ? 112 : 80)) / data.h) * mh;
  disc(px, py, 15, "#0b1236"); disc(px, py, 11, "#ffb81f");

  const space = mx - 44 - 40, mid = low + room / 2;
  g.fillStyle = "#ffb81f";
  g.font = `700 62px ${FONT}`;
  g.fillText(p.n ? (p.big ? `no. ${p.n}, on a chair.` : `no. ${p.n}`) : "on a chair.", 44, mid - 62, space);
  g.fillStyle = "#ffeecb";
  fit(g, p.name, 108, space);
  g.fillText(p.name, 44, mid + 36, space);
  g.font = `700 32px ${FONT}`;
  g.fillText("@officenoun", 44, mid + 100);
  g.font = `500 32px ${FONT}`;
  g.fillText("officenoun.xyz/photo", 44, mid + 142);
}
