/* who's watered it. no names: what you looked like, and that's all. nothing here touches the page */
import { HEADS, BODIES, SPECS } from "../chairs/rules.js";
export const PLACE = "https://officenoun.xyz/houseplant", API = "https://pointcast.xyz/api/loom", DAY = 864e5;
/* one line on a public board: watered the plant: cheese, teal, square red */
export const words = (w) => `watered the plant: ${w.head}, ${w.body}, ${w.glasses}`;
export function read(s) { const m = /^watered the plant: ([a-z ]+), ([a-z ]+), ([a-z ]+)$/m.exec(String(s || "")); return m && HEADS.includes(m[1]) && BODIES.includes(m[2]) && SPECS.includes(m[3]) ? { head: m[1], body: m[2], glasses: m[3] } : null; }
/* everybody who has, oldest first. the board puts the very old ones away, so it says how many it's put away */
export function tally(j) { const seen = new Set(), list = (Array.isArray(j?.messages) ? j.messages : []).filter((m) => m && !m.hidden && !m.via && !m.parent && !seen.has(m.id) && seen.add(m.id)).map((m) => ({ id: m.id, at: Date.parse(m.at), who: read(m.body) })).filter((m) => m.who && m.at).sort((a, b) => a.at - b.at); return { list, n: list.length + Math.max(0, Number(j?.log?.archivedCount) || 0) }; }
/* what there is to say about it, now that it's had this many */
export const SAYS = ["It’s in a pot. It’s doing its best.", "It’s perked up.", "There are two of them now.", "It’s having friends over.", "That’s grass. That’s indoors.", "It’s got a flower on.", "It’s gone past the light switch.", "There are pink ones. Nobody ordered pink ones.", "We can’t find the baseboard.", "Something’s come up behind it. We think that one’s dead.", "It’s asked for a bigger pot.", "It’s got the wall.", "That’s a tree.", "It’s found the ceiling.", "We can’t find the door.", "There’s somebody in there.", "Somebody’s moved in next to the pot. He says it’s only till Friday.", "There’s one on the lights.", "This one brought a flower, to be fair.", "That one likes it that way up."];
export const says = (n) => SAYS[Math.min(n, SAYS.length - 1)], FULL = SAYS.length - 1;
export const count = (n) => n === 0 ? "Nobody’s watered it yet." : n === 1 ? "It’s been watered once." : n === 2 ? "It’s been watered twice." : `It’s been watered ${n} times.`;
/* once a day's plenty. it goes by your own clock */
export const today = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
export const when = (at, zone) => new Intl.DateTimeFormat("en-US", { weekday: "short", hour: "numeric", minute: "2-digit", ...(zone ? { timeZone: zone } : {}) }).format(at).replace(",", "").replace(/\s?([AP])M$/, (_, q) => `${q.toLowerCase()}m`);
