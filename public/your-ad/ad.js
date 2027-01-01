/* twenty real shop signs, who's behind the counter, and two lines each that anybody can have */
const P = (head, body, glasses) => ({ head, body, glasses: `square ${glasses}` });
export const SIGNS = [
  { id: "boot", trade: "Shoe repair", w: 376, h: 720, p: P("boot", "bege bsod", "red"), wall: "#ffb81f", one: "we fix shoes.", two: "that’s the whole ad." },
  { id: "hardware", trade: "Hardware store", w: 700, h: 376, p: P("saw", "orange", "black"), wall: "#8fb4ff", one: "you need one screw.", two: "we’ll sell you one screw." },
  { id: "flowers", trade: "Florist", w: 431, h: 560, p: P("flower", "teal", "black"), wall: "#ff9fb0", one: "you forgot.", two: "we didn’t." },
  { id: "basket", trade: "Laundromat", w: 600, h: 552, p: P("washingmachine", "computerblue", "red"), wall: "#79d3bd", one: "we’ve got your other sock.", two: "it’s been here for years." },
  { id: "key", trade: "Locksmith", w: 620, h: 256, p: P("lock", "bluegrey", "yellow saturated"), wall: "#8fb4ff", one: "we’re the locksmith.", two: "we’re locked out." },
  { id: "coffee", trade: "Coffee shop", w: 477, h: 600, p: P("mug", "orange", "black"), wall: "#ffdc8a", one: "we’re open.", two: "you’re nearly open." },
  { id: "pole", trade: "Barber", w: 164, h: 760, p: P("hair", "red", "black"), wall: "#ff9fb0", one: "you said next week.", two: "that was a month ago." },
  { id: "horse", trade: "Movers", w: 640, h: 491, p: P("box", "green", "red"), wall: "#ffb81f", one: "we’ll move the piano.", two: "we’ve met the piano." },
  { id: "specs", trade: "Optician", w: 760, h: 261, p: P("glasses big", "blue sky", "black"), wall: "#79d3bd", one: "is this blurry?", two: "it’s not your phone." },
  { id: "violin", trade: "Music lessons", w: 560, h: 169, p: P("bagpipe", "purple", "yellow saturated"), wall: "#ffdc8a", one: "it gets better.", two: "about week nine." },
  { id: "wheat", trade: "Bakery", w: 437, h: 560, p: P("pie", "orange yellow", "red"), wall: "#8fb4ff", one: "bread.", two: "we were up at four." },
  { id: "dog", trade: "Dog groomer", w: 640, h: 573, p: P("dog", "slimegreen", "red"), wall: "#ff9fb0", one: "he hates it.", two: "look at him, though." },
  { id: "bike", trade: "Bike shop", w: 760, h: 606, p: P("skateboard", "cold", "orange"), wall: "#79d3bd", one: "it’s been in your garage for six years.", two: "bring it in." },
  { id: "mortar", trade: "Pharmacy", w: 438, h: 560, p: P("pill", "bege crt", "blue"), wall: "#ffb81f", one: "we can read your doctor’s writing.", two: "nobody else can." },
  { id: "fish", trade: "Fish shop", w: 720, h: 249, p: P("grouper", "blue sky", "orange"), wall: "#ffdc8a", one: "it’s fish.", two: "it was swimming yesterday." },
  { id: "ship", trade: "Travel agent", w: 700, h: 341, p: P("pirateship", "red", "black"), wall: "#8fb4ff", one: "you’ve got eleven days left.", two: "go somewhere." },
  { id: "watch", trade: "Watch repair", w: 375, h: 620, p: P("watch", "teal", "black"), wall: "#ff9fb0", one: "it’s stopped.", two: "bring it in." },
  { id: "grapes", trade: "Grocery store", w: 527, h: 620, p: P("blueberry", "gold", "red"), wall: "#79d3bd", one: "grapes.", two: "we’ve also got the other things." },
  { id: "tools", trade: "Butcher", w: 680, h: 528, p: P("steak", "bluegrey", "black"), wall: "#ffb81f", one: "ask us how to cook it.", two: "we’ve been waiting all day." },
  { id: "glove", trade: "Anything else", w: 373, h: 620, p: P("thumbsup", "blue sky", "red"), wall: "#8fb4ff", one: "we do one thing.", two: "we’re really good at it." },
];
/* ten seconds, and when things happen in them */
export const LONG = 10, ONE = .6, TWO = 3.9, END = 7.0;
export const MAX = { one: 48, two: 48, name: 30, where: 40 };
export const clean = (s, n = 48) => String(s ?? "").normalize("NFC").replace(/[\u0000-\u001f\u007f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, " ").replace(/[<>{}[\]\\|^`~]/g, " ").replace(/\s+/g, " ").trim().slice(0, n).trim();
export const spot = (id) => Math.max(0, SIGNS.findIndex((s) => s.id === id));
const KEYS = ["one", "two", "name", "where"];
/* #boot is ours. #boot/one/two/name/where is somebody else's, and a bit that's missing is ours again */
export const fromHash = (h) => { const [id, ...rest] = String(h ?? "").replace(/^#/, "").split("/"), ok = SIGNS.some((s) => s.id === id), s = SIGNS[spot(id)], o = { id: s.id, one: s.one, two: s.two, name: "", where: "" }; if (ok) KEYS.forEach((k, i) => { let v = ""; try { v = clean(decodeURIComponent(rest[i] ?? ""), MAX[k]); } catch { v = ""; } if (v) o[k] = v; }); return o; };
export const toHash = (a) => { const s = SIGNS[spot(a.id)], v = KEYS.map((k) => { const x = clean(a[k], MAX[k]); return x === s[k] ? "" : encodeURIComponent(x); }); while (v.length && !v[v.length - 1]) v.pop(); return `#${s.id}${v.length ? `/${v.join("/")}` : ""}`; };
/* as few lines as it'll go in, and nobody left on a line of their own */
export function wrap(measure, text, max, most = 3) {
  const w = text.split(" "); let L = [], l = ""; for (const x of w) { const n = l ? `${l} ${x}` : x; if (measure(n) <= max || !l) l = n; else { L.push(l); l = x; } } L.push(l); if (L.length > most || L.some((s) => measure(s) > max)) return null;
  for (let low = max; L.length > 1;) { low -= 8; const M = []; let m = ""; for (const x of w) { const n = m ? `${m} ${x}` : x; if (measure(n) <= low || !m) m = n; else { M.push(m); m = x; } } M.push(m); if (M.length > L.length || M.some((s) => measure(s) > low) || low < 40) break; L = M; }
  return L;
}
