/* the end credits of somebody's year. pure: nothing here touches the page. */
import { check, HEAVY } from "../last-meeting/agenda.js";
export { HEAVY };
export const HOME = "https://officenoun.xyz/credits/", ROOM = "#end-credits", API = "https://pointcast.xyz/api/loom", MOST = 12, JOB = 26, WHO = 30;
/* we roll everybody's at midnight in new york, and again at ours. after that there's nothing left to put yours in */
export const CLOSES = Date.UTC(2027, 0, 1, 7, 30), YEAR = "2026";
/* things people do for you, that nobody puts on a form */
export const JOBS = ["catering", "transportation", "tech support", "emotional support", "music", "lighting", "wardrobe", "stunts", "hair and makeup", "good advice", "bad advice", "answered the phone", "laughed at the joke", "lent us the ladder", "stayed late", "drove to the airport", "based on an idea by", "directed by"];
export const OURS = [{ job: "catering", who: "Mom" }, { job: "transportation", who: "Dave and his truck" }, { job: "tech support", who: "The one cousin" }, { job: "lighting", who: "The fridge, 2 am" }, { job: "wardrobe", who: "The same hoodie" }, { job: "stunts", who: "My back" }, { job: "emotional support", who: "The dog" }];
export const clean = (s, n) => [...String(s ?? "").normalize("NFC").replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}]/gu, " ").replace(/\s+/g, " ").trim()].slice(0, n).join("").trim();
export const tidy = (lines) => (lines || []).map((l) => ({ job: clean(l.job, JOB), who: clean(l.who, WHO) })).filter((l) => l.who).slice(0, MOST);
/* what goes up the screen */
export function items(lines, from) {
  const L = tidy(lines), f = clean(from, WHO); return [
    { k: "title", t: YEAR, z: 30, s: f ? `starring ${f}` : "the end credits" }, { k: "gap", h: 30 },
    ...L.map((l) => ({ k: "line", job: l.job || "with", who: l.who })),
    { k: "gap", h: 8 }, { k: "note", t: L.length % 2 ? "One printer was harmed." : "Any resemblance to a normal year is a coincidence." }, { k: "gap", h: 26 },
    { k: "note", t: "and", fill: "#ffb81f" }, { k: "title", t: "You", z: 25 }, { k: "note", t: "as yourself", fill: "#fff1d2" }];
}
/* the names go after the #, so they stay on your phone and whoever's you send it to */
const put = (s) => encodeURIComponent(s).replace(/~/g, "%7E").replace(/_/g, "%5F").replace(/%20/g, "_"), get = (s) => { try { return decodeURIComponent(String(s).replace(/_/g, "%20")); } catch { return ""; } };
export const link = (lines, from) => HOME + "#" + [put(clean(from, WHO)), ...tidy(lines).flatMap((l) => [put(l.job), put(l.who)])].join("~");
export function open(h) { const b = String(h || "").replace(/^#/, "").split("~"); if (b.length < 3) return null; const lines = []; for (let i = 1; i + 1 < b.length && lines.length < MOST; i += 2) lines.push({ job: get(b[i]), who: get(b[i + 1]) }); const L = tidy(lines); return L.length ? { from: clean(get(b[0]), WHO), lines: L } : null; }
/* what we'd say to somebody before their line goes on a public board */
export function why(lines, from) { const L = tidy(lines); if (!L.length) return "Put somebody’s name in first."; for (const l of L) { const c = check(`${l.job} ${l.who}`, clean(from, 24)); if (c.why) return c.why; } return ""; }
export const words = (lines, from) => ["end credits", ...tidy(lines).map((l) => `${l.job || "with"}: ${l.who}`), ...(clean(from, WHO) ? [`from: ${clean(from, WHO)}`] : [])].join("\n");
export const post = (lines, from) => { const t = ["my end credits for 2026.", ""]; for (const l of tidy(lines)) { const x = `${l.job || "with"}: ${l.who}`; if ([...t, x].join("\n").length > 225) break; t.push(x); } return `https://x.com/intent/post?text=${encodeURIComponent(t.join("\n") + "\n")}&url=${encodeURIComponent(link(lines, from))}`; };
