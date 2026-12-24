/* Everything that has to be right: which square is which color, how many, how much thread, how big.
   Pure. The build and the page both use it, so what's baked in is what gets drawn. */
import { unpack } from "../pets/pets.js";

export const HOME = "https://officenoun.xyz/stitch/";
export const PARTS = [["head", "heads"], ["glasses", "glasses"], ["body", "bodies"]];
export const FIRST = { head: "duck", glasses: "square red", body: "blue sky" };
export const slug = (name) => name.replace(/[^a-z0-9]+/gi, "-").toLowerCase();

/* ---- names a person would say ---- */
const HEADS = { "baseball gameball": "baseball", "bigfoot yeti": "yeti", "bubble speech": "speech bubble", "burger dollarmenu": "burger", "cannedham": "canned ham", "cassettetape": "cassette", "chart bars": "bar chart", "chefhat": "chef's hat", "coffeebean": "coffee bean", "console handheld": "handheld game", "cordlessphone": "cordless phone", "cottonball": "cotton ball", "croc hat": "crocodile hat", "crt bsod": "crashed computer", "crystalball": "crystal ball", "diamond blue": "blue diamond", "diamond red": "red diamond", "factory dark": "factory", "film 35mm": "roll of film", "fir": "fir tree", "firehydrant": "fire hydrant", "ghost b": "ghost", "glasses big": "big glasses", "goldcoin": "gold coin", "horse deepfried": "deep-fried horse", "icepop b": "ice pop", "lipstick2": "lipstick", "mountain snowcap": "snowy mountain", "pencil tip": "pencil point", "porkbao": "pork bun", "queencrown": "queen's crown", "rgb": "three lights", "ruler triangular": "set square", "skeleton hat": "skeleton in a hat", "skilift": "ski lift", "toiletpaper full": "toilet roll", "toothbrush fresh": "toothbrush", "turing": "turing machine", "wallsafe": "wall safe", "washingmachine": "washing machine", "whale alive": "live whale", "wizardhat": "wizard hat", "crt": "old computer", "chipboard": "chip board", "saguaro": "cactus" };
const BODIES = { "bege bsod": "beige", "bege crt": "beige computer", "blue sky": "sky blue", "bluegrey": "blue-gray", "cold": "cold blue", "computerblue": "computer blue", "darkbrown": "dark brown", "darkpink": "dark pink", "foggrey": "fog gray", "grayscale 1": "gray no. 1", "grayscale 7": "gray no. 7", "grayscale 8": "gray no. 8", "grayscale 9": "gray no. 9", "gunk": "gunk green", "hotbrown": "warm brown", "orange yellow": "orange-yellow", "peachy b": "peach", "peachy a": "peach", "redpinkish": "pinkish red", "slimegreen": "slime green", "teal light": "light teal" };
const GLASSES = { "hip rose": "round rose", "square black eyes red": "black", "square black rgb": "black", "square black": "black", "square blue med saturated": "medium blue", "square blue": "blue", "square frog green": "frog green", "square fullblack": "all black", "square green blue multi": "green and blue", "square grey light": "light gray", "square guava": "guava", "square honey": "honey", "square magenta": "magenta", "square orange": "orange", "square pink purple multi": "pink and purple", "square red": "red", "square smoke": "smoke", "square teal": "teal", "square watermelon": "watermelon", "square yellow orange multi": "yellow and orange", "square yellow saturated": "bright yellow", "deep teal": "deep teal", "grass": "grass" };
/* what a name has to add goes after the noun: "beige body with a crashed screen" */
const EXTRA = { "square black eyes red": "with red eyes", "square black rgb": "with three colors in the lens", "bege bsod": "with a crashed screen", "peachy b": "number two" };
const short = (part, name) => ({ head: HEADS, glasses: GLASSES, body: BODIES })[part][name] || name;
const with_ = (name) => (EXTRA[name] ? " " + EXTRA[name] : "");
export const plain = (part, name) => short(part, name) + with_(name);
export const phrase = (part, name) => short(part, name) + " " + part + with_(name);

/* who was asked for, by a link or by us. anything unknown is the first one */
export function choose(staff, query = {}) {
  const who = {};
  for (const [part, list] of PARTS) {
    const want = slug(String(query[part] || "")), hit = staff.images[list].find(([n]) => slug(n) === want);
    who[part] = hit ? hit[0] : FIRST[part];
  }
  return who;
}
export const link = (who) => HOME + "?" + PARTS.map(([p]) => p + "=" + slug(who[p])).join("&");
export const step = (staff, who, part, by) => {
  const list = staff.images[PARTS.find((p) => p[0] === part)[1]], i = list.findIndex(([n]) => n === who[part]);
  return { ...who, [part]: list[(i + by + list.length) % list.length][0] };
};

/* 32 rows of 32: null for bare cloth, or { c: "#rrggbb", part: the layer you can see, eye: a white of his eyes } */
export function grid(staff, who) {
  const out = Array.from({ length: 32 }, () => new Array(32).fill(null));
  for (const [part, list] of [["body", "bodies"], ["head", "heads"], ["glasses", "glasses"]]) {
    unpack(staff.images[list].find((x) => x[0] === who[part])[1]).forEach((row, y) => row.forEach((n, x) => { if (n) { const c = "#" + staff.palette[n]; out[y][x] = { c, part, eye: part === "glasses" && c === "#ffffff" }; } }));
  }
  return out;
}

/* ---- color: CIEDE2000, so "nearly the same" means what an eye means ---- */
export function lab(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92);
  const f = (t) => t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116;
  const x = f((.4124 * r + .3576 * g + .1805 * b) / .95047), y = f(.2126 * r + .7152 * g + .0722 * b), z = f((.0193 * r + .1192 * g + .9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
export function deltaE([L1, a1, b1], [L2, a2, b2]) {
  const rad = Math.PI / 180, pow = (c) => Math.sqrt(c ** 7 / (c ** 7 + 25 ** 7));
  const G = .5 * (1 - pow((Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2)), x1 = a1 * (1 + G), x2 = a2 * (1 + G), C1 = Math.hypot(x1, b1), C2 = Math.hypot(x2, b2);
  const hue = (x, y) => (x || y ? (Math.atan2(y, x) / rad + 360) % 360 : 0), h1 = hue(x1, b1), h2 = hue(x2, b2);
  let dh = 0, hm = h1 + h2;
  if (C1 && C2) { dh = h2 - h1; if (dh > 180) dh -= 360; if (dh < -180) dh += 360; hm = Math.abs(h1 - h2) <= 180 ? (h1 + h2) / 2 : h1 + h2 < 360 ? (h1 + h2 + 360) / 2 : (h1 + h2 - 360) / 2; }
  const dL = L2 - L1, dC = C2 - C1, dH = 2 * Math.sqrt(C1 * C2) * Math.sin(dh * rad / 2), Lm = (L1 + L2) / 2, Cm = (C1 + C2) / 2;
  const T = 1 - .17 * Math.cos((hm - 30) * rad) + .24 * Math.cos(2 * hm * rad) + .32 * Math.cos((3 * hm + 6) * rad) - .2 * Math.cos((4 * hm - 63) * rad);
  const SL = 1 + .015 * (Lm - 50) ** 2 / Math.sqrt(20 + (Lm - 50) ** 2), SC = 1 + .045 * Cm, SH = 1 + .015 * Cm * T;
  const RT = -2 * pow(Cm) * Math.sin(60 * rad * Math.exp(-(((hm - 275) / 25) ** 2)));
  return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH));
}
const apart = (a, b) => deltaE(lab(a), lab(b));
const nearest = (hex, table) => table.reduce((best, t) => { const d = apart(hex, t[1]); return !best || d < best[0] ? [d, t] : best; }, null)[1];

const NAMED = [["white", "#ffffff"], ["off-white", "#fffcf0"], ["cream", "#f8f0d8"], ["pale gray", "#e0e0e0"], ["gray", "#8a8a8a"], ["dark gray", "#4a4a4a"], ["black", "#000000"], ["blue-gray", "#77808c"], ["stone", "#c5b9a1"], ["beige", "#e8d8b8"], ["tan", "#c8a070"], ["caramel", "#b87b20"], ["brown", "#7a4a28"], ["dark brown", "#452a18"], ["plum brown", "#5a423f"],
  ["dark red", "#8c1018"], ["red", "#e02820"], ["coral", "#f06860"], ["clay", "#ac6c60"], ["salmon", "#f4978c"], ["pink", "#ff80a8"], ["pale pink", "#ffd0d8"], ["rose", "#c83868"], ["magenta", "#e030c0"], ["purple", "#8a30a0"], ["violet", "#5840e0"],
  ["orange", "#fc7010"], ["pale orange", "#ffb060"], ["gold", "#ffb818"], ["yellow", "#ffe818"], ["pale yellow", "#fff6a0"], ["mustard", "#b8a020"], ["olive", "#807820"],
  ["lime", "#b0d850"], ["green", "#30b050"], ["bright green", "#4be868"], ["dark green", "#087038"], ["teal", "#30a890"], ["mint", "#a0ecd0"],
  ["pale blue", "#c8f0f8"], ["sky blue", "#70c0f0"], ["aqua", "#48f0f8"], ["blue", "#2880f0"], ["periwinkle", "#6878f8"], ["royal blue", "#2848f0"], ["navy", "#202860"]];
function named(colors) {
  const first = colors.map((c) => nearest(c, NAMED)[0]);
  return colors.map((c, i) => {
    const same = colors.filter((_, j) => first[j] === first[i]).sort((a, b) => lab(b)[0] - lab(a)[0]);
    if (same.length === 1) return first[i];
    const k = same.indexOf(c), words = same.length === 2 ? ["lighter", "darker"] : same.length === 3 ? ["lighter", "middle", "darker"] : same.map((_, n) => "shade " + (n + 1) + " of " + same.length);
    return first[i] + ", " + words[k];
  });
}

/* ---- thread ----
   A square on 14-count cloth is 25.4 / 14 mm on a side. One cross is two diagonals on the front (2 x 1.414 sides)
   and, at the least, two straight runs on the back (2 sides): 4.83 sides, about 8.8 mm of two strands.
   Add a quarter for starting, ending and travelling, and 20 cm per color for the two tails. Round up to 10 cm.
   A skein is 8 m of six strands, so it gives 24 m of two. */
export const thread = (stitches) => Math.ceil((stitches * (2 + 2 * Math.SQRT2) * (25.4 / 14) * 1.25 + 200) / 100) / 10;
export const SKEIN = 24;

/* the list: most stitches first. with join, shades nearly the same become the commoner one */
export const NEAR = 7;
export function pattern(staff, who, { join = false } = {}) {
  const g = grid(staff, who), count = new Map();
  g.flat().forEach((s) => s && count.set(s.c, (count.get(s.c) || 0) + 1));
  let order = [...count.keys()].sort((a, b) => count.get(b) - count.get(a) || a.localeCompare(b));
  const near = [];
  order.forEach((a, i) => order.slice(i + 1).forEach((b) => { if (apart(a, b) < NEAR) near.push([a, b]); }));
  if (join) {
    const into = new Map(), kept = [];
    order.forEach((c) => { const k = kept.find((x) => apart(x, c) < NEAR); if (k) into.set(c, k); else kept.push(c); });
    g.forEach((row) => row.forEach((s, x) => { if (s && into.has(s.c)) row[x] = { ...s, c: into.get(s.c) }; }));
    into.forEach((k, c) => { count.set(k, count.get(k) + count.get(c)); count.delete(c); });
    order = [...count.keys()].sort((a, b) => count.get(b) - count.get(a) || a.localeCompare(b));
  }
  const names = named(order);
  const colors = order.map((c, i) => ({ c, name: names[i], n: count.get(c), m: thread(count.get(c)) }));
  const cells = g.map((row) => row.map((s) => (s ? order.indexOf(s.c) : -1)));
  const part = { body: 0, head: 0, glasses: 0 };
  let whites = 0;
  g.forEach((row) => row.forEach((s) => { if (!s) return; if (s.eye) whites++; else part[s.part]++; }));
  const xs = [], ys = [];
  cells.forEach((r, y) => r.forEach((v, x) => { if (v >= 0) { xs.push(x); ys.push(y); } }));
  return { who, grid: g, cells, colors, near, part, whites, total: xs.length, wide: Math.max(...xs) - Math.min(...xs) + 1, high: Math.max(...ys) - Math.min(...ys) + 1 };
}

/* the order he's stitched in: body, head, glasses, and the whites of the eyes last of all.
   inside each, color by color and row by row */
export function order(p) {
  const layer = (s) => (s.eye ? 3 : s.part === "body" ? 0 : s.part === "head" ? 1 : 2), out = [];
  p.cells.forEach((row, y) => row.forEach((v, x) => { if (v >= 0) { const s = p.grid[y][x]; out.push([layer(s), v, y, x, s.c]); } }));
  return out.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3]).map(([, , y, x, c]) => [x, y, c]);
}

/* one row, for people who stitch by ear */
export function words(p, y) {
  const runs = [];
  p.cells[y].forEach((v) => { const last = runs[runs.length - 1]; if (last && last[0] === v) last[1]++; else runs.push([v, 1]); });
  return "row " + (y + 1) + ": " + (runs.length === 1 && runs[0][0] < 0 ? "nothing to stitch." : runs.map(([v, n]) => n + " " + (v < 0 ? "bare" : p.colors[v].name)).join("; ") + ".");
}

/* ---- how big ---- */
export const COUNTS = [["11-count", 11], ["14-count", 14], ["16-count", 16], ["18-count", 18], ["28-count, over two", 14]];
export const BEADS = [["5 mm beads", 5], ["2.6 mm beads", 2.6]];
export const inches = (squares, count) => squares / count;
export const both = (inch) => inch.toFixed(1) + " in (" + (inch * 2.54).toFixed(1) + " cm)";
export const beadInches = (squares, mm) => squares * mm / 25.4;
/* a knitted stitch is wider than it is tall. per 4 inches (10 cm) */
export function knit(stitches, rows) {
  if (!(stitches > 0 && rows > 0)) return null;
  return { wide: 32 * 4 / stitches, high: 32 * 4 / rows, stretch: rows / stitches };
}
/* a fabric that none of his colors gets lost on */
const CLOTH = [["oatmeal", "#cdbd98"], ["pale blue-gray", "#c3cbd8"], ["sage", "#a9bd9f"], ["dusty blue", "#8ea9c4"], ["navy", "#1f2a4d"], ["dusty pink", "#d6a9a6"]];
export function cloth(p) {
  const far = (h) => Math.min(apart(h, "#ffffff"), ...p.colors.map((c) => apart(h, c.c)));
  return CLOTH.reduce((a, b) => (far(b[1]) > far(a[1]) ? b : a));
}
