/* who's in which room, and what the gavel says about it. pure, nothing here touches the page */
import { BODIES, HEADS, SPECS } from "../chairs/rules.js";
export const PLACE = "https://officenoun.xyz/going-once", API = "https://pointcast.xyz/api/loom", SHOP = "https://data.objkt.com/v3/graphql", OWL = 20, MOST = 112;
/* one line on a public board: room 349758, chair 4: cheese, teal, square red */
export const words = (room, seat, w) => `room ${room}, chair ${seat}: ${w.head}, ${w.body}, ${w.glasses}`;
export function read(s) { const m = /^room (\d{1,9}), chair (\d{1,3}): ([a-z ]+), ([a-z ]+), ([a-z ]+)$/m.exec(String(s || "")); if (!m) return null; const room = Number(m[1]), seat = Number(m[2]), who = { head: m[3], body: m[4], glasses: m[5] }; return room && seat >= 1 && seat <= MOST && seat !== OWL && HEADS.includes(who.head) && BODIES.includes(who.body) && SPECS.includes(who.glasses) ? { room, seat, who } : null; }
/* every room with somebody in it. first come, first served: if two people sat down at once, the second one shuffles along */
export function rooms(list) {
  const all = new Map(), seen = new Set(), ms = (Array.isArray(list) ? list : []).filter((m) => m && !m.hidden && !m.via && !m.parent && !seen.has(m.id) && seen.add(m.id)).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  for (const m of ms) { const r = read(m.body); if (!r) continue; if (!all.has(r.room)) all.set(r.room, new Map()); const map = all.get(r.room); let s = r.seat; while ((map.has(s) || s === OWL) && s < MOST) s++; if (!map.has(s) && s !== OWL) map.set(s, r.who); } return all;
}
/* seven chairs in a row and three rows, and more of both when it fills up. the front row's nearest us */
export const SETS = [[7, 3], [9, 4], [11, 6], [14, 8]];
export const plan = (map) => { const far = Math.max(0, ...map.keys()), set = SETS.find(([a, b]) => far <= a * b && map.size + 3 <= a * b) || SETS.at(-1); return { across: set[0], rows: set[1], all: set[0] * set[1] }; };
/* the nicest one that's free: the front row, from the middle out */
export function next(map, { across, all }) { for (let r = 0; r * across < all; r++) { const mid = (across + 1) / 2, row = Array.from({ length: across }, (_, i) => i + 1).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid) || a - b); for (const q of row) { const s = r * across + q; if (s !== OWL && !map.has(s)) return s; } } return 0; }
/* what he says, for however many there are. he's been doing this a long time */
const N = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"], num = (n) => N[n] || String(n);
export const says = (n, over) => over ? "sold. that’s it. everybody clap." : n < 1 ? "do i hear one person? not you, owl." : n === 1 ? "i have one person. do i hear two?" : n === 5 ? "i have five. i may need a moment." : n === 10 ? "i have ten. i’ve never had ten." : n === 21 ? "that’s all the chairs. we’re getting more." : `i have ${num(n)}. do i hear ${num(n + 1)}?`;
/* and when you put your paddle up */
export const PADDLE = ["is that a bid, or are you waving?", "it’s a wave. we have a wave.", "two waves, from the same arm.", "careful. that’s how the fox got a boat.", "put it down now. you’ll hurt yourself.", "i’ve put you down for a lamp.", "there’s no lamp. i was being funny."];
/* a name that'll go on a label: plain letters, one line, not too long */
export const tidy = (s, most = 60) => { const t = Array.from(String(s ?? "").normalize("NFKC").replace(/[\p{M}\p{C}]+/gu, "").replace(/\s+/g, " ").trim()); return t.length > most ? `${t.slice(0, most - 1).join("").trim()}…` : t.join(""); };
/* a few words we'd sooner not put up on our wall, whoever wrote them */
export const fine = (s) => !/suicid|self.?harm|\bkill|\bbomb|\bwmd\b|\bwar\b|missile|nazi|hitler|\bporn|\bnud(e|es|ity)\b|\bsex|nsfw|\brape|n[i1]gg|f[a4]gg|\bpepe\b/i.test(tidy(s, 400));
/* somebody who'd sooner not have a room. we've put their chairs away */
export const AWAY = new Set(["tz1TKYzCdNUf8msgg1VzgDZq3q9GTYgo5TWi"]);
/* what objkt says about one, and what we need from it */
export function auction(a, now = Date.now(), names = new Map()) {
  const t = a?.token, c = t?.creators?.find((q) => names.has(q.creator_address)) || t?.creators?.[0]; if (!a?.id || !t || !/^KT1[1-9A-HJ-NP-Za-km-z]{33}$/.test(a.fa_contract || "") || !/^\d{1,90}$/.test(String(t.token_id)) || (t.flag && t.flag !== "none") || [a.seller_address, ...(t.creators || []).map((q) => q.creator_address)].some((w) => AWAY.has(w))) return null;
  const name = tidy(t.name) || "Untitled", by = tidy(names.get(c?.creator_address) || c?.holder?.alias || "somebody", 32); if (!fine(t.name) || !fine(by)) return null;
  const ends = Date.parse(a.end_time) || 0; return { id: Number(a.id), name, by, link: `https://objkt.com/tokens/${a.fa_contract}/${t.token_id}`, bid: Boolean(a.highest_bidder_address), over: a.status !== "active" || (ends > 0 && ends < now), sold: a.status === "concluded" || (a.status === "active" && ends > 0 && ends < now), ends };
}
const WANT = "id status end_time highest_bidder_address seller_address fa_contract token { token_id name flag creators { creator_address holder { alias } } }";
export const ASK = {
  ours: (w) => ({ query: `query($w:[String!]){ english_auction(where:{status:{_eq:"active"}, seller_address:{_in:$w}, token:{creators:{creator_address:{_in:$w}}}}, order_by:{id:desc}, limit:60){ ${WANT} } }`, variables: { w } }),
  one: (id) => ({ query: `query($i:bigint!){ english_auction(where:{id:{_eq:$i}}, limit:1){ ${WANT} } }`, variables: { i: id } }),
  token: (c, t) => ({ query: `query($c:String!,$t:String!){ english_auction(where:{fa_contract:{_eq:$c}, token:{token_id:{_eq:$t}}}, order_by:{id:desc}, limit:1){ ${WANT} } }`, variables: { c, t } }),
  path: (p, t) => ({ query: `query($p:String!,$t:String!){ english_auction(where:{fa:{path:{_eq:$p}}, token:{token_id:{_eq:$t}}}, order_by:{id:desc}, limit:1){ ${WANT} } }`, variables: { p, t } }),
};
/* what somebody pasted in. an auction's number, its address, or the address of the piece */
export function pasted(s) {
  const t = String(s || "").trim(); if (/^\d{1,9}$/.test(t)) return ASK.one(Number(t)); const e = /objkt\.com\/auction\/e\/(\d{1,9})(?:\D|$)/i.exec(t); if (e) return ASK.one(Number(e[1]));
  const m = /objkt\.com\/(?:tokens|asset|o)\/([\w.-]{2,60})\/(\d{1,90})(?:\D|$)/i.exec(t); if (!m) return null; return /^KT1[1-9A-HJ-NP-Za-km-z]{33}$/.test(m[1]) ? ASK.token(m[1], m[2]) : ASK.path(m[1], m[2]);
}
/* we take you to the quietest one */
export const quietest = (list, all, rnd = Math.random) => { const open = list.filter((a) => !a.over); if (!open.length) return null; const n = (a) => all.get(a.id)?.size || 0, least = Math.min(...open.map(n)), few = open.filter((a) => n(a) === least); return few[Math.floor(rnd() * few.length)]; };
