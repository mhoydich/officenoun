/* what somebody'd be like if they came in three sizes. pure, nothing here touches the page */
import { BODIES, HEADS, SPECS } from "../chairs/rules.js";
export const LONG = 14, OWN = 34, BEST = "dave";
const N = (head, body, glasses) => ({ head, body, glasses: `square ${glasses}` });
/* ours. there's a fourth */
export const DAVES = { plans: [
  { name: "dave", price: "free", who: N("couch", "blue sky", "red"), lines: ["says hi in the hallway", "3 questions a day", "comes with ads for his podcast"] },
  { name: "other dave", price: "a coffee a month", who: N("mug", "orange", "black"), lines: ["remembers your dog’s name", "helps you move. light things"] },
  { name: "big dave", price: "a ride to the airport", who: N("pencil tip", "blue sky", "red"), lines: ["helps you move. the couch", "tells you about the haircut"] }],
  small: "also dave isn’t available in your region." };
export const FREE = ["says hi in the hallway", "3 questions a day", "comes with ads for a podcast", "likes your photos", "answers by thursday", "holds the elevator", "laughs at one joke a week", "leaves the party at nine", "says happy birthday, late", "knows about the weather", "will get back to you", "nods", "waves from across the street", "asks how you are, walking", "has heard of your band", "wishes you a good weekend"];
export const PLUS = ["remembers your dog’s name", "helps you move. light things", "answers the same day", "5x more jokes", "saves you a seat", "tells you about the spinach", "fewer ads", "listens to the whole story", "waters your plants", "lends you a pen. wants it back", "goes to the thing with you", "brings a snack for two", "holds your coat", "knows how you take your coffee", "comes to see your band", "laughs at the second telling"];
export const MAX = ["helps you move. the couch", "picks up at 3am", "tells you about the haircut", "no ads", "comes to the airport. parks", "keeps a secret. no time limit", "reads the scary email first", "sits there and says nothing", "remembers what you said in 2019", "unlimited soup", "holds the ladder", "comes to the dentist", "turns up before you ask", "takes your side, then tells you", "carries the drums for your band", "has a key to your place"];
export const PRICES = [["free"], ["a coffee a month", "half a sandwich", "a postcard a year", "a compliment a week", "the good parking spot", "a song on a tape"], ["a ride to the airport", "the last donut", "your good umbrella", "a key to your place", "your mom’s lasagna", "two weeks’ notice"]];
export const SMALL = ["limits reset on monday.", "prices may go up after lunch.", "cancel any time. nobody’ll mind.", "not available on sundays.", "offer ends when the coffee does."];
/* a name, or a line of your own: one line, nothing odd in it, and not too long */
export const tidy = (s, max = LONG) => [...String(s ?? "").normalize("NFC").replace(/[^\p{L}\p{M}\p{N} .,'’&?-]/gu, " ").replace(/\s+/g, " ").trim().replace(/'/g, "’")].slice(0, max).join("").trim();
const rnd = (s) => () => (s = (s * 16807 + 11) % 2147483647) / 2147483647, TOP = 46656;
export const fresh = () => Math.floor(Math.random() * TOP);
const pick = (g, a) => a[Math.floor(g() * a.length)], two = (g, a, n) => { const b = [...a], out = []; while (out.length < n) out.push(b.splice(Math.floor(g() * b.length), 1)[0]); return out; };
/* who it is. they're the same person in all three sizes, they only change their sweater */
export function person(seed) { const g = rnd(seed * 11 + 5); g(); g(); const head = pick(g, HEADS.filter((h) => !["couch", "ring"].includes(h))), glasses = pick(g, SPECS), b = two(g, BODIES, 3); return b.map((body, i) => ({ head, body, glasses, z: [5.6, 6.6, 7.9][i] })); }
/* one plan. i's which size, seed's which one of them */
export function plan(name, i, seed, own = "", who = person(0)[i]) { const g = rnd(seed * 7 + i * 101 + 13); g(); g(); const price = pick(g, PRICES[i]), lines = two(g, [FREE, PLUS, MAX][i], i ? 2 : 3); if (own) lines[lines.length - 1] = own; return { name: [name, `${name} plus`, `${name} max`][i], price, who, lines }; }
/* m: { name, seeds: [a, b, c, who], own: ["", "", ""] }. with no name and no seeds it's the daves */
export function offer(m) {
  const own = (m?.own || []).map((s) => tidy(s, OWN)), name = tidy(m?.name).toLocaleLowerCase("en") || BEST; if (!m?.seeds) { const d = DAVES.plans.map((p, i) => ({ ...p, lines: own[i] ? [...p.lines.slice(0, -1), own[i]] : p.lines })); if (name === BEST) return { name, plans: d, small: DAVES.small }; return { name, plans: d.map((p, i) => ({ ...p, name: [name, `${name} plus`, `${name} max`][i], lines: p.lines.map((s) => s.replace("his podcast", "a podcast")) })), small: SMALL[0] }; }
  const them = person(m.seeds[3] || 0); return { name, plans: [0, 1, 2].map((i) => plan(name, i, m.seeds[i], own[i], them[i])), small: SMALL[(m.seeds[0] + m.seeds[1] + m.seeds[2]) % SMALL.length] };
}
export const warn = (name) => `${name} can make mistakes. check important info.`;
export const say = (o) => `Choose your ${o.name}. ${o.plans.map((p, i) => `${p.name}, ${p.price}: ${i ? `everything in ${o.plans[i - 1].name}, and ` : ""}${p.lines.join("; ")}.`).join(" ")} ${warn(o.name)} ${o.small}`;
/* #maria/1a-2b-3c-4d/your%20own/line/s */
export function toHash(m) { const own = (m.own || []).map((s) => tidy(s, OWN)), e = encodeURIComponent, parts = [e(tidy(m.name) || BEST), m.seeds ? m.seeds.map((n) => n.toString(36)).join("-") : "ours"]; if (own.some(Boolean)) parts.push(...own.map((s) => e(s) || "~")); return "#" + parts.join("/"); }
export function fromHash(h) {
  const p = String(h || "").replace(/^#/, "").split("/"); if (!p[0]) return null; const d = (s) => { try { return decodeURIComponent(s || ""); } catch { return ""; } }, name = tidy(d(p[0])); if (!name) return null;
  const q = /^([0-9a-z]{1,3})-([0-9a-z]{1,3})-([0-9a-z]{1,3})-([0-9a-z]{1,3})$/.exec(p[1] || ""), own = [2, 3, 4].map((i) => p[i] === "~" ? "" : tidy(d(p[i]), OWN)); return { name, seeds: q ? q.slice(1).map((s) => parseInt(s, 36) % TOP) : null, own };
}
