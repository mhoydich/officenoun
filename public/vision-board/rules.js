/* what's in the drawer. every one's a real thing that somebody owned, painted in the 1930s by an artist who needed the work.
   id, what it says on the slip, who says something when it goes up, what they say, and then what it is, who painted it and when. */
const B = [
  ["pot", "coffee, while it’s hot", "mug", "i’ll do my best.", "A coffee pot", "Max Soltmann", "about 1936", 402, 500],
  ["bed", "in bed by ten", "owl", "a.m.?", "A bed", "Irene Malawicz", "1936", 397, 500],
  ["dog", "say hi to more dogs", "couch", "from over there, please.", "A pottery dog", "Cleo Lovett", "about 1938", 500, 411],
  ["bag", "use all the days off", "gavel", "approved.", "A carpet bag", "Florence Earl", "1935 to 1942", 500, 468],
  ["clock", "leave while it’s light out", "watch", "i’ll say something.", "A clock", "Francis Law Durand", "about 1937", 297, 500],
  ["tub", "one long bath", "goldfish", "just the one?", "A bathtub", "John Lang", "about 1941", 483, 500],
  ["sock", "find the other one", "couch", "i might know something about that.", "One stocking", "H. Langden Brown", "about 1938", 242, 500],
  ["hat", "wear the nice one on a tuesday", "gavel", "so ordered.", "A straw hat", "Juanita Donahoo", "about 1941", 500, 384],
  ["trumpet", "call her back", "owl", "she’s still up.", "A speaking trumpet", "Samuel O. Klein", "about 1938", 500, 382],
  ["chair", "twenty minutes of nothing", "couch", "i can help with that.", "A rocking chair", "Alfred Walbeck", "about 1937", 431, 500],
  ["cups", "use the good cups", "mug", "i thought i was the good cup.", "A cup and saucer", "Erwin Schwabe", "about 1936", 500, 295],
  ["bike", "take the long way home", "watch", "how long?", "A bicycle", "John Cutting", "1935 to 1942", 500, 392],
  ["plant", "something still alive in june", "mug", "i’ll stop giving it coffee.", "A flower pot", "David Ellinger", "about 1937", 438, 500],
  ["desk", "see the top of the desk", "pencil", "it’s brown. i saw it once.", "A desk", "Ruth Bialostosky", "1935 to 1942", 500, 446],
  ["skates", "be bad at something", "pencil", "i’ll write down how it goes.", "Roller skates", "Albert Rudin", "about 1941", 500, 264],
  ["mail", "one letter that isn’t a bill", "postman", "i’ll look again.", "A mailbox", "Marjorie Lee", "about 1937", 183, 500],
  ["lunch", "lunch, outside", "bell", "i’ll say you stepped out.", "A lunch box", "Edward L. Loper", "about 1938", 500, 413],
  ["shoe", "walk there", "watch", "eleven minutes.", "A man’s shoe", "Marie Mitchell", "about 1936", 500, 355],
  ["record", "play the whole record", "owl", "both sides.", "A gramophone", "Charles Bowman", "about 1937", 500, 349],
  ["parasol", "remember the umbrella", "goldfish", "remember the what?", "A parasol", "J.J. O’Neill", "1938", 500, 487],
  ["scissors", "put the good scissors back", "craig", "i’ve heard that before.", "Scissors", "Archie Thompson", "about 1939", 282, 500],
  ["yacht", "a yacht", "couch", "where would we put it?", "A toy steamboat", "William Pollman", "1935 to 1942", 457, 500],
];
export const WISHES = B.map(([id, words, who, says, thing, artist, year, w, h]) => ({ id, words, who, says, thing, artist, year, w, h }));
export const wish = (id) => WISHES.find((v) => v.id === id) || null;
export const MOST = 9, LONG = 34;
/* what you wrote yourself goes up as "~your words" */
export const clean = (t) => String(t ?? "").replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, LONG).trim();
export const own = (k) => (typeof k === "string" && k[0] === "~" ? clean(k.slice(1)) : "");
export const words = (k) => own(k) || wish(k)?.words || "";
const GOOD = ["that’s a good one.", "we should’ve had that in the drawer.", "put it somewhere you’ll see it.", "that’s the one i’d do first."];
export const answer = (k) => { const v = wish(k); return v ? { who: v.who, says: v.says } : { who: "pencil", says: GOOD[[...own(k)].reduce((a, c) => a + c.codePointAt(0), 0) % GOOD.length] }; };
/* only real things, or your own words, no more than nine, and nothing twice */
export const tidy = (list) => { const out = []; for (const k of Array.isArray(list) ? list : []) { const v = wish(k) ? k : own(k) ? `~${own(k)}` : ""; if (v && !out.includes(v) && out.length < MOST) out.push(v); } return out; };
export const SITE = "https://officenoun.xyz/vision-board/";
export const toLink = (list) => { const l = tidy(list); return l.length ? `${SITE}#${l.map((k) => (k[0] === "~" ? `~${encodeURIComponent(k.slice(1)).replace(/\./g, "%2E")}` : k)).join(".")}` : SITE; };
export const fromLink = (hash) => tidy(String(hash || "").replace(/^#/, "").split(".").map((k) => { if (k[0] !== "~") return k; try { return `~${decodeURIComponent(k.slice(1))}`; } catch { return ""; } }));
/* where they go: how many in each row, for one thing up to nine. the board's 960 wide inside, and as tall as you like */
const ROWS = [[], [1], [2], [1, 2], [2, 2], [2, 3], [3, 3], [2, 3, 2], [3, 2, 3], [3, 3, 3]];
const bit = (k, n) => { let h = 2166136261; for (const c of `${n}${k}`) h = Math.imul(h ^ c.codePointAt(0), 16777619); return ((h >>> 0) % 1000) / 1000; };
export function places(list, W = 960, H = 1000) {
  const l = list.slice(0, MOST), rows = ROWS[l.length], out = []; let i = 0;
  rows.forEach((n, r) => { for (let q = 0; q < n; q++) { const k = l[i++], w = W / n, h = H / rows.length; out.push({ k, x: w * (q + .5) + (bit(k, 1) - .5) * 22, y: h * (r + .5) + (bit(k, 2) - .5) * 22 + (n > 2 && q === 1 ? 10 : -6), w: Math.min(w, 520) - 26, h: h - 34, turn: (bit(k, 3) - .5) * .13, pin: Math.floor(bit(k, 4) * 5) }); } });
  return out;
}
/* somebody else's choice: seven of them, never the yacht */
export const some = (rnd = Math.random, n = 7) => { const l = WISHES.map((v) => v.id).filter((k) => k !== "yacht"); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l.slice(0, n); };
