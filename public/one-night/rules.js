// What the page says and when. There's no page and no network in here, so it can be tested by itself.
export const KT = "KT1JmXsLWnLFWc2quAL3ju5wPup8yZxMMem5";
export const PIECES = [
  { slug: "before", name: "One night: 11:59", title: "11:59", line: "The street’s clean. It’s got about a minute.", due: "It’s due up tonight at about eight, Pacific." },
  { slug: "midnight", name: "One night: midnight", title: "Midnight", line: "Well, that’s that.", due: "It’s due up at about midnight, Pacific." },
  { slug: "morning", name: "One night: the morning after", title: "The morning after", line: "He’s done most of it.", due: "It’s due up at about midnight, Pacific." },
];
/** noon in Los Angeles on January 1. that's when we look at who's got all three */
export const NOON = Date.UTC(2027, 0, 1, 20);
/** which picture's at the top. it goes by the visitor's own clock */
export function stage(d) { const y = d.getFullYear(), h = d.getHours(); if (y < 2027) return 0; return y === 2027 && d.getMonth() === 0 && d.getDate() === 1 && h < 6 ? 1 : 2; }
/** somebody typed something. it's a tezos address, or a .tez name, or neither */
export function read(text) {
  const s = String(text ?? "").trim(); if (/^tz[1-4][1-9A-HJ-NP-Za-km-z]{33}$/.test(s)) return { address: s };
  const n = s.toLowerCase().replace(/^@/, "").replace(/\.tez$/, ""); return /^[a-z0-9][a-z0-9._-]{0,60}$/.test(n) && !/^tz[1-4][a-z0-9]{20,}$/.test(n) ? { name: n + ".tez" } : null;
}
const COUNT = ["None of the three are in there yet.", "That’s one of the three.", "That’s two of the three."], list = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1));
/** held says which of the three are in there. up says which have come out so far */
export function tally(held, up, now) {
  const n = held.filter(Boolean).length, need = PIECES.filter((p, i) => !held[i]), out = need.filter((p) => up[PIECES.indexOf(p)]), waits = need.filter((p) => !up[PIECES.indexOf(p)]);
  if (n === 3) return now < NOON ? "That’s all three. Keep them where they are till noon Pacific on January 1, and the fourth one’s yours." : "That’s all three. We made the list at noon Pacific on January 1, and if you had them all by then, the fourth one’s on its way.";
  if (now >= NOON) return `${COUNT[n]} The list was made at noon on January 1, but the three are still free.`;
  return `${COUNT[n]}${out.length ? ` ${out.length === 1 ? "This one’s" : "These are"} up now: ${list(out.map((p) => p.title))}.` : ""}${waits.length ? ` ${out.length ? "Still to come" : "The rest aren’t out yet"}: ${list(waits.map((p) => p.title))}.` : ""}`;
}
