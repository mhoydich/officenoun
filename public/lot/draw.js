// What a building is: 32 squares by 32, the same as a Noun, in eleven paints. How one gets packed into a link, and who moves in.
// There's no page in here, so the tests and the front desk can use it too. cc0, like everything else on the street.
export const SIZE = 32, HERE = "https://officenoun.xyz/lot/", ROOM = "#lot";

// A link only knows a paint by its place in this list, so don't move any of them.
export const PAINTS = [["nothing", ""], ["after dark", "#13204d"], ["copier white", "#fffdf2"], ["filing cabinet", "#a9adb8"], ["cardboard", "#b5793f"], ["stapler red", "#d8281e"],
  ["late afternoon", "#f58a2b"], ["sticky note", "#ffc110"], ["office plant", "#4fae5a"], ["inbox blue", "#3f86e0"], ["grape soda", "#8a4fc0"], ["eraser pink", "#ff9fb0"]];
const NOTHING = 0, INK = 1, WHITE = 2, GRAY = 3, BROWN = 4, RED = 5, YELLOW = 7, RAINBOW = [5, 6, 4, 7, 8, 9, 10, 11, 2, 3, 1]; // red to black, for lining them up

// ---- drawing ----
export const blank = () => new Uint8Array(SIZE * SIZE);
const on = (n) => Math.max(0, Math.min(SIZE - 1, n));
export function block(art, x0, y0, x1, y1, paint) {
  for (let y = Math.max(0, Math.min(y0, y1)); y <= Math.min(SIZE - 1, Math.max(y0, y1)); y++) for (let x = Math.max(0, Math.min(x0, x1)); x <= Math.min(SIZE - 1, Math.max(x0, x1)); x++) art[y * SIZE + x] = paint;
  return art;
}
export function line(art, x0, y0, x1, y1, paint) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) art[on(Math.round(y0 + (y1 - y0) * i / n)) * SIZE + on(Math.round(x0 + (x1 - x0) * i / n))] = paint;
  return art;
}
// A door goes where your finger is, and stands on the ground if it's anywhere near it.
export function door(art, x, y, paint) {
  const left = Math.max(0, Math.min(SIZE - 6, x - 3)), top = y > SIZE - 13 ? SIZE - 9 : Math.max(0, y - 4), wood = paint === NOTHING || paint === INK ? RED : paint;
  block(art, left, top, left + 5, top + 8, INK); block(art, left + 1, top + 1, left + 4, top + 8, wood);
  return block(art, left + 4, top + 5, left + 4, top + 5, wood === YELLOW ? INK : YELLOW);
}
export function pane(art, x, y, paint) {
  const left = Math.max(0, Math.min(SIZE - 4, x - 2)), top = Math.max(0, Math.min(SIZE - 4, y - 2));
  block(art, left, top, left + 3, top + 3, INK);
  return block(art, left + 1, top + 1, left + 2, top + 2, paint === NOTHING || paint === INK ? YELLOW : paint);
}

export const painted = (art) => art.reduce((n, c) => n + (c !== NOTHING), 0);
export function tall(art) { const top = art.findIndex((c) => c !== NOTHING); return top < 0 ? 0 : SIZE - Math.floor(top / SIZE); }
// which paint there's most of, as its place from red to black
export function shade(art) { const n = Array(PAINTS.length).fill(0); for (const c of art) n[c]++; n[NOTHING] = -1; return RAINBOW.indexOf(n.indexOf(Math.max(...n))); }

// ---- a wall to begin with, for anybody who doesn't like an empty page ----
export function start(roll = Math.random) {
  const pick = (list) => list[Math.floor(roll() * list.length)], art = blank(), wall = pick([2, 3, 4, 5, 6, 7, 8, 9, 10, 11]), roof = pick([1, 2, 5, 6, 7, 8, 9, 10, 11].filter((c) => c !== wall)), G = SIZE - 1;
  const row = (y, half, c) => block(art, 16 - half, y, 15 + half, y, c), slope = (from, to, a, b, c) => { for (let y = from; y <= to; y++) row(y, Math.max(1, Math.min(16, Math.round(a + (b - a) * (y - from) / (to - from)))), c); };
  ({
    box() { const h = 14 + Math.floor(roll() * 8), w = 11 + Math.floor(roll() * 4); slope(G - h, G, w, w, wall); slope(G - h - 2, G - h - 1, w + 1, w + 1, roof); },
    tower() { const w = 5 + Math.floor(roll() * 3), top = 3 + Math.floor(roll() * 5); slope(top, G, w, w, wall); slope(top - 2, top - 1, w + 1, w + 1, roof); },
    house() { const w = 10 + Math.floor(roll() * 3); slope(17, G, w, w, wall); slope(6, 17, 1, w + 2, roof); },
    dome() { for (let y = 16; y <= G; y++) row(y, Math.max(1, Math.round(15 * Math.sqrt(1 - ((G - y) / 16) ** 2))), wall); block(art, 15, 11, 16, 15, roof); },
    steps() { [[15, 25], [11, 18], [7, 11], [3, 5]].forEach(([w, y], i) => slope(y, y + 6, w, w, i % 2 ? roof : wall)); },
    tent() { slope(6, G, 1, 15, wall); slope(14, G, 0, 5, roof); },
    pot() { slope(12, G, 12, 8, wall); slope(9, 12, 13, 13, roof); },
    castle() { slope(18, G, 14, 14, wall); for (const x of [1, 23]) { block(art, x, 10, x + 7, G, wall); for (const d of [0, 3, 6]) block(art, x + d, 8, x + d + 1, 9, wall); } for (let x = 10; x < 22; x += 4) block(art, x, 16, x + 1, 17, wall); for (const x of [4, 26]) block(art, x, 2, x, 7, INK), block(art, x + 1, 2, x + 3, 4, roof); },
  })[pick(["box", "tower", "house", "dome", "steps", "tent", "pot", "castle"])]();
  return art;
}

// ---- signs ----
const LETTERS = { Y: "101101111010010", O: "111101101101111", U: "101101101101111", R: "110101110101101", S: "111100111001111", F: "111100111100100", E: "111100111100111" };
export function sign(word) {
  const art = blank(), wide = word.length * 4 + 5, left = Math.round((SIZE - wide) / 2);
  for (const x of [left + 3, left + wide - 5]) block(art, x, 20, x + 1, SIZE - 1, BROWN);
  block(art, left, 11, left + wide - 1, 21, RED); block(art, left + 1, 12, left + wide - 2, 20, WHITE);
  [...word].forEach((l, i) => [...LETTERS[l]].forEach((dot, n) => { if (dot === "1") art[(14 + Math.floor(n / 3)) * SIZE + left + 3 + i * 4 + n % 3] = INK; }));
  return art;
}
// what everybody else sees while somebody's building is waiting to be looked at
export function scaffold() {
  const art = blank();
  block(art, 5, 7, 26, 31, GRAY);
  for (let y = 7; y < 32; y++) for (let x = 5; x < 27; x++) if ((x + y) % 4 === 0) art[y * SIZE + x] = WHITE;
  for (const y of [5, 13, 21, 29]) block(art, 1, y, 30, y + 1, YELLOW);
  for (const x of [2, 11, 20, 28]) block(art, x, 3, x + 1, 31, BROWN);
  block(art, 11, 24, 20, 31, INK); block(art, 12, 25, 19, 31, WHITE);
  [[14, 26, 17, 26], [13, 27, 14, 27], [17, 27, 18, 27], [16, 28, 17, 28], [15, 29, 16, 29], [15, 31, 16, 31]].forEach((b) => block(art, ...b, RED));
  return art;
}

// ---- packing. 60 of the 64 letters are a paint and how many squares of it, and the other four say "the same as the row above" ----
const CODE = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", RUNS = [16, 8, 4, 2, 1], SAME = [8, 4, 2, 1];
export function pack(art) {
  let out = "", same = 0;
  const again = () => SAME.forEach((n, i) => { while (same >= n) { out += CODE[60 + i]; same -= n; } });
  for (let y = 0; y < SIZE; y++) {
    const row = art.subarray(y * SIZE, (y + 1) * SIZE);
    if (y && row.every((c, x) => c === art[(y - 1) * SIZE + x])) { same++; continue; }
    again();
    for (let x = 0; x < SIZE;) {
      let n = 1;
      while (x + n < SIZE && row[x + n] === row[x]) n++;
      RUNS.forEach((run, i) => { while (n >= run) { out += CODE[row[x] * RUNS.length + i]; x += run; n -= run; if (x >= SIZE || !n) break; } });
    }
  }
  again();
  return out;
}
export function unpack(text) {
  if (typeof text !== "string" || !/^[\w-]{2,1100}$/.test(text)) return null;
  const art = blank();
  let at = 0;
  for (const letter of text) {
    const n = CODE.indexOf(letter);
    if (n >= 60) {
      const end = at + SAME[n - 60] * SIZE;
      if (!at || at % SIZE || end > art.length) return null;
      for (; at < end; at++) art[at] = art[at - SIZE];
    } else {
      const run = RUNS[n % RUNS.length];
      if (at + run > art.length || at % SIZE + run > SIZE) return null;
      art.fill(Math.floor(n / RUNS.length), at, at + run);
      at += run;
    }
  }
  return at === art.length ? art : null;
}

// ---- who lives there. The drawing decides, so the same building always gets the same Noun. They're in the order they stand in track/nouns.png ----
export const NOUNS = ["a fox", "a mug", "a speech bubble", "a crocodile in a hat", "an island", "a fax machine", "a mailbox", "an index card", "a fire hydrant", "a calendar", "a doughnut", "a lightning bolt", "an owl", "a panda", "a snowman", "a duck", "a robot", "a capybara", "a fir tree", "a zebra", "a frog", "a cloud", "a camcorder", "a hot dog", "a flamingo", "a bear", "a sunset", "a cat", "a goat", "a UFO", "an orca", "a birthday cake", "a horse", "the moon", "a tuba", "a rabbit", "a slice of pizza", "a whale", "a gnome", "a cow", "a pineapple", "a sailboat", "a beanie", "a mushroom", "a boombox", "a tiger", "a house", "a thumbs up"];
export function who(art) { let h = 2166136261; for (const c of art) h = Math.imul(h ^ (c + 1), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) % NOUNS.length; }

// ---- what it says over the door. The same rules as a horse's brass plate ----
export const LONG = 22;
export const NAMES = ["Mostly ladders", "The other post office", "Soup of some kind", "Hats for indoors", "Quiet karaoke", "The long lunch", "Museum of lids", "Half a cinema", "Chairs, probably", "Boats (no water)", "A bank for leaves", "Socks and soup", "Open late, sorry", "The wrong hotel", "Lamps by the hour", "Second-hand stairs", "One big room", "Grandma’s gym", "The slow bakery", "Keys for no doors", "Library of menus", "Cat parking", "A small airport", "Repairs and cake", "House of Tuesday", "A very tall shed", "Warm laundry", "Nap club", "Extra windows", "Left shoes only", "Ask upstairs", "Back in ten", "Cheese upstairs", "The last bookshop", "Pigeon hotel", "Rain storage", "Good doors", "The echo school", "Pizza, eventually", "Owl insurance", "Room for one more", "The spare house", "Slow elevators", "Mild sauce", "Lost property", "The night garden", "Big umbrella", "Snacks and maps", "Somebody’s aunt’s", "The fog shop", "Two-minute museum", "Ferns and loans", "A shy theater", "Ducks welcome", "The bell factory", "Plan B", "Not a bank", "Tall enough", "Bring a friend", "Under the stairs"];
const RUDE = /n[i1!]gg|f[a@]gg?[o0]t|k[i1]ke|\bch[i1]nks?\b|\bsp[i1]cs?\b|tr[a@]nn[iy]|h[i1]tler|\bnazi|\br[a@]p(?:e[ds]?|ist|ing)\b|\bcunt|\bped[o0]s?\b|pedoph|\bf+u+c+k|\bsh[i1]t|\bd[i1]ck\b|\bc[o0]ck\b|\bpuss(?:y|ies)|\bwhore|\bslut/i, SELLING = /[$#]|https?:|www\.|\.(?:com|xyz|io|fun|net|org)\b/i;
export const tidy = (text, most) => [...String(text ?? "").normalize("NFC").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, "").replace(/\s+/g, " ").trim()].slice(0, most).join("").trim();
export const wrong = (name, by) => !name ? "It needs a name first. “Give me one” will do it." : RUDE.test(name) || RUDE.test(by) ? "Let’s not put that over the door. Try another one?" : SELLING.test(name) || /@/.test(name) || SELLING.test(by) ? "Just a name over the door, please. No links, no coins and no @." : "";

// ---- a whole building in one link ----
export const toLink = ({ art, name = "", by = "" }) => HERE + "#" + new URLSearchParams({ a: pack(art), ...(name && { n: name }), ...(by && { b: by }) });
export function fromLink(text) {
  const q = new URLSearchParams(String(text).replace(/^[^#]*#/, "")), art = unpack(q.get("a"));
  if (!art) return null;
  const name = tidy(q.get("n"), LONG), by = tidy(q.get("b"), LONG).replace(/^@+/, "");
  return { art, ...(wrong(name || "x", by) ? { name: "", by: "" } : { name, by }) };
}
// how it's said out loud
export const cap = (text) => text.replace(/^\p{L}/u, (l) => l.toUpperCase());
export const lives = (art) => `${cap(NOUNS[who(art)])} lives here.`;
export const note = ({ art, name, by }) => `a building called “${name}”.${by ? ` built by ${by}.` : ""}\n${toLink({ art, name, by })}`;
