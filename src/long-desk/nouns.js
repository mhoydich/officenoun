/* A whole Noun that can look left, look right, blink, and sit in the dark. Uses the site's own drawings. CC0. */
const HANDMADE = /*{handmade}*/{}; // the first ten were drawn by hand. the build copies them out of public/nouns
const LENSES = [11, 18]; // the two eyes start at these columns in every pair of office glasses, four wide
const LENS_ROWS = [12, 13, 14, 15];
const isLens = (x, y) => y > 11 && y < 16 && LENSES.some((l) => x >= l && x < l + 4);
const FACES = new Map();

function gridOf(n) {
  const noun = OfficeNoun.forDay(n);
  if (noun.grid) return { grid: noun.grid, text: noun.description };
  const [colors, rows] = HANDMADE[noun.name];
  return { grid: rows.map((row) => [...row].map((c) => (c === "." ? null : colors[c.charCodeAt(0) - 65]))), text: noun.description };
}

/* most of the way to midnight blue */
function dim(color) {
  const v = parseInt(color.slice(1), 16), mix = (part, to) => Math.round(part * 0.13 + to * 0.87);
  return `rgb(${mix(v >> 16, 13)} ${mix((v >> 8) & 255, 17)} ${mix(v & 255, 36)})`;
}

function face(n) {
  n = Math.max(1, Math.floor(n));
  if (FACES.has(n)) return FACES.get(n);
  const { grid, text } = gridOf(n);
  const turned = (g) => { for (const x of LENSES) for (const y of LENS_ROWS) g[y].splice(x, 4, ...g[y].slice(x, x + 4).reverse()); };
  const closed = (g) => { for (const x of LENSES) for (const y of LENS_ROWS) for (let i = x; i < x + 4; i++) g[y][i] = y === 14 ? "#17171b" : g[11][i]; };
  const paint = (change, dark) => {
    const g = grid.map((row) => row.slice());
    change?.(g);
    const c = el("canvas");
    c.width = c.height = 32;
    const ctx = c.getContext("2d");
    g.forEach((row, y) => row.forEach((color, x) => {
      if (!color) return;
      ctx.fillStyle = dark && !(change !== closed && isLens(x, y)) ? dim(color) : color;
      ctx.fillRect(x, y, 1, 1);
    }));
    return c;
  };
  const set = (dark) => ({ right: paint(null, dark), left: paint(turned, dark), shut: paint(closed, dark) });
  let night;
  const f = { text, on: (x, y) => Boolean(grid[y]?.[x]), day: set(false), get night() { return night ||= set(true); } };
  FACES.set(n, f);
  return f;
}

class Noun {
  constructor(n, cls = "noun") {
    this.canvas = el("canvas", cls);
    this.canvas.width = this.canvas.height = 32;
    this.dir = "right"; // the way every Noun looks when nothing's going on
    this.is(n);
  }
  is(n) { this.n = n; this.face = face(n); this.paint(); }
  paint() {
    const g = this.canvas.getContext("2d"), set = this.dark ? this.face.night : this.face.day;
    g.clearRect(0, 0, 32, 32);
    g.drawImage(set[this.shut || this.asleep ? "shut" : this.dir], 0, 0);
  }
  look(dir) { if (dir !== this.dir) { this.dir = dir; this.paint(); } }
  blink(times = 1) {
    if (this.shut || this.asleep) return;
    this.shut = true;
    this.paint();
    setTimeout(() => { this.shut = false; this.paint(); if (times > 1) setTimeout(() => this.blink(times - 1), 170); }, 130);
  }
  sleep(on) { this.asleep = on; this.paint(); }
  lights(on) { this.dark = !on; this.paint(); }
  hop(high = 8, calm = false) {
    if (calm) { this.blink(); return; }
    this.canvas.animate([{ transform: "translateY(0)" }, { transform: `translateY(${-high}px)` }, { transform: "translateY(0)" }], { duration: 300, easing: "steps(5, end)" });
  }
}
