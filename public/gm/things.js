/* good morning: what's in the link, what's on the sill, what's out of the window, and what time it is. pure: nothing here touches the page. */
import { tidy, kind, hash } from "../returns/rules.js";
export const HOME = "https://officenoun.xyz/gm/", MOST = 24;

/* something of theirs, and what he says about it */
export const THINGS = {
  coffee: { name: "coffee", say: "the sun beat you by a minute.", px: 17, art: ["..w...w....", "...w...w...", "..w...w....", "...........", "rrrrrrrrr..", "rkkkkkkkrrr", "rrrrrrrrr.r", "rwrrrrrrr.r", "rwrrrrrrrrr", "rrrrrrrrr..", ".rrrrrrr..."], pal: { w: "#fff6df", r: "#e2492f", k: "#4a2412" }, bare: 3 },
  toast: { name: "toast", say: "it landed the right way up.", px: 15, art: ["..bbbbbbbbb..", ".bttttttttrb.", "bttttttttttrb", "bttyyyyyyttrb", ".btyywyyytrb.", ".btyyyyyytrb.", ".btyyyyyytrb.", ".bttttttttrb.", ".bttttttttrb.", ".bbbbbbbbbbb."], pal: { b: "#9a5a26", t: "#f0c27a", r: "#d99a4e", y: "#ffe06a", w: "#fff6c2" } },
  dog: { name: "a dog", say: "he’s been up for hours.", px: 14, art: ["dd.......dd", "ddd.....ddd", "ddbbbbbbbdd", "ddbbbbbbbdd", ".dbkbbbkbd.", "..bbbbbbb..", "..bbkkkbb..", "..bbbkbbb..", "...bbpbb...", "..rrrprrr..", "..bbbgbbb..", ".bbbbbbbbb.", ".bbwwwwwbb.", ".bbbbbbbbb."], pal: { b: "#d9a05b", d: "#8a5428", k: "#2a1a10", p: "#f27a8a", r: "#d8372a", g: "#ffc61a", w: "#f7e3c0" } },
  paddle: { name: "a paddle", say: "your paddle’s by the door.", px: 14, art: ["....bbbbb......", "..bbbbbbbbb....", ".bbwbbbbbbbb...", ".bwbbbbbbbbb...", ".bbbbbbbbbbb...", ".bbbbbbbbbbb...", ".bbbbbbbbbbb...", "..bbbbbbbbb....", "...bbbbbbb.yyy.", ".....bbb..ywyhy", ".....kkk..yyyyy", ".....kkk..yhyyy", ".....kkk...yyy.", ".....kkk......."], pal: { b: "#2f5fd0", w: "#8fb4ff", k: "#1b2a4a", y: "#e6ee3c", h: "#9aa31a" } },
  book: { name: "a book", say: "you were on page nine.", px: 14, art: ["..bbbbbbbbbbb", ".bbyyyyyyybbb", ".bbybbbbbybbb", ".bbybgggbybbb", ".bbybbbbbybbb", ".bbyyyyyyybbb", ".bbbbbbbbbbbb", ".bbbbbbbbbbbb", ".bbbbbbbbrbbb", "bwwwwwwwwrwww", "bwwwwwwwwrwww", ".bbbbbbbbrbbb", ".........r..."], pal: { b: "#2f6d5a", y: "#e9c25a", g: "#e9c25a", w: "#fbf3df", r: "#d8372a" } },
  plant: { name: "a plant", say: "it did fine without us.", px: 14, art: ["....g...g....", "..g.gg.gg.g..", ".ggg.ggg.ggg.", "..gggglgggg..", "g..gglgglg..g", "gggglgggglggg", ".gggggglgggg.", "...gglglgg...", ".....gsg.....", "..tttttttttt.", "..tttttttttd.", "...ttttttdd..", "...ttttttdd..", "....tttddd..."], pal: { g: "#3f9a4c", l: "#86cf5f", s: "#2c6b34", t: "#d8693a", d: "#a94722" } },
  chess: { name: "a king", say: "it’s your move.", px: 14, art: [".....g.....", "....ggg....", ".....g.....", "...ggggg...", "..gwggggd..", "..gwggggd..", "...ggggd...", "....gwd....", "...ggggd...", "....gwd....", "....gwd....", "....gwd....", "...gggdd...", "..ggwggdd..", ".gggwgggdd.", ".ggggggggd."], pal: { g: "#f0b429", w: "#ffe9a6", d: "#c07f12" } },
  stage: { name: "a microphone", say: "you’re on whenever you like.", px: 14, art: ["...ddddd...", "..dwdhdhd..", "..dhdhdhd..", "..dwdhdhd..", "...ddddd...", "...kkkkk...", "....sss....", "....sss....", "....sws....", ".....s.....", ".....s.....", ".....s.....", ".....s.....", "...sssss...", "..sssssss.."], pal: { d: "#8d97a6", h: "#5b6474", w: "#e4e9ef", k: "#23262e", s: "#3a3f4b" } },
  shoe: { name: "running shoes", say: "they’re by the door. no pressure.", px: 14, art: [".....rrr.......", "....rrrrr......", "...rrwrrrr.....", "..rrrrwrrrrr...", ".rrwrrrwrrrrrr.", "rrrwwrrrrrrrrrr", "rrrrwwwwrrrrrrr", "wwwwwwwwwwwwwww", "wkwwkwwkwwkwwkw"], pal: { r: "#ff5f3f", w: "#fffdf6", k: "#c9c2b4" } },
  burger: { name: "a burger", say: "we did breakfast.", px: 16, art: ["....oooooo....", "..oosoooosoo..", ".ooooosoooooo.", "oosooooooosooo", "oooooooooooooo", "llgllllglllgll", ".rrrrrrrrrrrr.", "yyyyyyyyyyyyyy", "mmmmmmmmmmmmmm", "mmmmmmmmmmmmmm", ".oooooooooooo.", ".oooooooooooo."], pal: { o: "#e09a3e", s: "#fff1cf", l: "#5fb04a", g: "#8ed36a", r: "#d8372a", y: "#ffc83a", m: "#5a2d18" } }
};

const NGA = "the National Gallery of Art", MET = "the Met", nga = (id) => `https://www.nga.gov/artworks/${id}`, met = (id) => `https://www.metmuseum.org/art/collection/search/${id}`;
export const VIEWS = [
  ["cole", "Sunrise in the Catskills", "Thomas Cole", "1826", NGA, nga(71025)], ["eastriver", "East River, Sunrise", "Charles de Wolf Brownell", "1862", NGA, nga(133640)], ["shinagawa", "Daybreak at Shinagawa", "Utagawa Hiroshige", "about 1834", MET, met(36923)],
  ["bierstadt", "Sunrise on the Matterhorn", "Albert Bierstadt", "after 1875", MET, met(10158)], ["monet", "Morning Haze", "Claude Monet", "1888", NGA, nga(45872)], ["hawk", "Hawk at Sunrise", "Jeong Hong-rae", "about 1800", MET, met(860960)],
  ["ziem", "Tuna Fishing at Sunrise off the Coast near Marseilles", "Félix Ziem", "about 1869", NGA, nga(161669)], ["cock", "Dawn: The Cock’s Crow", "Charles-François Daubigny", "before 1878", MET, met(336991)], ["bellows", "Blue Morning", "George Bellows", "1909", NGA, nga(46557)],
  ["susaki", "New Year’s Sunrise after Snow at Susaki", "Utagawa Hiroshige", "about 1831", MET, met(45295)], ["schoodic", "Sunrise over Schoodic", "William Trost Richards", "about 1870", NGA, nga(126164)], ["claude", "Sunrise", "Claude Lorrain", "about 1646", MET, met(435907)],
  ["pissarro", "Boulevard des Italiens, Morning, Sunlight", "Camille Pissarro", "1897", NGA, nga(46673)], ["shunman", "Sunrise with Fisherman in Boat", "Kubo Shunman", "1795", MET, met(77879)], ["clouds", "Clouds at Dawn", "James Hamilton Shegogue", "about 1872", NGA, nga(62308)],
  ["inness", "Sunrise", "George Inness", "1887", MET, met(11235)], ["thayer", "Winter Sunrise, Monadnock", "Abbott H. Thayer", "1917", MET, met(12786)]
].map(([id, title, by, year, at, url]) => ({ id, title, by, year, at, url }));
export const MOONS = [["aiva", "Ship by Moonlight", "Ivan Aivazovsky", "", MET, met(437979)], ["dahl", "Copenhagen Harbor by Moonlight", "Johan Christian Dahl", "1846", MET, met(439343)], ["vernet", "Moonlight", "Claude-Joseph Vernet", "1772", NGA, nga(214332)]].map(([id, title, by, year, at, url]) => ({ id, title, by, year, at, url }));
export const credit = (v) => [v.title, v.by, v.year].filter(Boolean).join(", ");

/* ---- the time of day, on their own clock ---- */
export const time = (d) => { const h = d.getHours(); return h < 5 || h >= 21 ? "night" : h < 12 ? "morning" : "late"; };
export const clock = (d) => `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}`;
const day = (d) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
/* a different one every day, all seventeen before any comes round again. two people on the same morning mostly get different ones */
export const viewFor = (d, name = "") => VIEWS[(day(d) * 5 + hash("gm " + name.toLowerCase())) % VIEWS.length];
export const moonFor = (d) => MOONS[day(d) % MOONS.length];

/* ---- the link. it's all after the #, so it never gets to us ---- */
export const clean = (raw) => { const s = [...tidy(raw).replace(/~/g, "")].slice(0, MOST).join("").trim(); return s && !["other", "link", "secret", "email", "phone", "coin"].includes(kind(s)) ? s : ""; };
export const link = ({ name = "", thing = "coffee", from = "" }) => { const p = [clean(name), THINGS[thing] ? thing : "coffee", clean(from)]; return HOME + "#" + (p[2] ? p : p[1] === "coffee" ? p.slice(0, 1) : p.slice(0, 2)).map(encodeURIComponent).join("~"); };
export function open(hash_) {
  const bits = String(hash_ || "").replace(/^#/, "").split("~").map((b) => { try { return decodeURIComponent(b.replace(/\+/g, " ")); } catch { return ""; } }); if (!bits[0] && bits.length < 2) return null;
  return { name: clean(bits[0]), thing: THINGS[bits[1]] ? bits[1] : "coffee", from: clean(bits[2] || "") };
}

/* ---- their own calendar ---- */
const Two = (n) => String(n).padStart(2, "0"), local = (d) => `${d.getFullYear()}${Two(d.getMonth() + 1)}${Two(d.getDate())}T${Two(d.getHours())}${Two(d.getMinutes())}00`;
export const DAYS = { week: "MO,TU,WE,TH,FR", every: "MO,TU,WE,TH,FR,SA,SU" };
/* the first one's the next time that hour comes round on a day that counts */
export function first(now, at, days) { const [h, m] = /^\d{2}:\d{2}$/.test(at) ? at.split(":").map(Number) : [7, 0], d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m); while (d <= now || (days === "week" && [0, 6].includes(d.getDay()))) d.setDate(d.getDate() + 1); return d; }
const title = "Good morning (a rooster will be there)", about = (u) => `He’ll knock. You don’t have to get up. He does the curtains.\n\nThere’s a different painted sunrise every day.\n\n${u}`;
export function google(o, now, at, days, zone) { const s = first(now, at, days), e = new Date(+s + 3e5); return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: title, dates: `${local(s)}/${local(e)}`, ...(zone ? { ctz: zone } : {}), recur: `RRULE:FREQ=WEEKLY;BYDAY=${DAYS[days] || DAYS.week}`, details: about(link(o)), location: link(o) })}`; }
const fold = (l) => { const out = []; let now = "", n = 0; for (const ch of l) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { out.push(now); now = " "; n = 1; } now += ch; n += b; } return [...out, now].join("\r\n"); }, esc = (s) => s.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\n/g, "\\n");
export function ics(o, now, at, days) { const s = first(now, at, days), e = new Date(+s + 3e5), u = link(o); return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Office Noun//Good morning//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT", `UID:gm-${hash(u + at + days)}@officenoun.xyz`, `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART:${local(s)}`, `DTEND:${local(e)}`, `RRULE:FREQ=WEEKLY;BYDAY=${DAYS[days] || DAYS.week}`, `SUMMARY:${title}`, `DESCRIPTION:${esc(about(u))}`, `LOCATION:${esc(u)}`, `URL:${u}`, "TRANSP:TRANSPARENT", "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:PT0M", `DESCRIPTION:${title}`, "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].map(fold).join("\r\n"); }
export const post = (o) => `https://x.com/intent/post?text=${encodeURIComponent(o.name ? `good morning, ${o.name}` : "good morning")}&url=${encodeURIComponent(link(o))}`;
