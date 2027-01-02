/* a note, who it's for and who it's from. all three live in the link and nowhere else */
import { tidy } from "../ate-it/words.js";
export const PLACE = "https://officenoun.xyz/paper-airplane/", LONG = 18, MUCH = 120;
export const say = (s) => [...String(s ?? "").normalize("NFC").replace(/\r\n?/g, "\n").replace(/[^\n\P{Cc}]|[\p{Cf}\p{Cs}\p{Co}<>]/gu, "").replace(/[^\S\n]+/g, " ").replace(/\n{2,}/g, "\n").trimStart()].slice(0, MUCH).join("");
const safe = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (q) => `%${q.charCodeAt(0).toString(16).toUpperCase()}`);
export const toHash = ({ note, to = "", from = "" }) => "#" + [say(note).trim(), tidy(to).trim(), tidy(from).trim()].map(safe).join("/").replace(/\/+$/, "");
export function fromHash(h) { const p = String(h || "").replace(/^#/, "").split("/"); if (!p[0] || p.length > 3) return null; let d; try { d = p.map(decodeURIComponent); } catch { return null; } const note = say(d[0]).trim(); return note ? { note, to: tidy(d[1]).trim(), from: tidy(d[2]).trim() } : null; }
/* if you can't think of anything */
export const ONES = ["did you get my email?", "are you going to eat that?", "come outside.", "you’re on mute.", "i’m bored. are you bored?", "we’re out of coffee.", "it’s friday somewhere.", "this was going to be a meeting.", "nice sweater.", "what does dave do?", "i saved you a donut.", "sorry. i had to throw something."];
export const next = (now) => ONES[(ONES.indexOf(now) + 1) % ONES.length];
/* what it says under it when one turns up */
export const thrown = ({ to, from }) => `${from || "Somebody"} threw this at you${to ? `, ${to}` : ""}.`;
/* most of the world uses a4, and these don't */
export const letterPaper = (lang) => /-(US|CA|MX|PH|CO|CL|VE|PR|GT|CR|PA|SV|HN|NI|DO)\b/i.test(lang || "") || /^en$/i.test(lang || "");
