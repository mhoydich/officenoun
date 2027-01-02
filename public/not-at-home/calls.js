/* who's not at home, until when, and who he lets in */
export const LONG = 18, MOST = 6;
export const UNTIL = [["monday", "until monday."], ["lunch", "until after lunch."], ["book", "until the book’s finished."], ["toast", "until there’s no more toast."], ["spring", "until spring."], ["notice", "until further notice."]];
/* what he says if you keep knocking */
export const ANSWERS = ["not at home.", "still not at home.", "that’s a portrait.", "it’s a very good portrait.", "i couldn’t possibly say.", "not at home. nice coat, though.", "you could leave a card.", "not at home."];
export const tidy = (s, n = LONG) => [...String(s ?? "").normalize("NFC").replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029<>]/g, " ").replace(/\s+/g, " ").trim()].slice(0, n).join("").trim();
/* a number for a name, so the link doesn't have the name in it. capitals, spaces and accents don't matter */
const plain = (s) => String(s ?? "").normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
export const key = (s) => { const p = plain(s); if (!p) return ""; let h = 2166136261; for (const q of new TextEncoder().encode("at home to " + p)) { h ^= q; h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };
export const keys = (list) => [...new Set(String(list ?? "").split(/[,;\n]|\band\b|&/i).map(key).filter(Boolean))].slice(0, MOST);
export const comes = (name, ks) => { const k = key(name); return !!k && ks.includes(k); };
/* somebody to draw them as. the same name's always the same somebody */
export const looks = (name, all, not) => { const a = all.filter((q) => q !== not), k = key(name); return k ? a[parseInt(k, 36) % a.length] : a[a.length - 1]; };
export const until = (u) => (UNTIL.find(([k]) => k === u) || UNTIL[0])[1];
export const sign = (name, u) => [`${name || "nobody"} is not at home.`, until(u)];
/* #name/until/doing/who/numbers */
export const toHash = ({ name, until: u, doing, who, list }) => (tidy(name) ? "#" + [encodeURIComponent(tidy(name)), u, doing, who, ...(list.length ? [list.join(".")] : [])].join("/") : "");
export const fromHash = (h, people, doings) => { const m = String(h || "").replace(/^#/, "").split("/"); if (m.length < 1 || !m[0]) return null; let name; try { name = tidy(decodeURIComponent(m[0])); } catch { return null; } if (!name) return null; const one = (q, all) => (all.includes(q) ? q : all[0]); return { name, until: one(m[1], UNTIL.map(([k]) => k)), doing: one(m[2], doings), who: one(m[3], people), list: String(m[4] || "").split(".").filter((q) => /^[a-z0-9]{1,8}$/.test(q)).slice(0, MOST) }; };
