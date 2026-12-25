/* The fishbowl: everybody's business cards in one glass bowl, and the sum that picks a card at noon.
   Pure: nothing here touches the page. The cards are drawn by the printer's own code. */
import { card, make, parse, clean } from "../printer/cards.js";
/* nine noons, Pacific time, december 23 to 31 */
export const DAYS = [23, 24, 25, 26, 27, 28, 29, 30, 31], noon = (d) => Date.UTC(2026, 11, d, 20), ROOM = "#fishbowl";
/* message ids the desk has taken out of the bowl */
export const HIDE = [];
/* what came out, written down by the desk after each noon: { day, key, block, art, alt, post } */
export const PULLED = [
  { day: 23, key: "%40Sansfomo.-.%40sansfomo.7", block: 16370162, art: "2026-12-23.jpg", alt: "A Noun on a skateboard sliding into the one free space between two parked cars, with a business card on the windshield. Specialist, parallel parking.", post: "https://x.com/officenoun/status/2135828088114282762" },
  { day: 24, key: "PSR.head%20of%20tuesdays%20free%20brunch.%40PixelSushiRobot.7", block: 16384457, art: "2026-12-24.jpg", alt: "A brunch table with pancakes, sushi and orange juice under a sign that says free brunch, tuesdays, every one of them. There’s a sushi-headed Noun in the middle with a name card: PSR, head of tuesdays free brunch.", post: "https://x.com/officenoun/status/2135828088114282762" },
  { day: 25, key: "Aaron.intern%20emeritus.Flowkist.5", block: 16398697, art: "2026-12-25.jpg", alt: "A big oil portrait of a Noun with a mug of coffee for a head, in a gold frame. The brass plate says: aaron, intern emeritus. Underneath, the same Noun is standing next to a tray with four coffees on it. It says: still gets the coffee." }
];
/* the ones at the bottom are ours, like every restaurant does. staff can't win */
export const STAFF = [["Office Noun", "another day at the office", "monday"], ["Mint wire", "makes the money", "bank"], ["The printer", "out of toner", "plain"], ["The elevator", "up, mostly", "lobby"], ["The ice machine", "still going", "motel"], ["The fax", "still here", "memo"], ["The moon", "night manager", "night shift"], ["The fish", "used to live here", "jet"], ["The front desk", "how can we help", "headline"], ["The coffee", "a minute ago", "monday"], ["The plant", "doing fine, thanks", "plain"], ["The good stapler", "do not borrow", "headline"]].map(([name, title, stock]) => make({ name, title, line: "officenoun.xyz", stock }));

const LINK = /pointcast\.xyz\/printer\/([^\s"<>]+)/, same = (s) => s.toLocaleLowerCase("en").replace(/^@+/, "").replace(/\s+/g, " ").trim();
/* the room's messages, made into cards. one each: the first card under a name is the one that counts */
export function read(messages, hide = HIDE) {
  const by = new Map(); for (const m of [...(messages || [])].sort((a, b) => a.seq - b.seq)) { if (!m.body || m.hidden || m.parent || m.via || !m.from || m.from.kind === "robot" || hide.includes(m.id)) continue; const k = LINK.exec(m.body), c = k && parse(k[1]); if (!c || by.has(same(c.name)) || STAFF.some((s) => same(s.name) === same(c.name))) continue; by.set(same(c.name), { id: m.id, at: Date.parse(m.at), key: k[1], card: make(c) }); }
  return [...by.values()];
}
/* who's still in the bowl at a given moment: dropped before it, and not pulled on an earlier day */
export const inBowl = (cards, t, day = 99, pulled = PULLED) => cards.filter((c) => c.at < t && !pulled.some((p) => p.day < day && same((parse(p.key) || { name: "" }).name) === same(c.card.name)));
/* the first tezos block after noon decides. its hash becomes a number, the number's divided by the cards in the bowl, and what's left over is the card. nothing left over means the last one */
export async function pick(hash, n) { const b = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(hash))); let v = 0; for (let i = 0; i < 6; i++) v = v * 256 + b[i]; const left = n ? v % n : 0; return { number: v, left, card: n ? left || n : 0 }; }
export const nextDay = (now) => DAYS.find((d) => noon(d) > now) || 0;
export const lastDay = (now) => DAYS.filter((d) => noon(d) <= now).pop() || 0;
export const DAYNAME = (d) => ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][new Date(noon(d) - 8 * 36e5).getUTCDay()];
export function until(ms) { const m = Math.max(1, Math.ceil(ms / 6e4)), h = Math.floor(m / 60), r = m % 60, p = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`; return h && r ? `${p(h, "hour")} and ${p(r, "minute")}` : h ? p(h, "hour") : p(r, "minute"); }
/* a bowl anybody can read isn't the place for a phone number */
export const tooPrivate = (s) => { const t = clean(s, 80); return /[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(t) ? "email address" : (t.match(/\d/g) || []).length >= 7 && /^[\s\d+().-]*$/.test(t.replace(/^[a-z .:]+/i, "")) ? "phone number" : ""; };

/* ---- the bowl, 800 x 800 ---- */
const INK = "#13204d", CREAM = "#ffeecb", SUN = "#ffb81f", f1 = (n) => String(Math.round(n * 10) / 10), CX = 400, CY = 412, RAD = 372, LIP = 128, CW = 262, CH = CW * 600 / 1050;
const rnd = (i) => { let s = Math.imul(i + 7, 2654435761) >>> 0; return () => ((s = Math.imul(s ^ s >>> 15, 2246822519) + 1013904223 >>> 0) / 4294967296); };
const ROWS = [[706, 3], [646, 4], [586, 5], [526, 5], [466, 5], [408, 5], [350, 5], [294, 4]], ORDER = { 3: [1, 0, 2], 4: [2, 0, 3, 1], 5: [2, 4, 0, 3, 1] }, FULL = ROWS.reduce((t, r) => t + r[1], 0);
/* where the i-th card comes to rest: x and y of its middle, and how far it's turned */
export function place(i) {
  let k = i < FULL ? i : 17 + (i - FULL) % (FULL - 17), r = 0; while (k >= ROWS[r][1]) k -= ROWS[r++][1]; const [y, n] = ROWS[r], half = Math.sqrt(RAD * RAD - (y - CY) ** 2) - 116, q = rnd(i); q();
  return [CX + (ORDER[n][k] / (n - 1) * 2 - 1) * half + (q() - .5) * 40, y + (q() - .5) * 26, (q() - .5) * 62];
}
export const small = (c, art, x, y, turn, more = "") => `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(turn)})"${more}><rect x="${f1(-CW / 2 + 5)}" y="${f1(-CH / 2 + 7)}" width="${CW}" height="${f1(CH)}" fill="${INK}" opacity=".22"/>${card(c, art).replace(/^<svg [^>]+>/, `<svg x="${f1(-CW / 2)}" y="${f1(-CH / 2)}" width="${CW}" height="${f1(CH)}" viewBox="0 0 1050 600">`)}</g>`;
/* cards is [{ card, art }], ours first. the newest are on top */
export function bowl(cards, sign = true) {
  const lip = Math.sqrt(RAD * RAD - (LIP - CY) ** 2), foot = 772, fx = Math.sqrt(RAD * RAD - (foot - CY) ** 2), glass = (r) => { const a = Math.sqrt(r * r - (LIP - CY) ** 2), b = Math.sqrt(Math.max(1, r * r - (foot - CY) ** 2)); return `M${f1(CX - a)} ${LIP}A${r} ${r} 0 0 0 ${f1(CX - b)} ${foot}H${f1(CX + b)}A${r} ${r} 0 0 0 ${f1(CX + a)} ${LIP}Z`; };
  const seen = cards.map((c, i) => [c, i]).filter(([, i]) => i >= cards.length - 60);
  return `<defs><clipPath id="in"><path d="${glass(RAD - 13)}"/></clipPath></defs><ellipse cx="${CX}" cy="${foot + 4}" rx="${f1(fx + 150)}" ry="13" fill="${INK}" opacity=".28"/><path d="${glass(RAD)}" fill="#d5e3ff"/><ellipse cx="${CX}" cy="${LIP}" rx="${f1(lip)}" ry="34" fill="#b4ccff"/>`
    + `<g clip-path="url(#in)" id="pile">${seen.map(([c, i]) => small(c.card, c.art, ...place(i))).join("")}</g>`
    + (sign ? `<g transform="rotate(-3 400 690)"><rect x="207" y="622" width="398" height="142" fill="${INK}" opacity=".25"/><rect x="200" y="614" width="398" height="142" fill="${CREAM}"/><rect x="200" y="614" width="398" height="13" fill="${SUN}"/><text x="399" y="684" text-anchor="middle" font-family="Jost" font-weight="700" font-size="53" letter-spacing="-2" fill="${INK}">drop your card.</text><text x="399" y="736" text-anchor="middle" font-family="Jost" font-weight="700" font-size="53" letter-spacing="-2" fill="${INK}">win a drawing.</text></g>` : "")
    + `<path d="M${f1(CX - 318)} 300A${RAD - 40} ${RAD - 40} 0 0 0 ${f1(CX - 300)} 566" fill="none" stroke="#fff" stroke-width="26" stroke-linecap="round" opacity=".62"/><circle cx="${f1(CX - 268)}" cy="628" r="13" fill="#fff" opacity=".62"/><path d="M${f1(CX + 268)} 214A${RAD - 44} ${RAD - 44} 0 0 1 ${f1(CX + 322)} 330" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity=".5"/>`
    + `<ellipse cx="${CX}" cy="${LIP}" rx="${f1(lip)}" ry="34" fill="none" stroke="#fff" stroke-width="13"/>`;
}
/* it used to be his. he got promoted */
export const FISH = '<path fill="#ffffff" d="M11 12h2v1h-2zM18 12h2v1h-2zM11 13h2v1h-2zM18 13h2v1h-2zM11 14h2v1h-2zM18 14h2v1h-2zM11 15h2v1h-2zM18 15h2v1h-2z"/><path fill="#5648ed" d="M6 10h18v1h-18zM25 10h1v1h-1zM6 11h4v1h-4zM16 11h1v1h-1zM23 11h3v1h-3zM6 12h4v1h-4zM16 12h1v1h-1zM23 12h1v1h-1zM25 12h1v1h-1zM6 13h1v1h-1zM23 13h3v1h-3zM6 14h1v1h-1zM8 14h2v1h-2zM16 14h1v1h-1zM23 14h3v1h-3zM6 15h1v1h-1zM8 15h2v1h-2zM16 15h1v1h-1zM23 15h3v1h-3zM7 16h3v1h-3zM23 16h2v1h-2zM7 17h7v1h-7zM19 17h6v1h-6zM8 18h7v1h-7zM18 18h6v1h-6zM10 19h12v1h-12z"/><path fill="#fe500c" d="M14 17h1v1h-1z"/><path fill="#4bea69" d="M9 21h14v1h-14zM9 22h6v1h-6zM17 22h6v1h-6zM9 23h6v1h-6zM17 23h6v1h-6zM9 24h14v1h-14zM9 25h2v1h-2zM12 25h3v1h-3zM17 25h6v1h-6zM9 26h2v1h-2zM12 26h3v1h-3zM17 26h6v1h-6zM9 27h2v1h-2zM12 27h3v1h-3zM17 27h6v1h-6zM9 28h2v1h-2zM12 28h3v1h-3zM17 28h6v1h-6zM9 29h2v1h-2zM12 29h3v1h-3zM17 29h6v1h-6zM9 30h2v1h-2zM12 30h3v1h-3zM17 30h6v1h-6zM9 31h2v1h-2zM12 31h11v1h-11z"/><path fill="#8bc0c5" d="M7 5h18v1h-18zM6 7h20v1h-20zM5 8h22v1h-22zM5 9h19v1h-19zM25 9h2v1h-2zM5 10h1v1h-1zM26 10h1v1h-1zM5 11h1v1h-1zM26 11h1v1h-1zM5 12h1v1h-1zM26 12h1v1h-1zM5 13h1v1h-1zM26 13h1v1h-1zM5 14h1v1h-1zM26 14h1v1h-1zM5 15h1v1h-1zM26 15h1v1h-1zM5 16h2v1h-2zM25 16h2v1h-2zM6 17h1v1h-1zM25 17h1v1h-1zM6 18h2v1h-2zM24 18h2v1h-2zM7 19h3v1h-3zM22 19h3v1h-3zM9 20h14v1h-14z"/><path fill="#000000" d="M10 11h6v1h-6zM17 11h6v1h-6zM10 12h1v1h-1zM13 12h3v1h-3zM17 12h1v1h-1zM20 12h3v1h-3zM7 13h4v1h-4zM13 13h5v1h-5zM20 13h3v1h-3zM7 14h1v1h-1zM10 14h1v1h-1zM13 14h3v1h-3zM17 14h1v1h-1zM20 14h3v1h-3zM7 15h1v1h-1zM10 15h1v1h-1zM13 15h3v1h-3zM17 15h1v1h-1zM20 15h3v1h-3zM10 16h6v1h-6zM17 16h6v1h-6zM16 17h1v1h-1z"/><path fill="#ffae1a" d="M16 16h1v1h-1zM15 17h1v1h-1zM17 17h2v1h-2zM15 18h3v1h-3z"/><path fill="#ff1a0b" d="M15 22h2v1h-2zM15 23h2v1h-2zM15 25h2v1h-2zM15 26h2v1h-2zM15 27h2v1h-2zM15 28h2v1h-2zM15 29h2v1h-2zM15 30h2v1h-2z"/><path fill="#fff0ee" d="M24 9h1v1h-1zM24 10h1v1h-1zM24 12h1v1h-1z"/><path fill="#769ca9" d="M8 6h16v1h-16z"/>';
