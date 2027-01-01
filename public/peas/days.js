/* three hundred and sixty-five days, one of which has gone already */
export const LEN = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], CRAIG = "1009";
const two = (n) => String(n).padStart(2, "0"); export const code = (m, d) => two(m + 1) + two(d); export const ALL = LEN.flatMap((n, m) => Array.from({ length: n }, (_, i) => code(m, i + 1))), LEFT = ALL.filter((c) => c !== CRAIG);
export const parts = (c) => [Number(c.slice(0, 2)) - 1, Number(c.slice(2))], known = (c) => ALL.includes(c);
export const ordinal = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"}`, label = (c) => { const [m, d] = parts(c); return `${MONTHS[m]} ${ordinal(d)}`; };
export const weekday = (year, c) => { const [m, d] = parts(c); return new Date(Date.UTC(year, m, d)).getUTCDay(); };
export const gone = (c, now) => code(now.getMonth(), now.getDate()) > c, today = (c, now) => code(now.getMonth(), now.getDate()) === c;
/* some of them were better than others */
const BIG = { "0101": "that was new year’s day.", "0202": "groundhog day. you’ll get another one.", "0214": "valentine’s. you’re off the hook.", "0401": "april fools’ day. or was it?", "0415": "tax day. i’m not upset.", "0704": "there go the fireworks.", "1031": "there goes halloween.", "1224": "that was christmas eve.", "1225": "that was christmas.", "1231": "it stops a day early now.", [CRAIG]: "craig’s already had that one." };
export const quip = (c, year, now) => BIG[c] || (gone(c, now) ? "that one had already gone." : ["it was a sunday. ouch.", "it was a monday. good.", "it was a tuesday. i think.", "it was a wednesday.", "it was a thursday.", "it was a friday. sorry.", "it was a saturday."][weekday(year, c)]);
/* how many you've had */
export const tally = (n) => ({ 1: "", 2: "That’s two.", 3: "We said one.", 4: "That’s four.", 5: "That’s five. Accounts is writing them down.", 7: "That’s a whole week you’ve had.", 12: "That’s twelve. There are other people.", 20: "That’s twenty.", 30: "That’s a month." }[n] ?? (n > 30 ? `That’s ${n}. It’s a shorter year now.` : `That’s ${n}.`));
export const open = (hash) => { const m = /^#(\d{4})$/.exec(hash || ""); return m && known(m[1]) ? m[1] : null; };
/* the next time it comes round, so it's a day off that hasn't happened yet */
export const when = (c, now) => now.getFullYear() + (gone(c, now) ? 1 : 0); const stamp = (year, c, add = 0) => { const [m, d] = parts(c); return new Date(Date.UTC(year, m, d + add)).toISOString().slice(0, 10).replaceAll("-", ""); };
const WHY = "Somebody ate this day, so nothing’s going to happen on it. https://officenoun.xyz/peas/";
export const google = (c, year) => `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: "Day off (somebody ate it)", dates: `${stamp(year, c)}/${stamp(year, c, 1)}`, details: WHY })}`;
export const ics = (c, year, now) => ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Office Noun//Peas//EN", "BEGIN:VEVENT", `UID:pea-${year}-${c}@officenoun.xyz`, `DTSTAMP:${now.toISOString().slice(0, 19).replace(/[-:]/g, "")}Z`, `DTSTART;VALUE=DATE:${stamp(year, c)}`, `DTEND;VALUE=DATE:${stamp(year, c, 1)}`, "SUMMARY:Day off (somebody ate it)", `DESCRIPTION:${WHY.replace(/,/g, "\\,")}`, "TRANSP:OPAQUE", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
/* seeds packed in a circle. it's how a sunflower does it */
export const SPOTS = Array.from({ length: LEFT.length }, (_, i) => [17.5 * Math.sqrt(i + .5) * Math.cos(i * 2.39996323), 17.5 * Math.sqrt(i + .5) * Math.sin(i * 2.39996323)]);
export const nearest = (x, y, out) => { let b = -1, q = 1e9; SPOTS.forEach(([a, z], i) => { if (out.has(i)) return; const d = (a - x) ** 2 + (z - y) ** 2; if (d < q) { q = d; b = i; } }); return b; };
export const shuffle = (a, r = Math.random) => { const o = [...a]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
