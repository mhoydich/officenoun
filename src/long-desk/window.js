/* The window behind today's Noun. The sky goes by the visitor's own clock, and the blind goes up when they come in.
   The skyline and the blind are Astra's idea. Drawn once for each size, in fat pixels, and nothing runs after that. CC0. */
const SKIES = {
  morning: {
    sky: ["#c3dcef", "#d3e3ec", "#e6e6e0", "#f6e4cc", "#fbd8b0"],
    far: ["#bccadd", "#d5dfe9"], mid: ["#9fb0cd", "#c3d0e2"], near: ["#7c8fb4", "#a9b8d2"], lit: "#ffe7a0", lights: 0.05,
    sun: { x: 0.86, y: 0.3, r: 9, color: "#ffd36b", halo: "#fff0c4" }, clouds: "#fffaf0",
  },
  afternoon: {
    sky: ["#a3d2f0", "#b4dbf4", "#c6e4f5", "#d8edf4", "#e8f2ee"],
    far: ["#b3cbe0", "#cfe0ec"], mid: ["#92add0", "#b9cfe4"], near: ["#6f8ab5", "#9eb6d6"], lit: "#ffe7a0", lights: 0.03,
    sun: { x: 0.87, y: 0.2, r: 10, color: "#ffc93f", halo: "#fff0a8" }, clouds: "#fffaf0",
  },
  evening: {
    sky: ["#8f86c0", "#b98fb9", "#dd9aa6", "#f3b08c", "#ffcf90"],
    far: ["#a58ab4", "#b89cc0"], mid: ["#7f70a4", "#9685b5"], near: ["#5b5488", "#726a9e"], lit: "#ffe08a", lights: 0.42,
    sun: { x: 0.84, y: 0.62, r: 12, color: "#ffe08a", halo: "#ffd0a0" }, clouds: "#f6c3b4",
  },
  night: {
    sky: ["#22306a", "#283873", "#2f417e", "#374b89", "#415694"],
    far: ["#2f3f78", "#384a86"], mid: ["#263263", "#2e3b70"], near: ["#1b2450", "#232e5e"], lit: "#ffd36b", lights: 0.46,
    // the moon sits right behind today's Noun, in the grey the site always draws them on, so every head stands out
    moon: { r: 31, color: "#d5d7e1", spot: "#c3c6d4" }, stars: "#ffeecb",
  },
};
/* what falls on the wall under it: the color, how strong, and how far it leans for every step down */
const FALLS = { morning: ["#fff2c9", 0.8, -0.9], afternoon: ["#fffdf2", 0.62, -0.7], evening: ["#ffc489", 0.6, -1.5], night: ["#7f95e6", 0.2, 0] };
const PANES = [[0.012, 0.228], [0.272, 0.728], [0.772, 0.988]];
const CLOUD = ["......xxxx........", "...xxxxxxxx..xx...", ".xxxxxxxxxxxxxxxx.", "xxxxxxxxxxxxxxxxxx"];

class OfficeWindow {
  constructor(node, light, fat = 4) {
    this.node = node;
    this.light = light;
    this.fall = el("canvas");
    light.append(this.fall);
    this.fat = fat;
    this.view = el("canvas", "view");
    this.blind = el("div", "blind");
    node.append(this.view, this.blind);
  }

  draw(part) {
    const pixel = this.node.clientWidth > 200 ? this.fat : 1.5;
    const w = Math.round(this.node.clientWidth / pixel), h = Math.round(this.node.clientHeight / pixel);
    if (w < 10 || h < 10 || this.drawn === `${part} ${w} ${h}`) return;
    this.drawn = `${part} ${w} ${h}`;
    this.view.width = w;
    this.view.height = h;
    const g = this.view.getContext("2d"), look = SKIES[part];
    const box = (x, y, wide, high, color) => { g.fillStyle = color; g.fillRect(Math.round(x), Math.round(y), Math.round(wide), Math.round(high)); };
    const round = (cx, cy, r, color) => { for (let y = -r; y <= r; y++) { const half = Math.round(Math.sqrt(r * r - y * y)); box(cx - half, cy + y, half * 2 + 1, 1, color); } };
    let seed = 4509; // always the same town
    const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };

    const bands = look.sky.length;
    look.sky.forEach((color, i) => box(0, h * i / bands, w, h / bands + 1, color));
    if (look.stars) for (let i = 0; i < w * h / 230; i++) box(rand() * w, rand() * h * 0.62, 1, 1, look.stars);
    if (look.moon) {
      const r = Math.min(look.moon.r, Math.round(w * 0.24)), cx = Math.round(w / 2), cy = Math.round(h * 0.47);
      round(cx, cy, r, look.moon.color);
      for (const [x, y, s] of [[-0.76, -0.12, 0.1], [0.72, 0.18, 0.13], [0.62, -0.42, 0.07], [-0.6, 0.46, 0.08]]) round(cx + Math.round(x * r), cy + Math.round(y * r), Math.max(1, Math.round(s * r)), look.moon.spot);
    }
    if (look.sun) {
      const cx = Math.round(w * look.sun.x), cy = Math.round(h * look.sun.y);
      const r = Math.min(look.sun.r, Math.max(2, Math.floor(w * .10)));
      round(cx, cy, r + 2, look.sun.halo);
      round(cx, cy, r, look.sun.color);
    }
    if (look.clouds) for (const [x, y] of [[0.07, 0.16], [0.72, 0.36], [0.2, 0.4]]) CLOUD.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === "x") box(w * x + i, h * y + j, 1, 1, look.clouds); });

    // three rows of buildings, the nearest one last
    [look.far, look.mid, look.near].forEach(([wall, glass], row) => {
      for (let x = -3; x < w;) {
        const wide = Math.round(7 + rand() * 9 + row * 2), top = Math.round(h * (0.5 + row * 0.13) - rand() * h * 0.17);
        if (rand() > 0.6) box(x + wide / 2, top - 4, 1, 4, wall);
        box(x, top, wide, h - top, wall);
        for (let y = top + 2; y < h; y += 3) for (let i = x + 1; i < x + wide - 1; i += 2) { const on = rand() < look.lights; if (on || rand() > 0.35) box(i, y, 1, 1, on ? look.lit : glass); }
        x += wide + (rand() > 0.7 ? 1 : 0);
      }
    });
  }

  /* daylight on the wall, one patch for each pane. having it fall right across the room as you come in is Neon's idea */
  shine(part, wide, high) {
    const bay = this.node.clientWidth > 200;
    const F = bay ? this.fat : 2, w = Math.ceil(wide / F), h = Math.ceil(high / F), left = (wide - this.node.clientWidth) / 2 / F, span = this.node.clientWidth / F, key = `${part} ${w} ${h} ${span}`;
    if (w < 10 || h < 4 || this.lit === key) return;
    this.lit = key;
    this.fall.width = w;
    this.fall.height = h;
    this.fall.style.width = w * F + "px";
    this.fall.style.height = h * F + "px";
    const g = this.fall.getContext("2d"), [color, strong, lean] = FALLS[part];
    g.fillStyle = color;
    for (let y = 0; y < h; y++) {
      g.globalAlpha = strong * (1 - Math.floor(y / h * 6) / 7); // six steps, so it fades the way everything else here is drawn
      if (!bay) {
        const step = wide < 620 ? 19 : 27;
        for (let lane = 0; lane < 16; lane++) {
          const x = lane * step + Math.round((h - y) * .44) - Math.round(h * .24);
          g.globalAlpha = strong * .38 * (1 - lane / 16) * (1 - .55 * y / h);
          g.fillRect(x, y, Math.round(step * .59), 1);
        }
        continue;
      }
      const drift = Math.round(y * lean);
      for (const [a, b] of wide < 620 ? [[0.02, 0.98]] : PANES) { const x0 = Math.round(left + a * span + drift), x1 = Math.round(left + b * span + drift); g.fillRect(x0, y, x1 - x0, 1); }
    }
  }

  /* up when somebody comes in, down when somebody gets the lights */
  async move(up, { calm = false, ms = 900 } = {}) {
    const shut = "translateY(0)", open = "translateY(calc(-100% + 6px))", from = this.up ? open : shut, to = up ? open : shut;
    this.up = up;
    this.blind.style.transform = to;
    this.light.style.clipPath = up ? "inset(0)" : "inset(0 0 100% 0)";
    this.running?.cancel();
    this.falling?.cancel();
    if (from === to || !ms) return;
    this.falling = this.light.animate(calm ? [{ opacity: up ? 0 : 1 }, { opacity: 1 }] : [{ clipPath: up ? "inset(0 0 100% 0)" : "inset(0)" }, { clipPath: up ? "inset(0)" : "inset(0 0 100% 0)" }], { duration: calm ? 300 : ms, delay: up && !calm ? ms * 0.25 : 0, fill: "backwards", easing: calm ? "ease" : "steps(14, end)" });
    this.running = this.blind.animate(calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: from }, { transform: to }], { duration: calm ? 300 : ms, easing: calm ? "ease" : "steps(12, end)" });
    await this.running.finished.catch(() => {});
  }
}

/* The wall clock is also a time-of-day switch. It ticks only when sound is on. */
function wallClock(desk) {
  const clock = desk.root.querySelector(".clock"), g = clock.querySelector("canvas").getContext("2d");
  let next;
  const update = (sound = false) => {
    clearTimeout(next);
    if (document.hidden) return;
    const time = desk.now(), secs = time.getSeconds(), mins = time.getMinutes();
    const part = partOf(time.getHours());
    if (desk.part !== part) {
      desk.part = desk.root.dataset.part = part;
      desk.shine();
      desk.stamps.redraw();
    }
    const label = time.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    clock.title = label + " · change the light";
    clock.setAttribute("aria-label", clock.title);
    g.clearRect(0, 0, 96, 96);
    g.save(); g.translate(48, 48);
    g.fillStyle = "#17171b";
    for (let i = 0; i < 12; i++) {
      g.rotate(Math.PI / 6);
      g.fillRect(-2, -43, 4, i % 3 === 2 ? 9 : 3);
    }
    function hand(turn, length, width, color = "#17171b") {
      g.save(); g.rotate(turn * 2 * Math.PI); g.fillStyle = color;
      g.fillRect(-width / 2, -length, width, length + 5); g.restore();
    }
    hand((time.getHours() + mins / 60) / 12, 21, 5);
    hand(mins / 60, 34, 4);
    if (!desk.calm) hand(secs / 60, 37, 2, "#e9265c");
    g.fillStyle = "#e9265c"; g.fillRect(-3, -3, 6, 6); g.restore();
    if (sound && !desk.quiet && desk.lights.on) {
      noise(desk.sound.for(false, .8), { from: secs % 2 ? 1350 : 1750, q: 2, dur: .03, gain: .055 });
    }
    next = setTimeout(() => update(true), 1000 - Date.now() % 1000);
  };
  document.addEventListener("visibilitychange", () => update());
  update();
  return update;
}

function motes(desk) {
  const dust = desk.root.querySelector(".motes"), rand = dice({ x: .72, y: .19, hue: 31 });
  for (let i = 0; i < 20; i++) {
    const mote = el("i");
    mote.style.left = (3 + rand() * 62) + "%";
    mote.style.top = (16 + rand() * 60) + "%";
    dust.append(mote);
    mote.animate([{ opacity: 0 }, { opacity: .83, offset: .4 }, { opacity: 0, transform: "translate(24px,-36px)" }],
      { duration: 9000 + rand() * 8000, delay: -rand() * 8000, iterations: Infinity, easing: "steps(24)" });
  }
}
