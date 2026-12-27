// The picture: a pond cut out of Monet's Water Lilies, and a museum frog the right size for your money.
export const S = 1080;
const SPRITE = { x: 20, y: 500, w: 1040, h: 499 }, MID = { x: 540, y: 749.5, rx: 482.9, ry: 210.2 }, WATER = 764, WIDE = MID.rx * 2, TAU = Math.PI * 2;
const { sin, cos, exp, min, max, abs, sqrt } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), ease = (t) => t * t * (3 - 2 * t);
const edge = (grow = 1) => { // the same wobbly outline the pond was cut with
  const p = new Path2D(), n = 2.35;
  for (let i = 0; i <= 260; i++) { const t = i / 260 * TAU, c = cos(t), s = sin(t), e = 1 + .02 * sin(3 * t + .6) + .016 * sin(5 * t + 2.1) + .01 * sin(9 * t + .4) + .006 * sin(17 * t) - .045, r = grow * e / (abs(c) ** n + abs(s) ** n) ** (1 / n); p[i ? 'lineTo' : 'moveTo'](MID.x + MID.rx * r * c, MID.y + MID.ry * r * s); }
  p.closePath(); return p;
};
const rand = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
let shore;
/** The frog's width in the picture. Its area is to the pond what its money is to the pond's. */
export const width = (frog, deep) => clamp(WIDE * .17 * sqrt(frog / deep / .02632), 3, 1900);
export const HOP = 640;

export function paint(ctx, art, { frog, deep, who, lost, since = 1e9, note = true, bare = false }) {
  shore ??= edge();
  const img = art[who], fw = width(frog, deep), fh = fw * img.height / img.width, hop = clamp(since / HOP), t = max(0, since - HOP) / 1000, still = since > 1e8;
  const sink = .2 - .09 * ease(clamp((fw - 380) / 500)), bob = still ? 0 : sin(t * 9) * exp(-t * 3) * min(26, fh * .07) * (hop < 1 ? 0 : 1);
  const u = hop, cx = MID.x - (1 - u) * (fw * .5 + 640), lift = hop < 1 ? (230 + fh * .3) * 4 * u * (1 - u) - 20 * (1 - u) : 0, top = WATER - fh * (1 - sink) - lift + bob, turn = hop < 1 ? (u - .45) * .55 : 0;
  ctx.save();
  if (!bare) { ctx.fillStyle = '#f3efe4'; ctx.fillRect(0, 0, S, S); }
  ctx.drawImage(art.pond, SPRITE.x, SPRITE.y, SPRITE.w, SPRITE.h);
  // what got out of the pond when the frog got in
  if (hop >= 1 && lost > .045) {
    const r = rand(77), n = Math.round(clamp((lost - .045) / .5) * 26) + 3;
    for (let i = 0; i < n; i++) {
      const a = r() * TAU, far = 1.1 + r() * .32, x = MID.x + MID.rx * far * cos(a) * .98, y = MID.y + MID.ry * far * sin(a) * 1.12, w = (9 + r() * 30) * (1 + lost), g = still ? 1 : ease(clamp((t - r() * .18) / .22));
      if (y < 470 || g <= 0 || x < 10 || x > S - 10) continue;
      ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, w * g, w * .42 * g, 0, 0, TAU); ctx.clip(); ctx.drawImage(art.pond, 500, 260, 160, 90, x - w, y - w * .45, w * 2, w * .9); ctx.fillStyle = '#ffffff2e'; ctx.beginPath(); ctx.ellipse(x - w * .2, y - w * .14, w * .4, w * .1, 0, 0, TAU); ctx.fill(); ctx.restore();
    }
  }
  const rings = (from, to, a) => { // rings on the water, behind the frog and then in front of it
    if (hop < 1) return; ctx.save(); ctx.clip(shore);
    for (let k = 0; k < 5; k++) { const go = still ? 1.5 : t * (1.05 - k * .07) - k * .08; if (go <= 0) continue; const rx = fw * (.5 + .16 * k) + min(go, 1.5) * (54 + fw * .16 + k * 22), al = (.62 - .11 * k) * a * (still ? .85 : clamp(1.25 - t * .27, .85, 1)); ctx.strokeStyle = `rgba(238,248,252,${max(0, al)})`; ctx.lineWidth = max(1.6, min(9, fw * .013 * (1 - .14 * k))); ctx.beginPath(); ctx.ellipse(cx, WATER, rx, rx * .27, 0, from, to); ctx.stroke(); }
    ctx.restore();
  };
  rings(Math.PI, TAU, .7);
  if (hop >= 1) { ctx.save(); ctx.clip(shore); ctx.beginPath(); ctx.rect(0, WATER, S, S - WATER); ctx.clip(); ctx.globalAlpha = .26; ctx.translate(cx, WATER * 2 - (top + fh * (1 - sink * 1.6))); ctx.scale(1, -.82); ctx.drawImage(img, -fw / 2, -fh * (1 - sink * 1.6) + (WATER - top - fh * (1 - sink * 1.6)), fw, fh); ctx.restore(); }
  if (hop < 1) { const a = .3 * u; ctx.save(); ctx.fillStyle = `rgba(14,34,48,${a})`; ctx.beginPath(); ctx.ellipse(cx, WATER, fw * .42, fw * .1, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  ctx.save(); ctx.translate(cx, top + fh / 2); ctx.rotate(turn); ctx.drawImage(img, -fw / 2, -fh / 2, fw, fh); ctx.restore();
  if (hop >= 1) { // the part of the frog that is under water
    ctx.save(); ctx.clip(shore); ctx.beginPath(); ctx.rect(0, WATER, S, S); ctx.clip(); ctx.globalAlpha = .76; ctx.drawImage(art.pond, SPRITE.x, SPRITE.y, SPRITE.w, SPRITE.h); ctx.restore();
    ctx.save(); ctx.clip(shore); ctx.strokeStyle = 'rgba(240,249,252,.8)'; ctx.lineWidth = max(1.4, min(7, fw * .011)); ctx.beginPath(); ctx.ellipse(cx, WATER, fw * .47, fw * .035, 0, 0, Math.PI); ctx.stroke(); ctx.restore();
  }
  rings(0, Math.PI, 1);
  if (hop >= 1 && !still && t < 1.3) { // the splash
    const r = rand(Math.round(fw) + 5), n = Math.round(10 + min(46, fw * .07)), big = min(2.6, .7 + fw / 260);
    for (let i = 0; i < n; i++) { const side = r() < .5 ? -1 : 1, x0 = cx + side * fw * (.34 + r() * .2), vx = side * (40 + r() * 190) * big, vy = -(240 + r() * 430) * big ** .7, x = x0 + vx * t, y = WATER + vy * t + 760 * t * t, w = (3 + r() * 6.5) * big; if (y > WATER + 40) continue; ctx.fillStyle = ['#e4f2f7', '#9fc9dd', '#6b9fc0'][i % 3]; ctx.beginPath(); ctx.ellipse(x, y, w, w * 1.15, 0, 0, TAU); ctx.fill(); }
  }
  if (note && hop >= 1 && fw < 26) { ctx.strokeStyle = ctx.fillStyle = '#1d2b2a'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(MID.x + 96, 430); ctx.quadraticCurveTo(MID.x + 70, 590, MID.x + 14 + fw * .4, WATER - fh - 16); ctx.stroke(); ctx.font = '700 44px Jost,sans-serif'; ctx.textAlign = 'left'; ctx.fillText('it’s in there', MID.x + 72, 408); }
  ctx.restore();
}
