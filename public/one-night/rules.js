// What the page says and when. There's no page and no network in here, so it can be tested by itself.
export const KT = "KT1JmXsLWnLFWc2quAL3ju5wPup8yZxMMem5";
export const PIECES = [
  { slug: "before", name: "One night: 11:59", title: "11:59", line: "The street’s clean. It’s got about a minute.", due: "It’s due up tonight at about eight, Pacific." },
  { slug: "midnight", name: "One night: midnight", title: "Midnight", line: "Well, that’s that.", due: "It’s due up at about midnight, Pacific." },
  { slug: "morning", name: "One night: the morning after", title: "The morning after", line: "He’s done most of it.", due: "It’s due up at about midnight, Pacific." },
];
export const FOURTH = "One night: all swept up";
/** we look every day at noon in Los Angeles, and January 31's the last one */
export const LAST = Date.UTC(2027, 0, 31, 20);
/** which picture's at the top. it goes by the visitor's own clock */
export function stage(d) { const y = d.getFullYear(), h = d.getHours(); if (y < 2027) return 0; return y === 2027 && d.getMonth() === 0 && d.getDate() === 1 && h < 6 ? 1 : 2; }
/** somebody typed something. it's a tezos address, or a .tez name, or neither */
export function read(text) {
  const s = String(text ?? "").trim(); if (/^tz[1-4][1-9A-HJ-NP-Za-km-z]{33}$/.test(s)) return { address: s };
  const n = s.toLowerCase().replace(/^@/, "").replace(/\.tez$/, ""); return /^[a-z0-9][a-z0-9._-]{0,60}$/.test(n) && !/^tz[1-4][a-z0-9]{20,}$/.test(n) ? { name: n + ".tez" } : null;
}
const COUNT = ["None of the three are in there yet.", "That’s one of the three.", "That’s two of the three."], list = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1));
/** held says which of the three are in there. up says which have come out so far */
export function tally(held, up, now, four = false) {
  if (four) return "That’s all four. He’s very pleased.";
  const n = held.filter(Boolean).length, need = PIECES.filter((p, i) => !held[i] && up[i]), over = now >= LAST;
  if (n === 3) return over ? "That’s all three. We stopped sending the fourth one out on January 31." : "That’s all three. We look every day at noon, Pacific, so the fourth one’s on its way to you after the next one.";
  return `${COUNT[n]}${need.length ? ` ${need.length === 1 ? "You still need this one" : "You still need these"}: ${list(need.map((p) => p.title))}.` : ""}${over ? " They’re still free, but we stopped sending the fourth one out on January 31." : ""}`;
}
