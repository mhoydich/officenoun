/* what the office spent, and who adds it up */
export const MONTHS = ["oct", "nov", "dec"], ROWS = [["coffee", 310, 325, 388], ["pens", 12, 12, 40], ["snacks", 96, 88, 140], ["plant", 9, 9, 9], ["cake", 44, 44, 60], ["misc", 120, 96, 412], ["stamps", 18, 18, 30]], PEOPLE = 6;
/* words don't count, same as in any spreadsheet */
export const num = (s) => { const v = Number(String(s).replace(/[$,\s]/g, "")); return String(s).trim() && Number.isFinite(v) ? v : 0; };
export const nice = (v) => String(Math.round(v * 100) / 100);
/* g is seven rows of three. if D7's out, everything that leans on it falls over */
export function add(g, out = false) {
  const across = g.map((r, i) => out && i === 5 ? null : r.reduce((a, b) => a + num(b), 0)), down = MONTHS.map((_, k) => out && k === 2 ? null : g.reduce((a, r) => a + num(r[k]), 0)), all = out ? null : down.reduce((a, b) => a + b, 0), say = (v) => v === null ? "#REF!" : nice(v), each = (v) => v === null ? "#REF!" : String(Math.round(v / PEOPLE));
  const o = {}; across.forEach((v, i) => { o[`E${i + 2}`] = say(v); }); [...down, all].forEach((v, k) => { const c = "BCDE"[k]; o[`${c}9`] = say(v); o[`${c}10`] = each(v); }); return o;
}
/* which ones fall over, in the order they find out */
export const LEAN = ["E7", "D9", "E9", "D10", "E10"];
/* what D7 says about it */
export const MOOD = ["Everything below me needs me.", "Adding it all up again.", "Again? Fine.", "It was right the first time.", "That’s four. I’m counting.", "I had plans, you know.", "Right. That’s it."], ENOUGH = MOOD.length - 1;
export const thanks = (s) => /\b(thank\s*(you|u)|thanks|thx|cheers|gracias|merci|danke|arigato|obrigad[oa]|grazie|takk|tack)\b|ありがとう|谢谢|謝謝|감사/i.test(s), sorry = (s) => /\b(sorry|please|pls|plz)\b/i.test(s);
