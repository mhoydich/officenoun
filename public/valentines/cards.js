/* eight valentines. who says it, what they say, and what's in their glasses */
export const CARDS = [
  { id: "game", p: { body: "computerblue", head: "mustard", glasses: "square red" }, line: "i haven’t stopped looking into your eyes.", sees: "the game.", alt: "a football game", wall: "#f6a9b8", up: ["round", "octagon"] },
  { id: "fries", p: { body: "cold", head: "ketchup", glasses: "square black" }, line: "you’re all i need.", sees: "your fries.", alt: "a plate of fries", wall: "#8fb4ff", up: ["lace", "birds"] },
  { id: "clock", p: { body: "teal", head: "watch", glasses: "square black" }, line: "i could listen to you all night.", sees: "the clock.", alt: "a clock", wall: "#ffb81f", up: ["birds", "scroll"] },
  { id: "phone", p: { body: "orange", head: "mug", glasses: "square black" }, line: "you’ve got my full attention.", sees: "their phone.", alt: "a phone with four messages on it", wall: "#79d3bd", up: ["octagon", "wheel"] },
  { id: "dog", p: { body: "slimegreen", head: "owl", glasses: "square yellow saturated" }, line: "i only have eyes for you.", sees: "that dog. he brought flowers.", alt: "a dog with a basket of flowers in his mouth", wall: "#f6a9b8", up: ["wheel", "round"] },
  { id: "car", p: { body: "blue sky", head: "couch", glasses: "square red" }, line: "i’m not going anywhere.", sees: "their car.", alt: "a tow truck, and a car on the end of it", wall: "#ffdc8a", up: ["scroll", "birds"] },
  { id: "mirror", p: { body: "redpinkish", head: "gavel", glasses: "square blue" }, line: "you look amazing.", sees: "the mirror.", alt: "a mirror, with the gavel in it", wall: "#8fb4ff", up: ["octagon", "lace"] },
  { id: "you", p: { body: "blue sky", head: "pencil tip", glasses: "square red" }, line: "i mean it.", sees: "you.", alt: "you", wall: "#ff9fb0", up: ["birds", "round"] },
];
export const FIRST = "game", YOU = { body: "yellow", head: "egg", glasses: "square blue" };
/* a name, or nothing. no brackets, no invisible letters, nothing longer than a name */
export const clean = (s) => String(s ?? "").normalize("NFC").replace(/[\u0000-\u001f\u007f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, " ").replace(/[<>{}[\]\\|^`~#/]/g, " ").replace(/\s+/g, " ").trim().slice(0, 22).trim();
export const spot = (id) => Math.max(0, CARDS.findIndex((c) => c.id === id));
/* #fries, or #fries/Sam */
export function fromHash(h) { const [id, ...to] = String(h ?? "").replace(/^#/, "").split("/"); let name = ""; try { name = decodeURIComponent(to.join("/")); } catch { name = ""; } return { id: CARDS.some((c) => c.id === id) ? id : FIRST, to: clean(name) }; }
export const toHash = (id, to) => `#${id}${clean(to) ? `/${encodeURIComponent(clean(to))}` : ""}`;
export const says = (card, to) => (clean(to) ? `${clean(to)}, ${card.line}` : card.line);
/* as few lines as it'll go in, and nobody left on a line of their own */
export function wrap(measure, text, max, most = 4) {
  const w = text.split(" "); let L = [], l = ""; for (const x of w) { const n = l ? `${l} ${x}` : x; if (measure(n) <= max || !l) l = n; else { L.push(l); l = x; } } L.push(l); if (L.length > most || L.some((s) => measure(s) > max)) return null;
  for (let low = max; L.length > 1;) { low -= 8; const M = []; let m = ""; for (const x of w) { const n = m ? `${m} ${x}` : x; if (measure(n) <= low || !m) m = n; else { M.push(m); m = x; } } M.push(m); if (M.length > L.length || M.some((s) => measure(s) > low) || low < 40) break; L = M; }
  return L;
}
