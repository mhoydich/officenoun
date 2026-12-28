/* The stamps layer. Anybody can stamp the wall, and everybody who's in sees it land in the same place.
   It goes behind today's Noun, because a Noun never gets covered.
   The stamps are the office's own, carved for /stamps/. The build copies them out of that page, so new ones turn up here too. CC0. */
const CARVED = /*{stamps}*/[];
const TRAY = ["APPROVED", "Daisy", "Frog", "Heart", "OUT TO LUNCH", "Cat", "THANK YOU", "Butterfly", "Snail", "Star", "OFFICE NOUN post", "Mushroom"]
  .map((name) => CARVED.findIndex((s) => s.n === name)).filter((k) => k >= 0);
const ADMITTED = CARVED.findIndex((s) => s.n === "THE OFFICE" && s.tray === "Passport");
const INKS = [{ name: "red", light: "#c62a1e", dark: "#ff8f83" }, { name: "blue", light: "#1f3fae", dark: "#a9b9ff" }, { name: "green", light: "#1d6b46", dark: "#86dcae" }, { name: "marigold", light: "#b96f00", dark: "#ffc94d" }];
const MOST = { perPerson: 12, all: 60, kept: 40 }; // the oldest go first
// On the card, date and day number both follow the office's Pacific calendar.
const dayOf = (t = Date.now()) => OfficeNoun.dayNumber("1970-01-01", "America/Los_Angeles", new Date(t)) - 1;

/* one print, with a bit of ink missing, the way a real one comes out */
function inked(k, color, day, seed, px = 400) {
  const c = el("canvas"), x = c.getContext("2d"), rnd = dice({ x: seed, y: 0.37, hue: k });
  c.width = c.height = px;
  x.scale(px / 400, px / 400);
  x.save();
  CARVED[k].draw(x, { d: day });
  x.restore();
  x.globalAlpha = 1;
  if (seed) {
    x.globalCompositeOperation = "destination-out";
    const side = rnd() * Math.PI * 2, worn = 0.2 + rnd() * 0.3;
    for (let i = 0; i < 700; i++) {
      const px0 = rnd() * 400, py0 = rnd() * 400, edge = ((px0 - 200) * Math.cos(side) + (py0 - 200) * Math.sin(side)) / 200;
      if (rnd() > Math.max(0, edge) * worn + 0.05) continue;
      x.globalAlpha = 0.4 + rnd() * 0.6;
      x.beginPath();
      x.arc(px0, py0, 1.5 + rnd() * 4.5, 0, 7);
      x.fill();
    }
    x.globalAlpha = 1;
  }
  x.globalCompositeOperation = "source-in";
  x.fillStyle = color;
  x.fillRect(0, 0, 400, 400);
  return c;
}

class StampLayer {
  constructor(desk, node) {
    this.desk = desk;
    this.node = node;
    this.prints = [];
    this.retracted = new Set();
    this.on = store.get("on:desk:stamps") !== "0";
    node.hidden = !this.on;
  }
  show(on) { this.on = on; this.node.hidden = !on; store.set("on:desk:stamps", on ? "1" : "0"); }

  /* a stamp by the Noun's elbow is by its elbow on every screen: the middle of the page is measured from the Noun, and the sides from the edges */
  marks() {
    const d = this.desk, r = d.root.getBoundingClientRect(), p = d.dom.portrait.getBoundingClientRect(), at = [0, 0.3, 0.7, 1], down = [0, 0.14, 0.7, 1];
    return { across: [at, [0, p.left - r.left, p.right - r.left, r.width]], down: [down, [0, p.top - r.top, p.bottom - r.top, d.floor]], wide: p.width };
  }
  static slide(v, from, to) {
    let i = 0;
    while (i < 2 && v > from[i + 1]) i++;
    return to[i] + (v - from[i]) / (from[i + 1] - from[i] || 1) * (to[i + 1] - to[i]);
  }
  toShared(x, y) { const m = this.marks(); return { x: clamp(StampLayer.slide(x, m.across[1], m.across[0]), 0, 1), y: clamp(StampLayer.slide(y, m.down[1], m.down[0]), 0, 1) }; }
  toHere({ x, y }) { const m = this.marks(); return { x: StampLayer.slide(x, ...m.across), y: StampLayer.slide(y, ...m.down) }; }
  size(k) { return Math.round(this.marks().wide * (CARVED[k].tray === "Passport" ? 0.56 : CARVED[k].tray === "Office" ? 0.46 : 0.34)); }
  // Keep the date clear of the props, and ink clear of the title and bar.
  where(p) {
    const d = this.desk, w = d.w, here = this.toHere(p), mark = this.marks();
    let s = this.size(p.k);
    const visit = p.k === ADMITTED;
    const top = mark.down[1][1], wide = mark.wide;
    if (visit && w < 800) {
      const space = (w - wide * .64) / 2;
      s = Math.min(s, space - 8);
      return { s, x: p.day === dayOf() ? w - space / 2 : space / 2, y: top + wide * (w < 620 ? .12 : .35) };
    }
    if (visit) {
      // Wide-screen speech is to the right. Leave a place for the date below it.
      s = Math.min(s, (w - wide * 1.38) / 2 - 26);
      const x = w - s * .56 - Math.min(32, w * .015);
      return { s, x, y: Math.max(here.y, top + 182 + .46 * s) };
    }
    const half = s * (visit || CARVED[p.k].tray === "Office" ? .54 : .48);
    return { s, x: clamp(here.x, half, w - half), y: clamp(here.y, 58 + half, d.floor - half) };
  }
  // Keyboard and double-tap placements prefer the clearest patch of wall.
  // An explicit pointer placement always wins, even if two impressions overlap.
  freeSpot(k) {
    const d = this.desk, r = d.root.getBoundingClientRect(), size = this.size(k), half = size * .54;
    const avoid = [];
    for (const node of d.root.querySelectorAll(".office-title,.day,.traits,.desk,.prop,.clock,.bubble,.stage:not(.wide) .window")) {
      const b = node.getBoundingClientRect();
      if (b.width && b.height) avoid.push([b.left - r.left, b.top - r.top, b.right - r.left, b.bottom - r.top, 5]);
    }
    const taken = this.prints.slice();
    if (!taken.some((p) => p.k === ADMITTED)) taken.push(this.whereToday(dayOf()));
    for (const p of taken) {
      const { x, y, s } = this.where(p), a = s / 2;
      avoid.push([x - a, y - a, x + a, y + a, p.k === ADMITTED ? 8 : 1]);
    }
    const edge = half + 6, top = 102 + half, bottom = Math.max(top, d.floor - d.size - half - 12);
    const inner = Math.max(edge, (d.w - this.marks().wide * .84) / 2 - half);
    let best = Infinity, at;
    for (const side of [0, 1]) for (let row = 0; row < 13; row++) for (let col = 0; col < 5; col++) {
      const gap = edge + (inner - edge) * col / 4;
      const x = side ? d.w - gap : gap, y = top + (bottom - top) * row / 12;
      let cost = Math.random();
      for (const [l, t, right, b, weight] of avoid) {
        const across = Math.min(right + 5, x + half) - Math.max(l - 5, x - half);
        const down = Math.min(b + 5, y + half) - Math.max(t - 5, y - half);
        cost += Math.max(0, across) * Math.max(0, down) * weight;
      }
      if (cost < best) { best = cost; at = { x, y }; }
    }
    return this.toShared(at.x, at.y);
  }
  color(ink) { return INKS[ink][this.desk.part === "night" ? "dark" : "light"]; }

  /* print: { by, n, k, ink, x, y, turn, day } */
  add(print) {
    if (this.retracted.has(print.by + ":" + print.n) || this.prints.some((p) => p.by === print.by && p.n === print.n)) return null;
    const p = { ...print, node: el("span", "print") };
    this.prints.push(p);
    this.node.append(p.node);
    this.draw(p);
    const theirs = this.prints.filter((q) => q.by === p.by);
    if (theirs.length > MOST.perPerson) this.drop(theirs[0]);
    if (this.prints.length > MOST.all) this.drop(this.prints[0]);
    return p;
  }
  draw(p) {
    const { s, x, y } = this.where(p), art = inked(p.k, this.color(p.ink), p.day, 0.1 + ((p.x * 7.1 + p.y * 3.3) % 1) * 0.8, Math.min(400, Math.round(s * 2)));
    p.node.replaceChildren(art);
    p.node.style.cssText = `width:${s}px;height:${s}px;left:${x}px;top:${y}px;rotate:${p.turn}deg`;
  }
  redraw() { for (const p of this.prints) this.draw(p); }
  drop(p) {
    this.prints = this.prints.filter((q) => q !== p);
    go(p.node, [{ opacity: 1 }, { opacity: 0 }], { duration: 500 }).then(() => p.node.remove());
  }
  takeBack(by, n) {
    // An undo can beat the animation or a late joiner's queued copy to the wall.
    if (n != null) {
      this.retracted.add(by + ":" + n);
      if (this.retracted.size > 100) this.retracted.delete(this.retracted.values().next().value);
    }
    const p = this.prints.findLast((q) => q.by === by && q.k !== ADMITTED && (n == null || q.n === n)); // you can't take back having come in
    if (p) this.drop(p);
    return p;
  }
  clear() { this.prints = []; this.retracted.clear(); this.node.replaceChildren(); }

  /* yours are kept on this device and nowhere else */
  kept() {
    let list = [];
    try { list = JSON.parse(store.get("on:desk:prints")) || []; } catch { /* nothing kept, or it's been scribbled on */ }
    const ok = (p) => p && (TRAY.includes(p.k) || p.k === ADMITTED) && Number.isInteger(p.ink) && INKS[p.ink] &&
      [p.x, p.y].every((v) => Number.isFinite(v) && v >= 0 && v <= 1) && Number.isFinite(p.turn) &&
      Math.abs(p.turn) <= 180 && Number.isInteger(p.day) && p.day >= 0 && p.day < 1e6;
    return Array.isArray(list) ? list.filter(ok).slice(-MOST.kept) : [];
  }
  keep(list) { store.set("on:desk:prints", JSON.stringify(list.slice(-MOST.kept).map(({ k, ink, x, y, turn, day }) => ({ k, ink, x: +x.toFixed(4), y: +y.toFixed(4), turn, day })))); }
  bringBack() {
    const mine = this.kept(), stamps = mine.filter((p) => p.k !== ADMITTED).slice(-MOST.perPerson + 3), visits = mine.filter((p) => p.k === ADMITTED && p.day === dayOf()).slice(-1);
    [...visits, ...stamps].forEach((p, n) => this.add({ ...p, by: "kept", n }));
    return visits.some((p) => p.day === dayOf());
  }
  /* One admission mark for the current office day. */
  whereToday(day) {
    const roll = dice({ x: (day % 97) / 97, y: 0.5, hue: day % 360 });
    return { k: ADMITTED, ink: day % 3, x: .89 + roll() * .045, y: .43 + roll() * .12, turn: Math.round((roll() - .5) * 27), day };
  }
  admit(p) {
    this.keep([...this.kept().filter((q) => q.k !== ADMITTED || q.day !== p.day), p]);
    return this.add({ ...p, by: "kept", n: "admitted:" + p.day });
  }
}

/* somewhere sensible on the wall, to one side of today's Noun */
function anyStamp() {
  const side = Math.random() < 0.5 ? 0.04 + Math.random() * 0.22 : 0.74 + Math.random() * 0.22;
  return { x: side, y: 0.14 + Math.random() * 0.62, hue: 180 + Math.round((Math.random() - 0.5) * 44), more: [TRAY[Math.floor(Math.random() * TRAY.length)], Math.floor(Math.random() * INKS.length), Math.floor(Date.now() / 100) % 1e9] };
}
