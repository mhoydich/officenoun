/* one line that's right every year, in whatever your website's made of */
export const clean = (s) => String(s ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 48);
export const since = (s, now) => { const y = Number(String(s ?? "").trim()); return Number.isInteger(y) && y >= 1900 && y < now ? y : null; };
export const html = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const jsx = (s) => /[{}<>&]/.test(s) ? `{${JSON.stringify(s)}}` : s, from = (y) => y ? `${y}–` : "";
/* what it'll say in a given year */
export const says = ({ name, first }, year) => `© ${first && first < year ? `${first}–` : ""}${year} ${name}`.trim();
export const KINDS = [
  ["Any web page", ({ name, first }) => `<p>© ${from(first)}<script>document.write(new Date().getFullYear())</script> ${html(name)}</p>`],
  ["React", ({ name, first }) => `<p>© ${from(first)}{new Date().getFullYear()} ${jsx(name)}</p>`],
  ["WordPress or PHP", ({ name, first }) => `<p>© ${from(first)}<?php echo date("Y"); ?> ${html(name)}</p>`],
  ["Built by a script", ({ name, first }) => `const footer = \`© ${from(first)}\${new Date().getFullYear()} ${name.replace(/[\\`$]/g, "\\$&")}\`;`],
];
/* for when you can't get at the code. it comes back every new year's day */
export const reminder = (now) => { const y = now.getFullYear() + 1, z = (n) => String(n).padStart(2, "0"), stamp = `${now.getUTCFullYear()}${z(now.getUTCMonth() + 1)}${z(now.getUTCDate())}T${z(now.getUTCHours())}${z(now.getUTCMinutes())}00Z`; return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Office Noun//footer//EN", "BEGIN:VEVENT", `UID:footer-${stamp}@officenoun.xyz`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${y}0101`, `DTEND;VALUE=DATE:${y}0102`, "RRULE:FREQ=YEARLY", "SUMMARY:Change the footer", "DESCRIPTION:It still says last year. officenoun.xyz/footer", "TRANSP:TRANSPARENT", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n"); };
export const AHEAD = [0, 1, 4, 49];
