/* The things on the desk. Each one is { id, label, icon, play(stage, hit) }, and play runs once on everybody's screen. CC0.
   stage: { layer, width, height, seat(nounId) -> {x, y}, audio: {ctx, out} or null, calm, and a few extras (chunky, people, floor, desk, stamps) }
   hit:   { x, y, hue, nounId, mine }   x and y run 0 to 1 across the stage. the stamp also gets more: [which one, ink, count] */
const THINGS = [];

/* a circle made of whole pixels */
function ring(g, cx, cy, r) {
  let x = r, y = 0, e = 1 - r;
  while (x >= y) {
    for (const [a, b] of [[x, y], [y, x], [-y, x], [-x, y], [-x, -y], [-y, -x], [y, -x], [x, -y]]) g.fillRect(cx + a, cy + b, 1, 1);
    y++;
    if (e < 0) e += 2 * y + 1; else { x--; e += 2 * (y - x) + 1; }
  }
}

/* ---- the bell: everybody looks up ---- */
THINGS.push({
  id: "bell", label: "bell", does: "ring the bell", said: "rang the bell", icon: () => picture(ART.bell),
  play(stage, hit) {
    const { x, y } = stage.seat(hit.nounId), F = stage.chunky.fat, a = stage.audio;
    for (const [k, gain, dur] of [[1, 0.3, 1.9], [2.01, 0.12, 1.2], [2.76, 0.16, 0.9], [5.4, 0.06, 0.35]]) tone(a, { f: 1320 * k, gain, dur });
    noise(a, { from: 5200, q: 0.8, dur: 0.02, gain: 0.25 });
    stage.people.look(x);
    stage.later(90, () => stage.people.hop());
    if (stage.calm) return;
    const reach = clamp(stage.width / F * 0.16, 26, 44);
    stage.chunky.add((g, t) => {
      for (let i = 0; i < 3; i++) {
        const p = (t - i * 0.16) / 0.85;
        if (p <= 0 || p >= 1) continue;
        g.globalAlpha = p < 0.55 ? 1 : 1 - (p - 0.55) / 0.45;
        g.fillStyle = i % 2 ? "#fffaf0" : "#ffc110";
        ring(g, Math.round(x / F), Math.round(y / F), Math.round(5 + p * reach));
      }
      return t < 1.25;
    });
  },
});

/* ---- the paper plane: it lands in front of somebody, and everybody watches it go ---- */
const FLYER = [
  "kkk..........",
  "kwwkkk.......",
  ".kwwwwkkk....",
  ".kwwwwwwwkkk.",
  "..kGGGGGGGGGk",
  "..kwwwwwkkkk.",
  "..kwwkkk.....",
  "..kkk........",
];
THINGS.push({
  id: "plane", label: "plane", does: "throw a paper plane", said: "threw a paper plane", icon: () => picture(ART.plane),
  play(stage, hit) {
    const F = stage.chunky.fat, from = stage.seat(hit.nounId), roll = dice(hit), w = stage.width, a = stage.audio;
    const others = stage.people.others(hit.nounId), catcher = others.length ? others[Math.floor(hit.x * others.length) % others.length] : null;
    const to = catcher === null ? stage.desk() : stage.inFront(catcher), high = stage.height * (0.08 + 0.16 * roll()), over = to.x >= from.x ? 1 : -1;
    // up, once round the room, and down
    const P = [[from.x, from.y], [from.x + over * w * 0.5, high], [clamp(to.x + over * w * 0.42, 40, w - 40), high * 0.7 + 30], [to.x, to.y]];
    const at = (p) => { const q = 1 - p; return [0, 1].map((i) => q * q * q * P[0][i] + 3 * q * q * p * P[1][i] + 3 * q * p * p * P[2][i] + p * p * p * P[3][i]); };
    noise(a, { from: 420, to: 1500, q: 1.4, dur: 0.9, gain: 0.2, attack: 0.25 });
    noise(a, { from: 1300, to: 300, q: 1.6, at: 0.8, dur: 1.1, gain: 0.13, attack: 0.3 });
    noise(a, { from: 2600, q: 2, at: 1.95, dur: 0.05, gain: 0.14 });
    const flyer = picture(FLYER), LONG = stage.calm ? 0.01 : 1.95, REST = 3.4;
    let landed = false;
    stage.chunky.add((g, t) => {
      const p = clamp(t / LONG, 0, 1), e = clamp(p < 0.5 ? 1.8 * p * p + p * 0.1 : 1 - (1 - p) * (1 - p) * 1.8 - (1 - p) * 0.1, 0, 1);
      if (p < 1) {
        const [x, y] = at(e), [nx, ny] = at(clamp(e + 0.02, 0, 1)), [bx, by] = at(clamp(e - 0.02, 0, 1)), turn = Math.atan2(ny - by, nx - bx);
        g.fillStyle = stage.dark ? "#fffaf0" : "#575965";
        for (let i = 3; i < 11; i += 2) {
          const back = e - i * 0.022;
          if (back <= 0) continue;
          const [tx, ty] = at(back);
          g.globalAlpha = 0.5 - i * 0.04;
          g.fillRect(Math.round(tx / F), Math.round(ty / F), 1, 1);
        }
        g.globalAlpha = 1;
        g.translate(Math.round(x / F), Math.round(y / F));
        g.rotate(Math.round(turn / (Math.PI / 12)) * Math.PI / 12);
        if (Math.abs(turn) > Math.PI / 2) g.scale(1, -1);
        g.imageSmoothingEnabled = false;
        g.drawImage(flyer, -6, -4);
        stage.people.look(x);
        return true;
      }
      if (!landed) { landed = true; stage.people.look(to.x); if (catcher !== null) stage.people.hop(catcher); }
      const left = LONG + REST - t;
      g.globalAlpha = clamp(left / 0.5, 0, 1);
      g.translate(Math.round(to.x / F), Math.round(to.y / F) - 3);
      if (over < 0) g.scale(-1, 1);
      g.imageSmoothingEnabled = false;
      g.drawImage(flyer, -6, -4);
      return left > 0;
    });
  },
});

/* ---- coffee and the brass lamp from the window desk ---- */
THINGS.push({
  id: "coffee", label: "coffee", does: "pour coffee", said: "poured coffee", icon: () => picture(ART.coffee),
  play(stage, hit) {
    const a = stage.audio, F = stage.chunky.fat, s = stage.seat(hit.nounId), rand = dice(hit);
    const x = Math.round(clamp(s.x / F, 10, stage.width / F - 10)), y = Math.round((s.y - 48) / F);
    noise(a, { from: 450, to: 1500, q: 2, dur: 1.1, gain: .28, attack: .28 });
    for (let i = 0; i < 8; i++) {
      const f = 240 + 240 * rand() + 34 * i;
      tone(a, { f, to: f * 1.5, gain: .11, dur: .065, at: .12 + i * .08 + rand() * .04 });
    }
    for (const f of [1047, 2145]) tone(a, { f, dur: .43, at: .94, gain: .11 });
    stage.people.look(s.x);
    const mug = picture(ART.coffee.slice(4));
    stage.chunky.add((g, t) => {
      g.globalAlpha = clamp(t * 5, 0, 1) * clamp((3.4 - t) * 2, 0, 1);
      const base = y - (stage.calm ? 7 : Math.round(7 * clamp(t * 3, 0, 1)));
      g.drawImage(mug, x - 8, base - mug.height);
      for (let j = -1; j <= 1; j++) for (let i = 0; i < 3; i++) {
        const progress = (i / 3 + j * .12 + (stage.calm ? .23 : t * .68) + 2) % 1;
        g.fillStyle = stage.dark ? "#fffaf0" : "#fff";
        const sway = Math.sin(progress * 7 + j) * 1.3;
        g.fillRect(Math.round(x + j * 3 + sway), Math.round(base - 12 - progress * 12), 1, 2);
      }
      return t < 3.4;
    });
  }
});
THINGS.push({
  id: "lamp", label: "lamp", does: "warm the desk lamp", said: "lit the lamp", icon: () => picture(ART.lamp),
  play(stage) {
    const a = stage.audio;
    stage.warm();
    noise(a, { from: 3200, q: 2, dur: .04, gain: .25 });
    noise(a, { from: 1450, q: 1, dur: .06, gain: .28, at: .11 });
    [48, 55, 64, 71, 74].forEach((n, i) => tone(a, { f: midi(n), at: .15 + i * .08, dur: 2.8, gain: .13, attack: .13 }));
  }
});

/* ---- the hole punch: the office's own confetti ---- */
const PAPER = ["#fffaf0", "#fffaf0", "#f3dfae", "#ffc110", "#e9265c", "#5648ed", "#34ac80"];
THINGS.push({
  id: "punch", label: "punch", long: "hole punch", does: "empty the hole punch", said: "emptied the hole punch", icon: () => picture(ART.punch),
  play(stage, hit) {
    const F = stage.chunky.fat, s = stage.seat(hit.nounId), roll = dice(hit), a = stage.audio, floor = stage.floor / F, G = 95;
    for (const at of [0, 0.13]) {
      noise(a, { from: 1900, q: 1.2, at, dur: 0.035, gain: 0.4 });
      tone(a, { f: 170, to: 70, at, dur: 0.09, gain: 0.35, type: "triangle" });
    }
    noise(a, { from: 5200, to: 3000, type: "highpass", at: 0.2, dur: 1.1, gain: 0.05, attack: 0.15 });
    const lean = (stage.width / 2 - s.x) / stage.width, many = stage.calm ? 26 : clamp(Math.round(stage.width / 7), 60, 130);
    const bits = Array.from({ length: many }, () => {
      const up = 0.45 + 0.55 * roll(), side = roll() - 0.5;
      return {
        vx: (side * 0.95 + lean * 0.8) * stage.width / F * 0.62, vy: -up * Math.sqrt(2 * G * (stage.height * 0.8) / F),
        color: PAPER[Math.floor(roll() * PAPER.length)], big: roll() > 0.55 ? 2 : 1, sway: roll() * 6.3, wide: 2 + roll() * 4,
        rest: floor - 1 - Math.floor(roll() * 2), late: roll() * 0.12, x: roll(),
      };
    });
    const sx = s.x / F, sy = s.y / F, across = stage.width / F;
    stage.people.look(s.x);
    if (stage.calm) {
      stage.chunky.add((g, t) => {
        g.globalAlpha = clamp(t / 0.6, 0, 1) * clamp((4 - t) / 0.8, 0, 1);
        for (const b of bits) { g.fillStyle = b.color; g.fillRect(Math.round(b.x * across), Math.round(b.rest), b.big, b.big); }
        return t < 4;
      });
      return;
    }
    stage.chunky.add((g, t) => {
      g.globalAlpha = clamp((4.9 - t) / 0.8, 0, 1);
      for (const b of bits) {
        const since = t - b.late, top = -b.vy / G;
        if (since < 0) continue;
        let x, y;
        if (since < top) { x = sx + b.vx * since * (1 - since / top * 0.35); y = sy + b.vy * since + G * since * since / 2; }
        else {
          const down = since - top;
          x = sx + b.vx * top * 0.65 + (Math.sin(down * 2.1 + b.sway) - Math.sin(b.sway)) * b.wide;
          y = sy + b.vy * top / 2 + down * 22 + Math.min(down, 0.4) * 12;
        }
        g.fillStyle = b.color;
        g.fillRect(Math.round(x), Math.round(Math.min(y, b.rest)), b.big, b.big);
      }
      return t < 4.9;
    });
  },
});

/* ---- the copier: five of whoever pressed it ---- */
THINGS.push({
  id: "copier", label: "copier", does: "photocopy yourself", said: "photocopied themselves", saidYou: "photocopied yourself", icon: () => picture(ART.copier),
  play(stage, hit) {
    const a = stage.audio, s = stage.seat(hit.nounId), roll = dice(hit), SHEETS = 5, W = stage.width;
    tone(a, { f: 74, dur: 1.5, gain: 0.12, type: "sawtooth", attack: 0.2 });
    noise(a, { from: 500, to: 1500, q: 3, dur: 0.75, gain: 0.12, attack: 0.1 });
    noise(a, { from: 1500, to: 500, q: 3, at: 0.75, dur: 0.7, gain: 0.12, attack: 0.1 });
    stage.people.look(s.x);
    if (!stage.calm) {
      const bar = el("i", "fx-scan");
      bar.style.top = stage.floor + "px";
      stage.layer.append(bar);
      go(bar, [{ transform: "translateX(-60px)" }, { transform: `translateX(${W + 60}px)` }], { duration: 850, easing: "linear" }).then(() => bar.remove());
    }
    for (let i = 0; i < SHEETS; i++) {
      noise(a, { from: 3400, to: 1800, q: 0.9, at: 0.45 + i * 0.17, dur: 0.09, gain: 0.16 });
      const sheet = el("span", "fx-sheet"), copy = new Noun(hit.nounId || stage.today, "copy");
      sheet.append(copy.canvas);
      stage.back.append(sheet);
      const wide = 82, x1 = clamp((i + 0.25 + roll() * 0.5) / SHEETS * W - wide / 2, 4, W - wide - 4), y1 = stage.height * (0.05 + roll() * 0.2), y2 = stage.floor - 92;
      const tilt = (roll() - 0.5) * 50, sway = 26 + roll() * 26, at = (x, y, r, k = 1) => `translate(${clamp(x, 2, W - wide - 2)}px, ${y}px) rotate(${r}deg) scale(${k})`;
      const calm = [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }];
      if (stage.calm) sheet.style.transform = at(x1, stage.height * 0.3 + roll() * 60, tilt * 0.3);
      go(sheet, stage.calm ? calm : [
        { transform: at(s.x - wide / 2, s.y - 20, 0, 0.2), opacity: 1, offset: 0, easing: "cubic-bezier(.15,.7,.4,1)" },
        { transform: at(x1, y1, tilt), opacity: 1, offset: 0.2, easing: "ease-in-out" },
        { transform: at(x1 + sway, y1 + (y2 - y1) * 0.3, -tilt * 0.6), offset: 0.42, easing: "ease-in-out" },
        { transform: at(x1 - sway * 0.8, y1 + (y2 - y1) * 0.66, tilt * 0.5), offset: 0.64, easing: "ease-in-out" },
        { transform: at(x1, y2, tilt * 0.12), opacity: 1, offset: 0.84 },
        { transform: at(x1, y2, tilt * 0.12), opacity: 0, offset: 1 },
      ], stage.calm ? { duration: 3600 } : { duration: 3500 + roll() * 500, delay: 300 + i * 120 }).then(() => sheet.remove());
    }
  },
});

/* ---- the stamp: you pick it up, and it lands where you put it. the prints stay on the stamps layer ---- */
/* the rubber stamp coming down from above. says how long until it hits */
function stampDown(stage, x, y) {
  if (stage.calm) return 0;
  const tool = picture(ART.stamp, "px fx-tool");
  tool.style.left = x + "px";
  tool.style.top = y + "px";
  stage.back.append(tool);
  go(tool, [
    { transform: "translate(-50%,-260%)", opacity: 0 }, { transform: "translate(-50%,-200%)", opacity: 1, offset: 0.2 },
    { transform: "translate(-50%,-72%)", offset: 0.36, easing: "steps(1,end)" }, { transform: "translate(-50%,-72%)", offset: 0.55 }, { transform: "translate(-50%,-230%)", opacity: 0 },
  ], { duration: 600 }).then(() => tool.remove());
  return 210;
}
THINGS.push({
  id: "stamp", label: "stamp", does: "pick up the stamp", said: "stamped something", icon: () => picture(ART.stamp),
  play(stage, hit) {
    const [k, ink, n] = hit.more, a = stage.stamps.on ? stage.audio : null, at = stage.stamps.where({ ...hit, k }), wait = hit.mine || !stage.stamps.on ? 0 : stampDown(stage, at.x, at.y);
    tone(a, { f: 150, to: 46, at: wait / 1000, dur: 0.16, gain: 0.7 });
    noise(a, { from: 900, q: 0.7, type: "lowpass", at: wait / 1000, dur: 0.05, gain: 0.5 });
    const land = () => {
      stage.stamps.add({ by: hit.key, shared: hit.shared, n, k, ink, x: hit.x, y: hit.y, turn: hit.hue - 180, day: dayOf() });
      if (stage.stamps.on && !stage.calm) stage.thud();
    };
    if (wait) stage.later(wait, land); else land();
    stage.people.look(at.x);
  },
});

/* ---- the lights: somebody got the lights, and now it's only eyes. press again to put them back on ---- */
THINGS.push({
  id: "lights", label: "lights", does: "get the lights", said: "got the lights", icon: () => picture(ART.lights),
  play(stage) {
    const a = stage.audio;
    noise(a, { from: 3600, q: 3, dur: 0.012, gain: 0.5 });
    noise(a, { from: 2200, q: 3, at: 0.05, dur: 0.016, gain: 0.4 });
    tone(a, { f: 240, at: 0.05, dur: 0.05, gain: 0.12 });
    if (stage.lights.flip()) for (let i = 0; i < 6; i++) noise(a, { from: 1500 - i * 90, q: 2, at: 0.05 + i * 0.035, dur: 0.03, gain: 0.16 });
  },
});

const BAR_KEYS = ["bell", "stamp", "coffee", "plane", "lamp", "punch", "copier", "lights"];
THINGS.sort((a, b) => BAR_KEYS.indexOf(a.id) - BAR_KEYS.indexOf(b.id));
