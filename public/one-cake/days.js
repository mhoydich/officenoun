/* the days that get a cake anyway, and what's already on it when your birthday's the same day */
export const DAYS = [
  { k: "newyear", label: "New Year’s Day", on: [0, 1], top: ["HAPPY", "NEW YEAR"], col: "#c92c12" },
  { k: "valentine", label: "Valentine’s Day", on: [1, 14], top: ["HAPPY", "VALENTINE’S"], col: "#d6336c" },
  { k: "patrick", label: "St. Patrick’s Day", on: [2, 17], top: ["HAPPY", "ST. PATRICK’S"], col: "#1f8a4c" },
  { k: "july", label: "The Fourth of July", on: [6, 4], top: ["HAPPY", "4TH OF JULY"], col: "#33488f" },
  { k: "halloween", label: "Halloween", on: [9, 31], top: ["HAPPY", "HALLOWEEN"], col: "#e8590c" },
  { k: "thanks", label: "Thanksgiving", on: null, top: ["HAPPY", "THANKSGIVING"], col: "#a3541a" },
  { k: "xmas", label: "Christmas", on: [11, 25], top: ["MERRY", "CHRISTMAS"], col: "#c92c12" },
  { k: "eve", label: "New Year’s Eve", on: [11, 31], top: ["HAPPY", "NEW YEAR’S EVE"], col: "#33488f" },
  { k: "linda", label: "Linda’s last day", on: null, top: ["GOOD LUCK", "LINDA"], col: "#33488f" },
];
export const KEYS = DAYS.map((d) => d.k), one = (k) => DAYS.find((d) => d.k === k) || DAYS[0];
/* the fourth thursday of november */
const thanks = (y) => { const d = new Date(y, 10, 1); return new Date(y, 10, 1 + (11 - d.getDay()) % 7 + 21); };
const at = (d, y) => d.k === "thanks" ? thanks(y) : d.on ? new Date(y, d.on[0], d.on[1]) : null;
/* today's, if there is one. if there isn't, the next one along */
export function next(now) { const t = new Date(now.getFullYear(), now.getMonth(), now.getDate()); return DAYS.filter((d) => at(d, 2027)).map((d) => { let w = at(d, t.getFullYear()); if (w < t) w = at(d, t.getFullYear() + 1); return { k: d.k, when: w, today: +w === +t }; }).sort((a, b) => a.when - b.when)[0]; }
export const tidy = (s) => [...String(s ?? "").normalize("NFC").replace(/[^\p{L}\p{M}\p{N} .,'’&-]/gu, "").replace(/\s+/g, " ").trim()].slice(0, 18).join("").trim();
export const line = (name) => `& happy birthday ${tidy(name)}`.trim();
export function pack(k, name) { const n = tidy(name); return "#" + one(k).k + (n ? "." + encodeURIComponent(n).replace(/\./g, "%2E") : ""); }
export function open(h) { const m = /^#([a-z]+)(?:\.(.{1,400}))?$/.exec(String(h ?? "")); if (!m || !KEYS.includes(m[1])) return null; let n = ""; try { n = tidy(decodeURIComponent(m[2] || "")); } catch { n = ""; } return { k: m[1], name: n }; }
