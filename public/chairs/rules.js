/* who's sitting where. pure, nothing here touches the page */
export const ACROSS = 11, CHAIRS = 66, MOST = 220, HOME = "https://officenoun.xyz/chairs/", ROOM = "#chairs", API = "https://pointcast.xyz/api/loom";
/* who you can be. all of them look fine sitting down */
export const HEADS = ["bear", "pie", "flower", "rabbit", "cake", "tiger", "cherry", "robot", "panda", "pizza", "pineapple", "cookie", "film strip", "toaster", "banana", "ring", "noodles", "paintbrush", "satellite", "cheese", "fax machine", "vending machine", "saguaro", "moon", "snowman", "owl", "tuba", "piano", "couch", "crown", "fox", "wallsafe", "whale", "wave", "mailbox", "chefhat"], BODIES = ["peachy a", "teal", "gold", "purple", "green", "red", "magenta", "computerblue", "redpinkish", "slimegreen", "bluegrey", "orange", "blue sky", "orange yellow"], SPECS = ["square red", "square black", "square blue", "square yellow saturated", "square teal", "square magenta"];
export const some = (rnd = Math.random) => { const p = (l) => l[Math.floor(rnd() * l.length)]; return { head: p(HEADS), body: p(BODIES), glasses: p(SPECS) }; };
/* one line on a public board: chair 23: cheese, teal, square red */
export const words = (seat, w) => `chair ${seat}: ${w.head}, ${w.body}, ${w.glasses}\n${HOME}`;
export function read(s) { const m = /^chair (\d{1,3}): ([a-z ]+), ([a-z ]+), ([a-z ]+)$/m.exec(String(s || "")); if (!m) return null; const seat = Number(m[1]), who = { head: m[2], body: m[3], glasses: m[4] }; return seat >= 1 && seat <= MOST && HEADS.includes(who.head) && BODIES.includes(who.body) && SPECS.includes(who.glasses) ? { seat, who } : null; }
/* first come, first served. if two people sat down at once, the second one shuffles along */
export function seated(list) {
  const out = new Map(), seen = new Set(), ms = (Array.isArray(list) ? list : []).filter((m) => m && !m.hidden && !m.via && !m.parent && !seen.has(m.id) && seen.add(m.id)).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  for (const m of ms) { const r = read(m.body); if (!r) continue; let s = r.seat; while (out.has(s) && s < MOST) s++; if (!out.has(s)) out.set(s, { ...r.who, id: m.id }); } return out;
}
/* sixty-six, and another row when it's nearly full */
export const rows = (map) => { const far = Math.max(0, ...map.keys()); let r = Math.max(CHAIRS / ACROSS, Math.ceil(far / ACROSS)); while (r * ACROSS - map.size < 6 && r * ACROSS < MOST) r++; return r; };
export const SAYS = [[0, "hello? is this on?"], [1, "oh. hi."], [2, "there’s room at the front."], [4, "we’ve only got the one cookie."], [7, "this is more than we planned for."], [12, "somebody’s brought a friend."], [20, "can you hear me at the back?"], [33, "that’s half. we’ve never had half."], [50, "we’re going to need a bigger cookie."], [66, "that’s everybody. we’ve never had everybody."], [67, "we got more chairs."]];
export const says = (n) => SAYS.filter(([k]) => n >= k).at(-1)[1];
/* if you tap him, he's got announcements */
export const NEWS = ["thank you for coming.", "the printer’s been told.", "if that’s your car, it’s very nice.", "we’d like to say sorry to d7.", "there’s a coat on the back of 41.", "that’s all the announcements."];
