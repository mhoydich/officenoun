/* the room: a print from 1808, with the wind dial turned into a clock, and whoever's here standing at the front */
import { grid } from "../returns/art.js";
import { CREW, ORDER } from "./agenda.js";
const PW = 1600, PH = 1218, DIAL = [677.5, 395.2, 57], FIRE = [1371, 846], AT = [.08, .195, .31, .69, .805, .92];
const pic = new Image(); pic.src = "room.webp"; export const ready = pic.decode().catch(() => {});

/* which part of the print shows. on a phone, the table and the clock. on a wide screen, all of it */
export function part(a) { const h = a <= 1.02 ? 973 : Math.min(PH, PW / a), w = Math.min(PW, h * a), x = Math.min(PW - w, Math.max(0, 870 - w / 2)); return { x, y: PH - h, w, h }; }

/* on the screen's own pixels, a whole number of them to each of the Noun's */
function stand(c, n, mx, feet, size) {
  const k = Math.max(1, Math.round(size / 32)), left = Math.round(mx - 16 * k), top = Math.round(feet - 32 * k);
  c.fillStyle = "rgba(30,14,10,.28)"; c.beginPath(); c.ellipse(mx, feet, 10 * k, 1.7 * k, 0, 0, 7); c.fill();
  grid(n).forEach((r, y) => { for (let x = 0; x < 32;) { const v = r[x]; let e = x + 1; while (e < 32 && r[e] === v) e++; if (v) { c.fillStyle = v; c.fillRect(left + x * k, top + y * k, (e - x) * k, k); } x = e; } });
  return { left, top, k };
}
const hop = (s) => s >= 0 && s < .34 ? Math.sin(Math.PI * s / .34) : 0;

/* s: { now, speaker: noun or null, crew: who has the floor, back: who's answering, since, sinceBack, dark: 0 to 1, tags } */
export function draw(cv, s) {
  const c = cv.getContext("2d"), W = cv.width, H = cv.height, p = part(W / H), z = W / p.w, X = (x) => (x - p.x) * z, Y = (y) => (y - p.y) * z;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.fillStyle = "#d8bfa8"; c.fillRect(0, 0, W, H);
  if (pic.naturalWidth) c.drawImage(pic, p.x, p.y, p.w, p.h, 0, 0, W, H);
  /* the clock */
  const d = new Date(s.now), sec = d.getSeconds(), min = d.getMinutes() + sec / 60, hr = d.getHours() % 12 + min / 60, r = DIAL[2] * z;
  c.save(); c.translate(X(DIAL[0]), Y(DIAL[1])); c.lineCap = "round";
  const hand = (turn, len, w, col) => { c.save(); c.rotate(turn * Math.PI * 2); c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(0, r * .16); c.lineTo(0, -r * len); c.stroke(); c.restore(); };
  hand(hr / 12, .52, r * .13, "#2b2420"); hand(min / 60, .84, r * .09, "#2b2420"); hand(sec / 60, .88, r * .035, "#b3244f"); c.fillStyle = "#2b2420"; c.beginPath(); c.arc(0, 0, r * .1, 0, 7); c.fill(); c.restore();
  const G = c.createLinearGradient(0, H * .72, 0, H); G.addColorStop(0, "rgba(52,26,18,0)"); G.addColorStop(1, "rgba(52,26,18,.42)"); c.fillStyle = G; c.fillRect(0, H * .72, W, H);
  /* the front row */
  const wide = W / H > 1.1, small = W * (wide ? .098 : .136), big = W * (wide ? .15 : .24), feet = H * .955, tag = Math.max(9, W * (wide ? .017 : .026));
  ORDER.forEach((k, i) => {
    if (s.crew === k || (s.gone && k !== "couch")) return; /* the couch lives here */ const x = W * AT[i], up = s.back === k ? hop(s.sinceBack) * small * .3 : 0; stand(c, CREW[k].noun, x, feet - up, small);
    c.font = `700 ${tag}px Jost, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; const tw = tag * 1.7, th = tag * 1.2; c.fillStyle = "#fffaf0"; c.fillRect(Math.round(x - tw / 2), Math.round(H - th), Math.round(tw), Math.round(th)); c.fillStyle = "#2b2420"; c.fillText("ai", x, H - th * .5);
  });
  const who = s.crew ? CREW[s.crew].noun : s.speaker; if (who) stand(c, who, W / 2, H * .955 - hop(s.since) * big * .3, big);
  /* somebody got the lights. the fire's still going */
  if (s.dark > 0) {
    c.save(); c.globalCompositeOperation = "multiply"; c.fillStyle = `rgba(22,24,66,${.86 * s.dark})`; c.fillRect(0, 0, W, H); c.globalCompositeOperation = "screen"; const fx = Math.min(X(FIRE[0]), W * 1.02), fy = Y(FIRE[1]), g = c.createRadialGradient(fx, fy, 0, fx, fy, W * .42), q = s.dark * (.9 + .1 * Math.sin(s.now / 170) * Math.sin(s.now / 97)); g.addColorStop(0, `rgba(255,150,60,${.75 * q})`); g.addColorStop(.35, `rgba(200,80,30,${.3 * q})`); g.addColorStop(1, "rgba(120,40,20,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
  }
}
