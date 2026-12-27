/* the part of live-lib/desk.js that picks somebody's Noun, for the browser. same number in, same Noun out · CC0 */
import parts from "./copied/parts.js";

export const palette = parts.palette;
export const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const NO = /^(void|undead|weed|pill|cannedham|bomb|beer|wine|wine-barrel|peyote|skeleton-hat|ghost-B)$/;
const heads = parts.heads.filter(([n]) => !NO.test(n));
const glasses = parts.glasses.filter(([n]) => /square-(black|red|blue|grey-light|blue-med-saturated|black-eyes-red|fullblack)$/.test(n));
const pick = (r, l) => l[Math.floor(r() * l.length)];

export function cast(seed) {
  const r = rng(seed), head = pick(r, heads), body = pick(r, parts.bodies), acc = pick(r, parts.accessories);
  return { head, body, acc, glasses: pick(r, glasses) };
}

/* "fax-machine" -> "fax machine", for saying out loud */
export const nice = (n) => n.replace(/[-_](?:[a-z]|\d+)$/i, "").replaceAll("-", " ");
