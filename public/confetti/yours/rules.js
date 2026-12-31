/* how much of the street is yours. there are a billion pieces of confetti, and we've said every one's an inch square.
   solana works out where a wallet keeps a coin from three addresses, so we can as well, and nobody has to connect anything */
import { isKey, holds, keepsAt, curveOf, OFFICE } from "../../market/floor/numbers.js";
import { COIN } from "../coin.js";
export const ALL = 1e9, UNIT = 1e6, NEW = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb", READER = "https://solana.api.pocket.network";
/* flat things, in square feet. the last one that fits is the one he uses */
export const THINGS = [[1, "floor tile"], [6, "doormat"], [20, "door"], [33, "queen bed"], [162, "parking space"], [880, "pickleball court"], [4700, "basketball court"], [57600, "football field"]];
export const PACE = 50; // square feet a minute, with a push broom
export const feet = (n) => n / 144;
const ONES = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"], word = (n) => ONES[n] ?? n.toLocaleString("en-US");
const plural = (s) => (/x$/.test(s) ? s + "es" : s + "s");
export function like(ft) { const t = THINGS.findLast((x) => ft >= x[0] * .95); if (!t) return { thing: "", say: "less than a floor tile" }; const n = Math.max(1, Math.round(ft / t[0])); return { thing: t[1], n, say: n === 1 ? `about one ${t[1]}` : `about ${word(n)} ${plural(t[1])}` }; }
export function size(ft) { return ft < 1 ? `${Math.max(1, Math.round(ft * 144))} square ${Math.round(ft * 144) <= 1 ? "inch" : "inches"}` : ft < 1.5 ? "one square foot" : `${Math.round(ft).toLocaleString("en-US")} square feet`; }
export const secs = (ft) => (ft / PACE) * 60;
const n_ = (n, s) => `${n} ${s}${n === 1 ? "" : "s"}`;
export function takes(s) { if (s < 1.5) return "a second"; if (s < 90) return n_(Math.round(s), "second"); const m = Math.round(s / 60); if (m < 60) return n_(m, "minute"); if (m < 2880) { const h = Math.floor(m / 60), r = m % 60; return n_(h, "hour") + (r ? ` and ${n_(r, "minute")}` : ""); } return n_(Math.round(m / 1440), "day"); }
/* if you start at midnight on january 1 */
export function done(s) {
  if (s < 60) return "Start at midnight and you’re done before the song’s over.";
  const m = Math.round(s / 60); if (m >= 1440) { const d = 1 + Math.floor(m / 1440); if (d > 31) return "Start at midnight and you’ll still be here in February."; return `Start at midnight and you’re done on January ${d}.`; }
  const h = Math.floor(m / 60), r = String(m % 60).padStart(2, "0"); return m === 720 ? "Start at midnight and you’re done at noon." : `Start at midnight and you’re done at ${h % 12 || 12}:${r} ${h < 12 ? "am" : "pm"}.`;
}
export const where = (owner) => keepsAt(owner, NEW, COIN);
/* what a wallet's got, read off solana. null is nobody would say */
export async function pieces(owner, ask = fetch) {
  const at = await where(owner), r = await ask(READER, { method: "POST", signal: AbortSignal.timeout(12000), headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getAccountInfo", params: [at, { encoding: "base64", commitment: "confirmed" }] }) }), j = await r.json();
  if (j.error || !j.result || !("value" in j.result)) throw new Error("no answer"); const v = j.result.value; if (!v) return 0; const h = holds(v.data[0]); return h && h.mint === COIN ? h.amount / UNIT : 0;
}
export const tidy = (s) => String(s ?? "").trim().replace(/^.*\/(?:account|address|profile)\//, "").replace(/[/?#].*$/, "");
export const right = (s) => isKey(s) && s.length > 31;
/* everything he says about it */
export async function verdict(owner, n) {
  if (owner === OFFICE) return { kind: "ours", title: "That’s ours.", lines: ["We hold some, and he sweeps all of it."] };
  if (owner === COIN) return { kind: "wrong", title: "That’s the confetti.", lines: ["It needs to be the address of a wallet that’s got some."] };
  if (owner === await curveOf(COIN)) return { kind: "pump", title: "Nobody’s thrown those yet.", lines: ["That’s where pump keeps the ones that haven’t been bought."] };
  if (!(n > 0)) return { kind: "none", title: "None of this is yours.", lines: ["You’re free to go. Happy new year."] };
  const ft = feet(n), s = secs(ft), l = like(ft), c = n < 1 ? "less than one piece" : `${Math.floor(n).toLocaleString("en-US")} ${Math.floor(n) === 1 ? "piece" : "pieces"}`;
  return { kind: "yours", n, ft, thing: l.thing, many: l.n || 0, secs: s, title: "This bit’s yours.", lines: [`You’ve got ${c}. If every one’s an inch square, that’s ${size(ft)}, or ${l.say}.`, `He thinks it’ll take you ${takes(s)}. ${done(s)}`] };
}
