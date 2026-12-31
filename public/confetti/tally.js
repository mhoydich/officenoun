/* the counting. pure: nothing here touches the page. */
export const HOME = "https://officenoun.xyz/confetti/", ROOM = "#confetti-street", API = "https://pointcast.xyz/api/loom", MOST = 5000;
export const DAWN = Date.UTC(2027, 0, 1, 14), n = (v) => Math.round(v).toLocaleString("en-US");
export const words = (k) => `confetti: ${Math.max(1, Math.min(MOST, Math.floor(k)))}\n${HOME}`;
/* what everybody's left on the street. one line each, and nobody can leave more than a sackful */
export function total(list) { let sum = 0, who = 0; const seen = new Set(); for (const m of Array.isArray(list) ? list : []) { const k = (/^confetti: (\d{1,6})$/m.exec(String(m?.body || "")) || [])[1]; if (!k || (m.from || {}).kind !== "human" || seen.has(m.id)) continue; seen.add(m.id); const v = Number(k); if (v < 1 || v > MOST) continue; sum += v; who++; } return { sum, who }; }
/* an event on the line is c and how far across, 00 to 99 */
export const wave = (x) => "c" + String(Math.max(0, Math.min(99, Math.floor(x * 100)))).padStart(2, "0"), across = (e) => /^c\d\d$/.test(e || "") ? (Number(e.slice(1)) + .5) / 100 : null;
/* the next place to get to 2027, from the office's list of all thirty-seven */
export function next(world, t) { const z = world.zones.find((q) => Date.parse(q.at) > t); return z ? { at: Date.parse(z.at), place: z.places[0], two: z.places.slice(0, 2) } : null; }
export function wait(ms) { const m = Math.max(1, Math.ceil(ms / 60000)); if (m < 60) return m === 1 ? "in a minute" : `in ${m} minutes`; const h = Math.floor(m / 60), q = m % 60; return `in ${h} hour${h === 1 ? "" : "s"}${q ? ` and ${q} minute${q === 1 ? "" : "s"}` : ""}`; }
export const post = (k) => `https://x.com/intent/post?text=${encodeURIComponent(`i threw ${n(k)} bit${k === 1 ? "" : "s"} of confetti and somebody has to sweep it up.`)}&url=${encodeURIComponent(HOME)}`;
/* what he says. he isn't upset */
export const LINES = ["you missed a bit.", "no, go on. i’m fine.", "it’s called job security.", "that one was from lisbon.", "lovely. more.", "i did this bit.", "who’s got a red one?", "it’s in my handle.", "i like the little ones.", "you’ve got some in your hair.", "i’ve only got till morning.", "is there a bin? i’m the bin."];
