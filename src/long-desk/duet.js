/* The duet. This one's Astra's idea: if somebody answers within five seconds, the two of you have made a tune.
   A rainbow goes up while it plays, one end from each of you, and it meets in the middle on the last note. CC0. */
const ANSWER_WITHIN = 5000, BEAT = 0.23, NOTES = 8;
const TUNES = { lamp: [64, 67, 71, 76], coffee: [60, 64, 69, 76], bell: [79, 76, 72, 76], plane: [72, 76, 79, 84], punch: [60, 64, 67, 72], copier: [67, 67, 69, 72], stamp: [55, 60, 64, 60], lights: [64, 69, 72, 76] };
const BANDS = ["#e9265c", "#f58a3c", "#ffc110", "#34ac80", "#4a8df0", "#8a63e0"];
const NOTE = ["...kkk", "...k.k", "...k.k", ".kkk..", "kkkk..", ".kk..."];

class Duet {
  constructor(desk) { this.desk = desk; this.first = null; this.until = 0; }
  get playing() { return performance.now() < this.until; }
  reset() { this.first = null; this.until = 0; }

  /* every press comes through here. says true if it answered somebody */
  heard(hit) {
    const now = performance.now(), before = this.first;
    if (this.playing) return false;
    if (before && before.key !== hit.key && now - before.at <= ANSWER_WITHIN) {
      this.first = null;
      this.play(before, hit);
      return true;
    }
    this.first = { ...hit, at: now };
    return false;
  }

  play(a, b) {
    const d = this.desk, ends = [d.spot(a.nounId), d.spot(b.nounId)], mine = a.mine || b.mine;
    this.until = performance.now() + 5600;
    const sound = d.sound.for(mine), sides = ends.map((s) => d.hear(mine, s.x)), START = 0.3;
    for (let i = 0; i < NOTES; i++) {
      const who = i % 2, pitch = TUNES[(who ? b : a).id][i >> 1], at = START + i * BEAT;
      tone(sides[who], { f: midi(pitch), at, dur: 0.5, gain: 0.3, type: "triangle", attack: 0.008 });
      tone(sides[who], { f: midi(pitch) * 2, at, dur: 0.22, gain: 0.05 });
      d.later(at * 1000, () => { ends[who].noun.hop(10, d.calm); if (!d.calm) this.note(ends[who]); });
    }
    for (const pitch of [48, 60, 67, 72, 76]) tone(sound, { f: midi(pitch), at: START + NOTES * BEAT, dur: 1.9, gain: 0.12, type: "triangle", attack: 0.02 });
    ends[0].noun.look(ends[1].x < ends[0].x ? "left" : "right");
    ends[1].noun.look(ends[0].x < ends[1].x ? "left" : "right");
    this.rainbow(ends, START);
    d.later((START + NOTES * BEAT) * 1000, () => d.people.hop());
    return ends;
  }

  note({ x, y }) {
    const c = this.desk.chunky, F = c.fat, art = picture(NOTE.map((r) => (this.desk.dark ? r.replace(/k/g, "w") : r))), x0 = Math.round(x / F) - 3, y0 = Math.round(y / F) - 12;
    c.add((g, t) => { g.globalAlpha = clamp((0.9 - t) / 0.3, 0, 1); g.drawImage(art, x0 + Math.round(Math.sin(t * 7) * 1.4), Math.round(y0 - t * 13)); return t < 0.9; });
  }

  /* two legs and a round top. each end starts at somebody */
  rainbow(ends, start) {
    const d = this.desk, c = d.behind, F = c.fat, [l, r] = [...ends].sort((p, q) => p.x - q.x), thick = d.w < 620 ? 1 : 2;
    const x0 = l.x / F, x1 = Math.max(r.x / F, x0 + 16), R = (x1 - x0) / 2, cx = (x0 + x1) / 2, base = Math.min(l.base, r.base) / F, roof = 102 / F;
    const wide = x1 - x0 > d.w / F * 0.6, top = Math.max(roof, wide ? roof : base - R * 1.15), Ry = Math.max(2, Math.min(R, base - top)), cy = top + Ry;
    const sheet = el("canvas");
    sheet.width = c.w; sheet.height = c.h;
    const g = sheet.getContext("2d"), legs = [l.base / F - cy, r.base / F - cy], half = Math.PI * (R + Ry) / 4;
    /* draws one side, from p to q of the way up to the middle */
    const side = (s, p, q) => {
      const long = legs[s] + half;
      for (let at = p * long; at <= q * long; at += 0.4) BANDS.forEach((color, i) => {
        g.fillStyle = color;
        for (let j = 0; j < thick; j++) {
          const inset = i * thick + j, out = s ? 1 : -1;
          let x = cx + out * (R - inset), y = l === r ? cy : (s ? r.base : l.base) / F - at;
          if (at > legs[s]) { const turn = (at - legs[s]) / half * Math.PI / 2; x = cx + out * (R - inset) * Math.cos(turn); y = cy - (Ry - inset) * Math.sin(turn); }
          if (R > inset) g.fillRect(Math.round(x), Math.round(y), 1, 1);
        }
      });
    };
    let done = 0;
    const LONG = start + NOTES * BEAT + 2.6;
    if (d.calm) { side(0, 0, 1); side(1, 0, 1); done = 1; }
    c.add((ctx, t) => {
      const p = clamp((Math.floor((t - start) / BEAT * 3) + 1) / (NOTES * 3), 0, 1);
      if (p > done) { side(0, done, p); side(1, done, p); done = p; }
      ctx.globalAlpha = Math.min(d.calm ? clamp(t / 0.6, 0, 1) : 1, clamp((LONG - t) / 0.7, 0, 1));
      ctx.drawImage(sheet, 0, 0);
      return t < LONG;
    });
  }
}
