/* Free commercials: thirty seconds for anybody who's made something. Pure: nothing here touches the page.
   An ad is { what, does, link, who }. The same ad always comes out the same way. The Nouns are official art, CC0. */
import { noun } from "../outside/outside.js";
import { art, clean, tooPrivate } from "../pets/pets.js";
export { clean, tooPrivate };
export const HOME = "https://officenoun.xyz/commercials/", ROOM = "#commercials";
/* taken down by the desk, by message id */
export const HIDE = ["m_230u3s554j"]; /* somebody's song, thanked to a famous person who didn't send it */
export const MAX = { what: 40, does: 120, link: 200, who: 24 };

/* ---- what we take ---- */
/* only http and https. "example.com" gets https put in front. anything else is "" */
export function link(s) {
  let t = String(s == null ? "" : s).trim(); if (!t || t.length > MAX.link || /[\s<>"'`\\\u0000-\u001f]/.test(t)) return "";
  if (!/^[a-z][a-z0-9+.-]*:/i.test(t)) t = "https://" + t.replace(/^\/+/, "");
  try { const u = new URL(t); return /^https?:$/.test(u.protocol) && !u.username && !u.password && /\.[^.]{2,}$/.test(u.hostname) ? u.href : ""; } catch { return ""; }
}
export const host = (u) => { const l = link(u); return l ? new URL(l).hostname.replace(/^www\./, "") : ""; };
/* coins and tokens don't get one */
export const coiny = (...s) => /meme ?coin|shit ?coin|\b(tokens?|crypto(currency)?|air ?drop|pre ?sale|nfts?|ticker|solana|ethereum|bitcoin)\b|\$[a-z][a-z0-9]{1,11}\b|pump\.fun|dexscreener|0x[0-9a-f]{40}|\b(?=[1-9A-HJ-NP-Za-km-z]*\d)[1-9A-HJ-NP-Za-km-z]{32,44}\b/i.test(s.join(" "));
export const make = (a = {}) => ({ what: clean(a.what, MAX.what), does: clean(a.does, MAX.does), link: link(a.link), who: clean(a.who, MAX.who) });

/* ---- the writing ---- */
const h32 = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); h = Math.imul(h ^ h >>> 16, 0x85ebca6b); h = Math.imul(h ^ h >>> 13, 0xc2b2ae35); return (h ^ h >>> 16) >>> 0; };
export const LEADS = ["office noun presents", "a word from a neighbor", "we interrupt this afternoon", "and now, a short message", "new, or new to us", "somebody made a thing", "please remain seated for"];
export const TITLES = ["thirty seconds.", "in full color.", "filmed at a desk.", "a commercial.", "as seen right here.", "no jingle, sorry."];
export const EXHIBITS = ["exhibit a", "here it is", "the thing", "have you seen this", "look at that", "our feature"];
export const CAPTIONS = ["it's real. we read about it.", "shown here as a noun.", "it wasn't here before.", "somebody did that on purpose.", "lit from the left.", "please don't tap the glass.", "one of them, at least."];
export const ASKS = ["what it does:", "in one sentence:", "here's the idea:", "we asked. they said:", "the job:", "what it's for:"];
export const TAILS = ["that's the whole thing.", "no further questions.", "we read it twice.", "it's that or nothing.", "take a moment.", "write that down.", "and on weekends."];
export const QUOTES = ["i've been near it all week.", "i didn't ask for this. i'm glad.", "it's on my desk now. don't ask.", "i was skeptical until lunch.", "i have told two people.", "better than the printer.", "i'd use it again. or once.", "i looked at it for a long time.", "somebody made that. with hands, probably.", "my mother would understand it.", "i have no complaints. i checked.", "it didn't need a meeting.", "i stood up for this.", "finally. i don't know what i was waiting for."];
/* name, desk, head, body */
export const STAFF = [["gary", "accounts", "calculator", "gold"], ["pat", "front desk", "cordlessphone", "red"], ["lou", "mailroom", "mailbox", "teal"], ["june", "legal", "gavel", "purple"], ["moe", "facilities", "fan", "green"], ["dee", "night shift", "owl", "rust"], ["nan", "the kitchen", "toaster", "magenta"], ["otto", "computers", "crt bsod", "computerblue"], ["bev", "records", "index card", "orange"], ["hal", "the fax machine", "fax machine", "bluegrey"]];
export const CLAUSES = ["not a medicine.", "results vary, mostly by who's looking.", "the office has not tried it and would like to.", "keep away from the good stapler.", "void on tuesdays that feel like mondays.", "no frogs were consulted.", "side effects may include telling somebody.", "batteries, if any, are your business.", "read by a computer voice that has never held anything.", "if it starts to glow, that's between you and it.", "sold separately, if sold.", "not tested on the intern, who volunteered.", "we are not doctors. one of us is a toaster.", "some assembly may already have happened.", "do not read this part.", "past performance was mostly lunch.", "the management is a fern.", "your mileage is yours."];
export const SIGNOFFS = ["go on.", "tell them we sent you.", "that was thirty seconds.", "now, back to the stapler.", "goodbye for now.", "you've been very patient."];
const THINGS = [[/song|music|album|band|mix|radio|podcast|record/i, ["cassettetape", "boombox", "piano"]], [/soup|stew|noodle|broth|ramen/i, ["noodles", "mug"]], [/bread|bake|cake|cookie|pie/i, ["cake", "cookie", "pie"]], [/coffee|tea\b|drink/i, ["mug", "coffeebean"]], [/game|puzzle|arcade/i, ["console handheld"]], [/robot|\bbot\b|agent/i, ["robot"]], [/shop|store|cafe|café|bakery/i, ["house"]], [/print|paint|poster|draw|art\b|zine/i, ["paintbrush", "paperclip"]], [/book|novel|poem|newsletter|writing/i, ["dictionary"]], [/plant|garden|seed|flower/i, ["bonsai", "flower"]], [/\bapp\b|site|website|software|tool/i, ["laptop", "chipboard"]], [/film|video|movie|show\b/i, ["camcorder", "film strip"]], [/stapler/i, ["stapler"]], [/yoga|frog|pose/i, ["frog"]], [/outside|tree|walk|park|hike/i, ["fir", "cloud"]], [/boat|sail/i, ["sailboat"]], [/bike|skate|board/i, ["skateboard"]], [/pizza/i, ["pizza"]]];
export const ELSE = ["crystalball", "treasurechest", "star sparkles", "snowglobe", "bell", "ufo", "pineapple", "rosebud", "earth", "faberge"];
export const HEADS = [...new Set([...THINGS.flatMap((t) => t[1]), ...ELSE, ...STAFF.map((s) => s[2])])];
const GLASSES = ["square black", "square blue", "square frog green", "square honey", "square guava", "square teal", "square watermelon", "square smoke"];
const BACKS = ["#ffb81f", "#ff5f3f", "#79d3bd", "#8fb4ff", "#ff9fb0", "#b79bff"], PRESENTERS = ["red", "gold", "teal", "purple", "green", "rust", "orange", "magenta"];

export function script(q) {
  const a = make(q), what = a.what || "your thing", does = a.does || "does the thing you say it does.", who = a.who || "you";
  const key = [a.what, a.does, a.link, a.who].join("\n").toLowerCase(), n = (slot) => h32(key + "\n" + slot), pick = (list, slot) => list[n(slot) % list.length];
  /* the name picks the picture. if it doesn't say, the sentence might */
  const heads = (THINGS.find((t) => t[0].test(a.what)) || THINGS.find((t) => t[0].test(a.does)) || [0, ELSE])[1], s = pick(STAFF, "staff");
  const rest = CLAUSES.slice(), clauses = []; for (let i = 0; i < 6; i++) clauses.push(rest.splice(n("fine" + i) % rest.length, 1)[0]);
  const back = n("back") % BACKS.length;
  return { ...a, what, does, who, host: host(a.link), lead: pick(LEADS, "lead"), title: pick(TITLES, "title"), presenter: ["crt bsod", pick(PRESENTERS, "coat")], exhibit: pick(EXHIBITS, "exhibit"), head: pick(heads, "head"), coat: pick(PRESENTERS, "thing"), caption: pick(CAPTIONS, "caption"), ask: pick(ASKS, "ask"), tail: pick(TAILS, "tail"), quote: pick(QUOTES, "quote"), staff: { name: s[0], desk: s[1], head: s[2], body: s[3], glasses: pick(GLASSES, "glasses") }, fine: `${what}: ${clauses.join(" ")} thank you, ${who}.`, signoff: pick(SIGNOFFS, "signoff"), back: [BACKS[back], BACKS[(back + 2) % BACKS.length]] };
}

/* ---- the drawing: six panels, 320 by 240 ---- */
const INK = "#13204d", DEEP = "#0b1533", CREAM = "#ffeecb", SUN = "#ffb81f", PAPER = "#fbf8f0";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const wide = (s) => [...s].reduce((t, c) => t + (/[iljI.,':;| ]/.test(c) ? .29 : /[ftr()-]/.test(c) ? .4 : /[mwMW@%]/.test(c) ? .88 : /[A-Z]/.test(c) ? .7 : /[^\u0000-\u024f\u2018-\u201f]/.test(c) ? 1.1 : .58), 0);
/* break into lines that fit, long words and all */
export function wrap(s, max) {
  const out = []; let line = "";
  for (let w of String(s).split(/\s+/).filter(Boolean)) {
    if (line && wide(line + " " + w) <= max) { line += " " + w; continue; }
    if (line) out.push(line);
    while (wide(w) > max) { const c = [...w]; let i = c.length - 1; while (i > 1 && wide(c.slice(0, i).join("")) > max) i--; out.push(c.slice(0, i).join("")); w = c.slice(i).join(""); }
    line = w;
  }
  if (line) out.push(line); return out;
}
/* the biggest size at which it all fits in the box */
export function fit(s, w, h, big, small = 9, lead = 1.08) {
  for (let z = big; z >= small; z--) { const l = wrap(s, w / z); if (l.length * z * lead <= h && (z <= 22 || String(s).split(/\s+/).every((x) => wide(x) * z <= w))) return { z, l, lead }; }
  const l = wrap(s, w / small), n = Math.max(1, Math.floor(h / (small * lead))); if (l.length > n) { l.length = n; l[n - 1] = l[n - 1].slice(0, -1) + "…"; } return { z: small, l, lead };
}
const T = (x, y, z, s, fill, anchor = "start", weight = 700) => `<text x="${x}" y="${Math.round(y)}" font-family="Jost, Futura, sans-serif" font-weight="${weight}" font-size="${z}" text-anchor="${anchor}" fill="${fill}">${esc(s)}</text>`;
/* text in a box; middle: centered up and down */
function block(s, x, y, w, h, big, fill, { anchor = "start", weight = 700, middle = false, small, lead } = {}) {
  const f = fit(s, w, h, big, small, lead), used = f.l.length * f.z * f.lead, top = middle ? y + (h - used) / 2 : y, ax = anchor === "middle" ? x + w / 2 : anchor === "end" ? x + w : x;
  return f.l.map((t, i) => T(ax, top + f.z * .86 + i * f.z * f.lead, f.z, t, fill, anchor, weight)).join("");
}
const R = (x, y, w, h, fill, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${more}/>`;
export const NAMES = ["title card", "the thing", "what it does", "a word from the staff", "the fine print", "the end card"];
export function panels(staff, q) {
  const s = script(q);
  /* always all 32 by 32 of them, standing on the bottom of their spot */
  const who = (x, y, size, head, body, glasses) => `<g transform="translate(${x} ${y}) scale(${size / 32})" shape-rendering="crispEdges">${art(noun(staff, head, body, glasses))}</g>`;
  const rays = Array.from({ length: 12 }, (_, i) => { const p = (a) => `${Math.round(160 + 320 * Math.cos(a))} ${Math.round(160 + 320 * Math.sin(a))}`, a = i * Math.PI / 6; return `M160 160L${p(a)}L${p(a + Math.PI / 12)}z`; }).join("");
  const art6 = [
    R(0, 0, 320, 240, INK) + `<circle cx="282" cy="204" r="70" fill="#33488f"/>` + T(20, 32, 17, s.lead, SUN) + block(s.what, 20, 46, 280, 100, 52, CREAM, { middle: true }) + who(20, 160, 80, ...s.presenter) + block(s.title, 112, 178, 192, 44, 22, "#8fb4ff", { middle: true }),
    R(0, 0, 320, 240, s.back[0]) + `<path d="${rays}" fill="#fff" opacity=".22"/>` + T(160, 32, 24, s.exhibit, INK, "middle") + block(s.caption, 12, 44, 296, 28, 16, INK, { anchor: "middle", weight: 500 }) + who(80, 80, 160, s.head, s.coat),
    R(0, 0, 320, 240, CREAM) + R(0, 0, 14, 240, s.back[1]) + T(30, 32, 17, s.ask, "#c92c12") + block(s.does, 30, 46, 274, 150, 38, INK, { middle: true }) + R(30, 202, 274, 3, INK) + block(s.tail, 30, 213, 274, 24, 16, INK, { weight: 500 }),
    R(0, 0, 320, 240, s.back[1]) + `<path d="M16 12h288v112H96l-32 18 4-18H16z" fill="#fff"/>` + block(`“${s.quote}”`, 30, 20, 260, 96, 27, INK, { middle: true }) + who(16, 144, 96, s.staff.head, s.staff.body, s.staff.glasses) + T(128, 190, 28, s.staff.name, INK) + block(s.staff.desk, 128, 200, 180, 24, 17, INK, { weight: 500 }),
    R(0, 0, 320, 240, PAPER) + T(20, 30, 20, "the fine print", INK) + T(300, 30, 13, "read very fast »»»", "#c92c12", "end") + R(20, 40, 280, 3, INK) + block(s.fine, 20, 52, 280, 172, 14, INK, { weight: 500, small: 8, lead: 1.22 }),
    R(0, 0, 320, 240, DEEP) + block(s.what, 16, 14, 288, 54, 28, CREAM, { anchor: "middle", middle: true }) + R(0, 76, 320, 60, "#ff5f3f") + block(s.host || "ask around.", 14, 82, 292, 48, 36, INK, { anchor: "middle", middle: true }) + block(`thank you, ${s.who}.`, 16, 146, 288, 30, 20, SUN, { anchor: "middle", middle: true }) + block(s.signoff, 20, 188, 210, 44, 18, "#8fb4ff", { middle: true, weight: 500 }) + who(244, 176, 64, s.staff.head, s.staff.body, s.staff.glasses)
  ];
  const says = [`${s.lead}: ${s.what}. ${s.title}`, `${s.exhibit}. a noun with a ${s.head} for a head. ${s.caption}`, `${s.ask} ${s.does} ${s.tail}`, `${s.staff.name}, ${s.staff.desk}, says: ${s.quote}`, `read very fast. ${s.fine}`, `${s.what}. ${s.host || "ask around."} thank you, ${s.who}. ${s.signoff}`];
  return art6.map((body, i) => ({ name: NAMES[i], says: says[i], svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240" role="img" aria-label="${esc(`panel ${i + 1} of 6, ${NAMES[i]}. ${says[i]}`)}">${body}</svg>` }));
}
export const storyboard = (staff, q) => panels(staff, q).map((p) => `<li>${p.svg}</li>`).join("");

/* ---- the ones we made ourselves ---- */
export const HOUSE = [
  { what: "the stapler", does: "the office shares one.", link: "https://officenoun.xyz/", who: "whoever refills it" },
  { what: "the Loose Change Yoga Club", does: "nine poses, taught by frogs.", link: "https://pointcast.xyz/chain/posters/yoga-club/", who: "the frogs", note: "fan art of real froggos; the drawings belong to their artist." },
  { what: "the outside department", does: "one small thing a day that's good for outside.", link: "https://officenoun.xyz/outside/", who: "christina" }
];

/* ---- the ones that have been filmed, newest first. `who` puts the credit right if the form got it wrong ---- */
const REEL = "https://live.officenoun.pages.dev/live/";
export const FILMED = [
  { id: "m_1v3n5n4c16", what: "a velvet beanie", who: "@paraxenod", link: "https://x.com/paraxenod", on: "december 23, 2026", films: [
    { lang: "en", name: "in english", src: REEL + "clips/beanie.mp4", poster: REEL + "cards/beanie-film.jpg", words: ["christina made a beanie.", "it's velvet. it's crochet.", "and it screams.", "ahhhhh.", "that's because it's soft. we asked three experts.", "ahhh. ahhh. ahhh.", "there's one of them. she has it.", "we haven't seen it. we believe her."] } ] },
  { id: "m_5y3f452315", what: "AwlwlKO", who: "@zabo_Lasagesse", link: "https://awlwlko.vercel.app/", on: "december 23, 2026", films: [
    { lang: "en", name: "in english", src: REEL + "clips/awlwlko-en.mp4", poster: REEL + "cards/awlwlko-en.jpg", words: ["and now, a word from a neighbor.", "you've got some tez, and they're working. they make a little more tez. how much is a little?", "this tells you. that's its name. we didn't want to say it wrong.", "it shows what they're making, in dollars, euros, or CFA francs.", "it's free. there's no account, and no wallet to connect.", "built by ivorians. ask for zabo.", "read very fast: rewards go up and down. the office hasn't tried it, and would like to. nobody ever needs your secret words."] },
    { lang: "fr", name: "en français", src: REEL + "clips/awlwlko-fr.mp4", poster: REEL + "cards/awlwlko-fr.jpg", words: ["et maintenant, un mot d'un voisin.", "vous avez des tez, et ils travaillent. ils rapportent un petit peu. un petit peu, c'est combien ?", "ça vous le dit. c'est son nom. on ne voulait pas mal le prononcer.", "ça montre ce qu'ils rapportent, en francs CFA, en euros, ou en dollars.", "c'est gratuit. pas de compte, et pas de portefeuille à connecter.", "fait par des ivoiriens. demandez zabo.", "lu très vite : les récompenses montent et descendent. le bureau ne l'a pas encore essayé, et aimerait bien. personne n'a jamais besoin de vos mots secrets."] } ] }
];

/* ---- on the wall ---- */
export const words = (a) => [`a commercial for: ${a.what}`, `it does: ${a.does}`, `thank: ${a.who}`, ...(a.link ? [`link: ${a.link}`] : []), HOME].join("\n");
export function read(list, hide = HIDE) {
  const out = [], seen = new Set(); for (const m of (Array.isArray(list) ? list : []).slice().sort((a, b) => (b && b.seq || 0) - (a && a.seq || 0))) {
    if (!m || m.hidden || m.via || m.parent || hide.includes(m.id) || (m.from || {}).kind !== "human") continue;
    const b = String(m.body || ""), line = (k) => (new RegExp(`^${k}: (.+)$`, "m").exec(b) || [])[1] || "", a = make({ what: line("a commercial for"), does: line("it does"), who: line("thank"), link: line("link") });
    if (!a.what || !a.does || !a.who || coiny(a.what, a.does, a.who, line("link")) || [a.what, a.does, a.who].some((x) => tooPrivate(x))) continue;
    const f = FILMED.find((x) => x.id === m.id); if (f) a.who = f.who;
    const k = (a.what + "\n" + a.does).toLowerCase(); if (seen.has(k)) continue; seen.add(k); out.push({ id: m.id, ...a });
  } return out;
}
