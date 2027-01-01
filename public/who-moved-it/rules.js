/* how far it is, and who to tell. nothing in here draws */
export const PUSHES = 18, START = 46, END = 160;
export const at = (n) => START + (END - START) * Math.min(PUSHES, Math.max(0, n)) / PUSHES;
/* what it says while you're pushing */
export const say = (n) => n >= PUSHES ? "That’s it." : n >= PUSHES - 3 ? "Nearly." : n >= PUSHES / 2 + 3 ? "He’s got his shoulder to it." : n >= PUSHES / 2 ? "Halfway." : n >= 4 ? "It’s moving." : n >= 1 ? "Keep going." : "";
const clean = (s, max) => String(s ?? "").replace(/[^\p{L}\p{M}\p{N} .,'’&!?-]/gu, "").replace(/\s+/g, " ").trim().slice(0, max).trim();
export const name = (s) => clean(s, 18), what = (s) => clean(s, 24).replace(/[.!?,]+$/, "");
export const THINGS = ["the printer", "the deadline", "the whole team", "that one email", "the couch"];
export const known = (n) => n ? `we know it was you, ${n}.` : "we know it was you.";
export const story = (w) => `You moved ${w || "the block"}, and you didn’t say anything. Somebody noticed.`;
/* #name/what, both of them optional */
export const toLink = (n, w) => { const a = name(n), b = what(w); return "https://officenoun.xyz/who-moved-it/" + (a || b ? `#${encodeURIComponent(a)}/${encodeURIComponent(b)}` : ""); };
export function fromLink(hash) { const s = String(hash || "").replace(/^#/, ""); if (!s.includes("/")) return null; try { const [a, b] = s.split("/").map(decodeURIComponent), n = name(a), w = what(b); return n || w ? { name: n, what: w } : null; } catch { return null; } }
/* the words on the side of the block, in up to three lines */
export function wrap(s, fits) { const out = []; for (const w of String(s).split(" ")) { const last = out[out.length - 1]; if (last && fits(`${last} ${w}`)) out[out.length - 1] = `${last} ${w}`; else out.push(w); } return out; }
