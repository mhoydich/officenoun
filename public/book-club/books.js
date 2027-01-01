/* twenty old books, oldest first. who read it, and the one thing they said about it. every line's been checked against the book */
const PG = (n) => `https://www.gutenberg.org/ebooks/${n}`;
export const BOOKS = [
  { id: "blazing", w: 468, h: 760, year: 1666, title: "The Blazing World", by: "Margaret Cavendish", who: "owl", wall: "#c9a2ff", read: PG(51783), line: "she sails past the north pole into another world, and they make her empress." },
  { id: "frankenstein", w: 469, h: 760, year: 1818, title: "Frankenstein", by: "Mary Shelley", who: "pencil", wall: "#79d3bd", read: PG(84), line: "he made somebody, and then he left the room." },
  { id: "journey", w: 439, h: 760, year: 1864, title: "Journey to the Center of the Earth", by: "Jules Verne", who: "mug", wall: "#ffb81f", read: PG(18857), line: "they go down a volcano in iceland and come up one in italy." },
  { id: "moon", w: 500, h: 760, year: 1865, title: "From the Earth to the Moon", by: "Jules Verne", who: "gavel", wall: "#8fb4ff", read: PG(83), line: "they fire three men at the moon out of a cannon. from florida." },
  { id: "leagues", w: 475, h: 760, year: 1870, title: "Twenty Thousand Leagues Under the Seas", by: "Jules Verne", who: "couch", wall: "#ff9fb0", read: PG(2488), line: "nobody’s allowed to leave. there are 12,000 books, though." },
  { id: "flatland", w: 520, h: 647, year: 1884, title: "Flatland", by: "Edwin A. Abbott", who: "pencil", wall: "#79d3bd", read: PG(201), line: "he’s a square. a ball comes round, and he can’t explain it to anybody." },
  { id: "jekyll", w: 466, h: 760, year: 1886, title: "Dr Jekyll and Mr Hyde", by: "Robert Louis Stevenson", who: "gavel", wall: "#ffb81f", read: PG(43), line: "it’s the same man. don’t tell anybody." },
  { id: "backward", w: 484, h: 760, year: 1888, title: "Looking Backward", by: "Edward Bellamy", who: "couch", wall: "#ffd27a", read: PG(624), line: "he falls asleep in 1887 and wakes up in 2000. there are credit cards." },
  { id: "yankee", w: 520, h: 703, year: 1889, title: "A Connecticut Yankee in King Arthur’s Court", by: "Mark Twain", who: "mug", wall: "#8fb4ff", read: PG(86), line: "he wakes up in the year 528 and puts in telephones." },
  { id: "time", w: 520, h: 750, year: 1895, title: "The Time Machine", by: "H. G. Wells", who: "watch", wall: "#8fb4ff", read: PG(35), line: "he’s got a time machine, and he’s still late for dinner." },
  { id: "invisible", w: 498, h: 760, year: 1897, title: "The Invisible Man", by: "H. G. Wells", who: "couch", wall: "#79d3bd", read: PG(5230), line: "it only works with nothing on, and it’s january." },
  { id: "worlds", w: 467, h: 760, year: 1898, title: "The War of the Worlds", by: "H. G. Wells", who: "owl", wall: "#ff9fb0", read: PG(36), line: "they came all the way from mars, and then they caught something." },
  { id: "firstmen", w: 511, h: 760, year: 1901, title: "The First Men in the Moon", by: "H. G. Wells", who: "pencil", wall: "#ffb81f", read: PG(1013), line: "he made something that doesn’t come down. his roof went with it." },
  { id: "ozma", w: 520, h: 718, year: 1907, title: "Ozma of Oz", by: "L. Frank Baum", who: "watch", wall: "#c9a2ff", read: PG(486), line: "he’s clockwork. you wind up his thinking and his talking separately." },
  { id: "machine", w: 520, h: 685, year: 1909, title: "The Machine Stops", by: "E. M. Forster", who: "mug", wall: "#ff9fb0", read: "https://standardebooks.org/ebooks/e-m-forster/short-fiction", line: "everybody lives in one room and talks to people on a screen. it’s from 1909." },
  { id: "lost", w: 520, h: 714, year: 1912, title: "The Lost World", by: "Arthur Conan Doyle", who: "gavel", wall: "#ffb81f", read: PG(139), line: "nobody believed him about the dinosaurs, so he brought one to the meeting." },
  { id: "herland", w: 520, h: 731, year: 1915, title: "Herland", by: "Charlotte Perkins Gilman", who: "owl", wall: "#79d3bd", read: PG(32), line: "three men find a country with no men in it. everything works." },
  { id: "mars", w: 506, h: 760, year: 1917, title: "A Princess of Mars", by: "Edgar Rice Burroughs", who: "couch", wall: "#8fb4ff", read: PG(62), line: "he lies down in a cave in arizona and opens his eyes on mars." },
  { id: "rur", w: 485, h: 760, year: 1920, title: "R.U.R. (Rossum’s Universal Robots)", by: "Karel Čapek", who: "owl", wall: "#5f78c8", read: PG(59112), line: "the robots win. then they can’t find the manual." },
  { id: "we", w: 520, h: 732, year: 1924, title: "We", by: "Yevgeny Zamyatin", who: "watch", wall: "#ff9fb0", read: PG(61963), line: "nobody’s got a name. everybody’s got a schedule." },
];
export const FIRST = "time";
export const spot = (id) => { const i = BOOKS.findIndex((b) => b.id === id); return i < 0 ? BOOKS.findIndex((b) => b.id === FIRST) : i; };
export const fromHash = (h) => String(h || "").replace(/^#/, "").toLowerCase().replace(/[^a-z]/g, "").slice(0, 20);
/* what somebody types: one line, nothing odd in it, and not a whole chapter */
export const clean = (s) => String(s || "").replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069]/g, "").replace(/\s+/g, " ").trim().slice(0, 70);
/* who's ahead of them in the line for it, and what that one's like about it. goes by the title, so it's the same every time */
export const QUEUE = [["couch", "the couch is first in line."], ["mug", "the mug’s got it until tuesday."], ["owl", "the owl’s read the ending. don’t ask."], ["pencil", "the pencil’s writing in the margins."], ["gavel", "the gavel wants it banned. we’re reading it anyway."], ["watch", "the watch says it’s overdue."]];
export const queueFor = (title) => { let h = 7; for (const ch of clean(title).toLowerCase()) h = (h * 31 + ch.codePointAt(0)) >>> 0; return QUEUE[h % QUEUE.length]; };
/* words into lines: as few as will fit, and as even as they'll go */
export function wrap(measure, text, max, most) { const w = text.split(" "); for (let n = 1; n <= most; n++) { let lo = 0, hi = max, best = null; for (let k = 0; k < 14; k++) { const m = k ? (lo + hi) / 2 : hi, L = [""]; for (const x of w) { const t = L.at(-1) ? `${L.at(-1)} ${x}` : x; if (measure(t) <= m || !L.at(-1)) L[L.length - 1] = t; else L.push(x); } const ok = L.length <= n && L.every((l) => measure(l) <= m); if (ok) { best = L; hi = m; } else { if (!k) break; lo = m; } } if (best) return even(measure, best); } return null; }
/* nobody likes one word on its own at the end */
function even(measure, L) { for (;;) { const n = L.length, up = n > 1 ? L[n - 2].split(" ") : []; if (up.length < 2) return L; const w = up.pop(), a = up.join(" "), b = `${w} ${L[n - 1]}`; if (Math.max(measure(a), measure(b)) >= Math.max(measure(L[n - 2]), measure(L[n - 1]))) return L; L = [...L.slice(0, -2), a, b]; } }
