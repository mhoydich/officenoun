/* the office, for discord. what the app says and shows. no secrets, no state: every answer comes out of the question. */
import { C, cast, hash, nice, plain } from "./desk.js";
export const SITE = "https://live.officenoun.pages.dev", HOME = "https://officenoun.xyz", RECEIPTS = 999;
const color = (h) => parseInt(h, 16), QUIET = { parse: [] };
const a = (w) => (/^(?:the|a|an) /.test(w) ? w : /^[aeiou]/.test(w) ? `an ${w}` : `a ${w}`);
export const esc = (s, n = 32) => String(s || "").replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2060-\u2069]/g, "").replace(/([\\`*_~|>\[\]()#])/g, "\\$1").replace(/@/g, "@\u200b").replace(/\s+/g, " ").trim().slice(0, n);
export const picture = (seed, name) => `${SITE}/live/desk/${seed}.png${plain(name) ? `?n=${encodeURIComponent(plain(name).toLowerCase())}` : ""}`;
const link = (label, url) => ({ type: 2, style: 5, label, url }), press = (label, id) => ({ type: 2, style: 2, label, custom_id: id });

/* who somebody is at the office. the same person always gets the same job, and "another one" moves them along */
export function hire(id, name, turn = 0) { const seed = hash(`${id}:${turn}`), q = cast(seed), n = esc(name) || "somebody"; return { embeds: [{ color: color(C.sun), title: `${n}, you work here now.`, url: HOME, description: `**${q.floor}.** department of ${q.job}.\n${q.note}`, image: { url: picture(seed, name) }, footer: { text: `${a(nice(q.head[0]))} for a head. it suits you.` } }], components: [{ type: 1, components: [press("a different job", `job:${id}:${turn + 1}`), link("the office", HOME)] }], allowed_mentions: QUIET }; }

export const PLANT = ["yes, but not indoors.", "it grew a bit when you asked. we'd take that as a yes.", "no. it's never been this sure about anything.", "ask again when it's had some water.", "it leaned toward the window. so, tomorrow.", "it says you already know, and it's right.", "it's thinking. it's a plant. it could be april.", "yes. it went very still, and that's how you can tell.", "it'd rather not say in front of the mug.", "not today. have a sandwich.", "it dropped a leaf. that's either a no or it's autumn.", "definitely. don't tell the printer.", "it says get some sleep and it'll look different.", "ask the elevator. it's been up there.", "yes, and wear a coat.", "it's a good question. it wrote it down.", "it says call your friend back first.", "no, but it liked how you asked.", "somebody moved it last week and it's still upset. try again.", "yes. slowly. that's how it does everything.", "it says go outside and look at a bird.", "the plant's at lunch.", "it says you're doing fine.", "it hasn't got ears. but it feels like a yes."];
export function plant(q, day) { const s = esc(q, 180); return { embeds: [{ color: color(C.mint), title: "you asked the plant.", description: `${s ? `> ${s}\n\n` : ""}${PLANT[hash(`${String(q).toLowerCase().replace(/\W+/g, " ").trim()}|${day}`) % PLANT.length]}`, thumbnail: { url: `${SITE}/live/cards/discord-plant.png` }, footer: { text: "it's a plant. please don't do anything big because of it." } }], allowed_mentions: QUIET }; }

export const STAMPS = ["noted", "received", "approved", "lovely", "filed-under-g", "seen-by-the-mug", "not-today", "lunch"];
export function stamp(id, clock) { const k = STAMPS[hash(id) % STAMPS.length]; return { embeds: [{ color: color(C.red), image: { url: `${SITE}/live/cards/stamp-${k}.png` }, footer: { text: `${clock}, at the front desk.` } }], allowed_mentions: QUIET }; }

/* what's on the channel, from the same place the channel gets it */
export function tonight(now) {
  const m = /^(everybody gets fifteen seconds)/.test(now.title || ""), next = (now.guide || []).filter((g) => Date.parse(g.at) > Date.now()).slice(0, 3);
  return { embeds: [{ color: color(C.coral), title: `on now: ${esc(now.title, 80) || "the office channel"}`, url: `${HOME}/live/`, description: [now.now ? `**${esc(now.now.name, 40)}**${now.now.line ? `\n${esc(now.now.line, 160)}` : ""}` : "", now.next ? `next: ${esc(now.next.name, 40)}` : ""].filter(Boolean).join("\n\n"), fields: next.length ? [{ name: "later", value: next.map((g) => `<t:${Math.floor(Date.parse(g.at) / 1000)}:t> ${esc(g.title, 60)}`).join("\n") }] : undefined, image: { url: `${SITE}/live/cards/discord-tv.png` }, footer: { text: m ? "everybody gets a turn. yours is coming." : "it's live, and it goes round." } }], components: [{ type: 1, components: [link("watch", `${HOME}/live/`)] }], allowed_mentions: QUIET };
}
export function receipt(n) { if (!Number.isInteger(n) || n < 1 || n > RECEIPTS) return only("order numbers start at 1. yours is on your receipt, at officenoun.xyz/receipts."); return { embeds: [{ color: color(C.pink), title: `order ${n}.`, url: `${HOME}/receipts/${n}/`, image: { url: `${SITE}/live/receipts/${n}.png` }, footer: { text: "total: $0.00." } }], components: [{ type: 1, components: [link("the whole receipt", `${HOME}/receipts/${n}/`)] }], allowed_mentions: QUIET }; }
export const only = (content) => ({ content, flags: 64, allowed_mentions: QUIET });

/* everywhere: servers, private messages, group chats. and people can add it to their own account */
const EVERYWHERE = { integration_types: [0, 1], contexts: [0, 1, 2] };
export const COMMANDS = [
  { name: "noun", type: 1, description: "find out what you do at the office", options: [{ type: 3, name: "who", description: "somebody else's name, if it's not for you", max_length: 32 }] },
  { name: "plant", type: 1, description: "ask the plant something", options: [{ type: 3, name: "question", description: "it's a good listener", required: true, max_length: 180 }] },
  { name: "tonight", type: 1, description: "what's on the office channel right now" },
  { name: "receipt", type: 1, description: "look up a receipt by its order number", options: [{ type: 4, name: "number", description: "the number on it", required: true, min_value: 1, max_value: RECEIPTS }] },
  { name: "Stamp it", type: 3 }, { name: "Where do they work?", type: 2 },
].map((c) => ({ ...c, ...EVERYWHERE }));

const who = (i) => i.member?.user || i.user || {}, called = (u, m) => m?.nick || u.global_name || u.username || "";
export function answer(i, { now, at = Date.now() } = {}) {
  const u = who(i), say = (data) => ({ type: 4, data }), day = new Date(at).toLocaleDateString("en-US", { timeZone: "America/Los_Angeles" });
  if (i.type === 1) return { type: 1 };
  if (i.type === 2) {
    const d = i.data || {}, opt = (n) => d.options?.find((o) => o.name === n)?.value;
    if (d.name === "noun") { const t = opt("who"); if (!t) return say(hire(u.id, called(u, i.member))); const k = String(t).replace(/[@:<>]/g, "").trim().slice(0, 32) || "somebody"; return say(hire(`name:${k}`, k)); }
    if (d.name === "plant") return say(plant(opt("question") || "", day));
    if (d.name === "tonight") return say(tonight(now || {}));
    if (d.name === "receipt") return say(receipt(Number(opt("number"))));
    if (d.type === 3) return say(stamp(d.target_id || i.id, new Date(at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/Los_Angeles" }).toLowerCase()));
    if (d.type === 2) { const t = d.resolved?.users?.[d.target_id] || {}, m = d.resolved?.members?.[d.target_id], h = hire(d.target_id, called(t, m)); h.embeds[0].title = h.embeds[0].title.replace(", you work here now.", " works here now."); h.components = [{ type: 1, components: [link("the office", HOME)] }]; h.embeds[0].footer.text = "we didn't ask them. it's a big office."; return say(h); }
  }
  if (i.type === 3) { const [k, id, turn] = String(i.data?.custom_id || "").split(/:(?=\d+$)|^(job):/).filter(Boolean); if (k === "job") { const m = /^job:(.+):(\d+)$/.exec(i.data.custom_id); if (m[1] !== u.id && !m[1].startsWith("name:")) return say(only("that's somebody else's desk. type /noun and we'll find you one.")); const n = Math.min(999, Number(m[2])); return { type: 7, data: hire(m[1], m[1].startsWith("name:") ? m[1].slice(5) : called(u, i.member), n) }; } }
  return say(only("we haven't got one of those. try /noun."));
}
const bytes = (h) => Uint8Array.from(String(h || "").match(/../g) || [], (x) => parseInt(x, 16));
export async function signed(key, sig, ts, body) { try { if (!/^[0-9a-f]{64}$/i.test(key) || !/^[0-9a-f]{128}$/i.test(sig || "") || !ts) return false; const k = await crypto.subtle.importKey("raw", bytes(key), { name: "Ed25519" }, false, ["verify"]); return await crypto.subtle.verify({ name: "Ed25519" }, k, bytes(sig), new TextEncoder().encode(ts + body)); } catch { return false; } }
