/* sallie gardner went past twelve cameras on june 19, 1878. eleven of the pictures are one stride, about a twenty-fifth of a second apart. the twelfth is her standing still. nothing here touches the page */
export const RATE = 25, STRIDE = 11, BEAT = STRIDE / RATE, SLOWS = 1.7, STILL = 11;
/* which picture, this many seconds into her run */
export const at = (p) => Math.floor(Math.max(0, p) * RATE + 1e-6) % STRIDE;
/* how far she's got, this long after she's been told, and how fast she's going. she runs down like a gramophone */
export const down = (u) => { u = Math.max(0, Math.min(SLOWS, u)); return u - (u * u / SLOWS) * .46; }, pace = (u) => 1 - .92 * Math.max(0, Math.min(1, u / SLOWS));
/* june 19, 1878, by your own calendar */
export function since(d = new Date()) { const day = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); let y = d.getFullYear(); if (day < Date.UTC(y, 5, 19)) y--; return { years: y - 1878, days: Math.round((day - Date.UTC(y, 5, 19)) / 864e5) }; }
const s = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
export const ran = (d) => { const q = since(d); return `${s(q.years, "year")}${q.days ? ` and ${s(q.days, "day")}` : ""}`; };
export const rested = (n) => (n < 60 ? s(n, "second") : n < 3600 ? s(Math.floor(n / 60), "minute") : s(Math.floor(n / 3600), "hour"));
/* what gets said. sallie, her rider, and our couch, who knows about stopping */
export const FIRST = [["rider", "where were we going?"], ["sallie", "nobody ever said."]];
export const TALKS = [
  [["sallie", "did we win?"], ["rider", "it was just us."]],
  [["rider", "can i get down?"], ["sallie", "have you been up there|the whole time?"]],
  [["sallie", "my legs are still going."], ["couch", "that wears off."]],
  [["rider", "what do people do?"], ["couch", "this."]],
  [["sallie", "is it always this quiet?"], ["rider", "i couldn’t tell you."]],
  [["sallie", "are we still on|for monday?"], ["couch", "if you like."]],
];
export const ASKS = ["you can stop.", "that’ll do.", "sit down a minute.", "it’s friday somewhere."];
export const OFFS = ["i missed it.", "it’s different if you|don’t have to.", "just a little one.", "i know the way now.", "once round|and then tea."];
export const WAITS = [["sallie", "this is nice."], ["rider", "no rush."], ["couch", "take your time."], ["sallie", "what’s that bird?"], ["sallie", "we should do this more."]];
/* and a note, for when it's you */
export const LONG = 16, OWN = 34, BACKS = [["monday", "back monday."], ["lunch", "back after lunch."], ["tomorrow", "back tomorrow."], ["march", "back in march."], ["warm", "back when it’s warm."], ["know", "back when i know|where i’m going."]];
export const tidy = (v, n = LONG) => [...String(v ?? "").normalize("NFC").replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029<>|]/g, " ").replace(/\s+/g, " ").trim()].slice(0, n).join("").trim();
/* two lines when it won't go on one */
export const two = (v, n = 20) => { const w = v.split(" "); if (v.length <= n || w.length < 2) return [v]; let b = [v], low = 99; for (let i = 1; i < w.length; i++) { const a = [w.slice(0, i).join(" "), w.slice(i).join(" ")], m = Math.max(...a.map((q) => q.length)); if (m < low) { low = m; b = a; } } return b; };
const end = (v) => (/[.!?…]$/.test(v) ? v : v + ".");
export const back = ({ when, own }) => (own ? two(end(own)) : (BACKS.find(([k]) => k === when) || BACKS[0])[1].split("|"));
export const note = (me) => [...(me.name ? [`${me.name}’s out.`] : []), ...back(me)];
/* the way you'd write it if it wasn't on a sign */
export const proper = (v) => v.replace(/(^|[.!?] )(\p{Ll})/gu, (_, a, b) => a + b.toUpperCase()).replace(/\b(monday|march)\b/g, (q) => q[0].toUpperCase() + q.slice(1)).replace(/\bi(?=[ ’])/g, "I");
/* #monday/Name, or #~in your own words/Name */
export const toHash = (me) => "#" + [me.own ? "~" + encodeURIComponent(tidy(me.own, OWN)) : me.when, ...(me.name ? [encodeURIComponent(tidy(me.name))] : [])].join("/");
export function fromHash(h) { const m = String(h || "").replace(/^#/, "").split("/"); if (!m[0]) return null; try { const own = m[0][0] === "~" ? tidy(decodeURIComponent(m[0].slice(1)), OWN) : "", when = own ? BACKS[0][0] : m[0], name = tidy(decodeURIComponent(m[1] || "")); return own || BACKS.some(([k]) => k === when) ? { name, when, own } : null; } catch { return null; } }
