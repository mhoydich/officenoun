/* a table from about 1620, and what's been eaten off it. pure, nothing here touches the page */
import { BODIES, HEADS, SPECS } from "../chairs/rules.js";
import { tidy } from "../ate-it/words.js";
export const PLACE = "https://officenoun.xyz/help-yourself/", API = "https://pointcast.xyz/api/loom", W = 1800, H = 1294;
/* it's laid twice a day, at six and six pacific, and every sitting has a list of its own */
export const FIRST = Date.UTC(2027, 0, 2, 2), LONG = 12 * 36e5; export const sitting = (now = Date.now()) => Math.max(1, Math.floor((now - FIRST) / LONG) + 1), starts = (k) => FIRST + (k - 1) * LONG, room = (k) => `https://officenoun.xyz/help-yourself?sitting=${k}`;
/* everything you could have, by the number it has in things.png. the letters say what sort of thing it is */
export const KIND = "ooooooooooonnnnnnnnnnnnnnnnnnffffffffffffffffffffftttttttttttttttttbbbbbbbbbbbbbqqqqqqnftt";
const SAY = ["an oyster", "a chestnut", "the slice of bread", "a dried fig", "an almond", "a handful of raisins", "a sugared almond", "the green one", "a sugar stick", "the pastry star", "the big round one", "a block of something white", "a piece of toast", "the other piece of toast", "a curly one", "something red", "something stripy", "a bit off the bottom", "a spoonful of quince", "the chestnut that got away", "the raisin on the table", "a sugar stick off the table"];
export const THINGS = [0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,3,3,4,4,4,4,4,5,5,5,5,5,5,5,5,5,5,5,5,5,6,6,6,6,7,8,8,8,8,8,8,8,8,8,8,8,8,9,10,11,12,13,14,14,14,14,15,16,15,17,18,18,18,18,18,18,19,20,21,21].map((i) => SAY[i]);
export const MANY = THINGS.length, KINDS = { o: "Oyster", n: "Chestnut", f: "Fruit", t: "Sugar", b: "Biscuit", q: "Quince" };
const AFTER = { o: "The shell’s still there.", n: "It was still warm.", f: "Sticky, but worth it.", t: "That’s your teeth gone.", b: "There are crumbs.", q: "You got some on the frame." }; export const after = (id) => AFTER[KIND[id - 1]];
/* one line on a public board: had an oyster (3): bear, teal, square red */
export const words = (id, w) => `had ${THINGS[id - 1]} (${id}): ${w.head}, ${w.body}, ${w.glasses}`;
export function read(s) { const m = /^had ([a-z ]+) \((\d{1,2})\): ([a-z ]+), ([a-z ]+), ([a-z ]+)$/m.exec(String(s || "")); if (!m) return null; const id = Number(m[2]), who = { head: m[3], body: m[4], glasses: m[5] }; return THINGS[id - 1] === m[1] && HEADS.includes(who.head) && BODIES.includes(who.body) && SPECS.includes(who.glasses) ? { id, who } : null; }
/* the office eats here too. about one thing every seven minutes, and never the last one */
const N = (name, head, body, glasses) => ({ name, head, body, glasses: `square ${glasses}` });
export const CREW = [N("The couch", "couch", "blue sky", "red"), N("The owl", "owl", "slimegreen", "yellow saturated"), N("The mug", "mug", "orange", "black"), N("The pencil", "pencil tip", "blue sky", "red"), N("The gavel", "gavel", "redpinkish", "blue"), N("The watch", "watch", "teal", "black")];
const dice = (s) => { let h = (s * 48271 + 11) % 2147483647; for (let i = 0; i < 3; i++) h = h * 16807 % 2147483647; return () => (h = h * 16807 % 2147483647) / 2147483647; };
/* what they'd have next. it ends on an oyster, because nobody ever takes the last oyster */
export function order(k) { const r = dice(k), l = THINGS.map((_, i) => i + 1); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } const o = l.findLastIndex((id) => KIND[id - 1] === "o"); l.push(l.splice(o, 1)[0]); return l; }
export const EVERY = 11 * 36e5 / (MANY - 1);
export function crew(k) { const r = dice(k + 9000); return Array.from({ length: MANY - 1 }, (_, i) => ({ at: starts(k) + Math.round((i + .2 + r() * .6) * EVERY), who: CREW[Math.floor(r() * CREW.length)], crew: true })); }
/* first come, first served. if somebody got to it just before you, you get the next one like it */
export function table(messages, k, now = Date.now()) {
  const seen = new Set(), us = (Array.isArray(messages) ? messages : []).filter((m) => m && !m.hidden && !m.via && !m.parent && !seen.has(m.id) && seen.add(m.id)).map((m) => { const r = read(m.body); return r && Date.parse(m.at) ? { key: String(m.id ?? ""), at: Date.parse(m.at), who: r.who, want: r.id } : null; }).filter(Boolean);
  const line = order(k), gone = new Map(), list = [], all = [...crew(k).filter((e) => e.at <= now), ...us].sort((a, b) => a.at - b.at), next = (f) => line.find((id) => !gone.has(id) && f(id));
  for (const e of all) { if (e.crew && MANY - gone.size <= 1) continue; const id = e.want && !gone.has(e.want) ? e.want : e.want ? next((q) => KIND[q - 1] === KIND[e.want - 1]) ?? next(() => true) : next(() => true); if (!id) continue; const g = { id, at: e.at, who: e.who, crew: Boolean(e.crew), key: e.key || "" }; gone.set(id, g); list.push(g); }
  return { gone, list, left: MANY - gone.size };
}
export const ago = (ms) => { const m = Math.round(ms / 6e4); return m < 1 ? "just now" : m === 1 ? "a minute ago" : m < 60 ? `${m} minutes ago` : m < 90 ? "an hour ago" : `${Math.round(m / 60)} hours ago`; };
export const name = (g) => g.crew ? g.who.name : "Somebody";
/* somebody's saved you something: #for/kim/10. it's all in the link, and the board never hears the name */
export const toHash = (who, id) => `#for/${encodeURIComponent(tidy(who).trim()).replace(/[!'()*]/g, (q) => `%${q.charCodeAt(0).toString(16).toUpperCase()}`)}/${id}`;
export function fromHash(h) { const m = /^#for\/([^/]{1,200})\/(\d{1,2})$/.exec(String(h || "")); if (!m) return null; try { const who = tidy(decodeURIComponent(m[1])).trim(), id = Number(m[2]); return who && THINGS[id - 1] ? { who, id } : null; } catch { return null; } }
/* what you've just pointed at, if it isn't food */
const SPOTS = [[45, 120, 355, 500, "wine"], [555, 30, 820, 815, "wine"], [1040, 1080, 1180, 1245, "That’s a shell. It’s just for show."], [1376, 1072, 1684, 1238, "That one’s a shell too."], [1604, 540, 1800, 815, "That’s a box."], [1384, 405, 1704, 802, "That’s the lid."], [10, 700, 130, 772, "That’s a stalk."], [724, 734, 852, 782, "That’s a stalk too."], [836, 740, 1008, 938, "That’s the stand."], [30, 770, 892, 1222, "That’s just the shell. Somebody’s had that one."], [56, 484, 616, 760, "That’s the bowl."], [728, 574, 1140, 762, "That’s the dish."], [955, 426, 1452, 656, "That’s the bowl."], [986, 786, 1640, 1160, "That’s the bowl. It was full this morning."]];
export const spot = (x, y, now = Date.now()) => { const s = SPOTS.find(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d)?.[4]; return s === "wine" ? new Date(now).getUTCMonth() === 0 ? "It’s dry January. Leave it." : "That’s wine. It’s been open since about 1620." : s || (y < 486 ? "That’s the wall." : "That’s the table."); };
