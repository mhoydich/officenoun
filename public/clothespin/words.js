/* what gets said, and what goes in a link */
export const LONG = 18, tidy = (s) => String(s ?? "").normalize("NFC").replace(/[\p{C}<>"“”/#]/gu, "").replace(/\s+/g, " ").trim().slice(0, LONG).trim();
const N = ["Nought", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"];
const EXTRA = { 1: "That’s one clothespin.", 3: "It’s a look.", 5: "You can hardly tell.", 7: "You rustle a bit.", 10: "Somebody’s noticed.", 13: "We’re not superstitious.", 15: "Nobody’s counting.", 20: "There’s more laundry.", 25: "You’re mostly clothespin now.", 31: "That’s a month of them.", 40: "You’d never blow away.", 50: "We’re out of clothespins." };
/* how long you held on, as a part of the longest. it lands best at a bit over a third, a bit under a half, and again near the end */
export const FULL = 1250, hint = (h) => h < .31 ? "Hold on a bit longer." : h < .39 ? "That was the one, too." : h < .425 ? "So close." : h < .49 ? "That was nearly it." : h < .6 ? "Let go a bit sooner." : h < .8 ? "Sooner. Or a lot later." : h < .89 ? "So close." : "That’s too long.";
export function missed(n, how, h) { const a = n === 1 ? "Missed." : `${N[n] || n}.`; if (how === "head") return `${a} It’s on its head. That doesn’t count, we checked.`; if (how === "floor") return `${a} It’s the right way up. It’s on the floor.`; return `${a} ${EXTRA[n] || (n > 1 ? hint(h) : "")}`.trim(); }
export const landed = (n) => n === 1 ? "You got it first time. Nobody saw." : `You got it on try ${n}. Nobody saw.`;
export const again = (k) => k === 2 ? "Twice in a row." : `${N[k] || k} in a row.`;
export const claim = (name, n) => n === 1 ? `${name} says it landed first time.` : `${name} says it landed on try ${n}.`;
export const gaveUp = (name, n) => `${name} has missed ${n === 1 ? "one" : n}.`;
/* #12/Ana is somebody who got it on try 12. #missed/23/Ana is somebody who hasn't yet */
export const toHash = ({ name, n, got }) => `#${got ? "" : "missed/"}${n}/${encodeURIComponent(name).replace(/[!'()*]/g, (q) => "%" + q.charCodeAt(0).toString(16).toUpperCase())}`;
export function fromHash(h) { const m = /^#(missed\/)?([1-9]\d{0,3})\/([^/]+)$/.exec(h || ""); if (!m) return null; let name; try { name = tidy(decodeURIComponent(m[3])); } catch { return null; } return name ? { name, n: +m[2], got: !m[1] } : null; }
