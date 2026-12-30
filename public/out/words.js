// when you're back, and what the email says. cc0.
export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const two = (n) => String(n).padStart(2, "0"), iso = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;

// the next monday that isn't in the holidays
export function monday(now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate()); do d.setDate(d.getDate() + 1); while (d.getDay() !== 1);
  const m = d.getMonth(), n = d.getDate(); return (m === 11 && n > 23) || (m === 0 && n === 1) ? monday(d) : iso(d);
}
export const real = (s) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ""); if (!m) return null; const d = new Date(+m[1], m[2] - 1, +m[3]); return iso(d) === s ? d : null; };
export const said = (s) => { const d = real(s); return d ? `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}` : ""; };

export const tidy = (t, most) => [...String(t || "").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069]/g, " ").replace(/\s+/g, " ").trim()].slice(0, most).join("").trim();
export function words({ sign, date, name, ask }) {
  const day = said(date), who = tidy(name, 40), other = tidy(ask, 60).replace(/[.!?]+$/, "");
  const back = day ? `I’m back on ${day}.` : "I’m not sure when I’m back. I’ll write when I am.";
  return { subject: day ? `Out of office until ${day}` : "Out of office for now", body: [sign.line, back + (other ? ` If it can’t wait, ask ${other}.` : ""), who].filter(Boolean).join("\n\n"), short: `${sign.big} ${day ? "back " + day.toLowerCase() : "back when i’m back"}.` };
}
