/* a paper tag, a piece of wood, and whatever you'd rather not lose */
import { WOOD, W, H, MOST, NAME, load, draw, because } from "./picture.js";
import { tidy, kind, pools, nounFor } from "../returns/rules.js";
const $ = (id) => document.getElementById(id), HOME = "https://officenoun.xyz/hang-on/", ROOM = "#hang-on", API = "https://pointcast.xyz/api/loom";
const HIDE = []; // a message's id goes in here when it shouldn't be on the shelf
const NOT = new Set(["mouse", "paperclip", "hanger", "vent", "mirror"]); // heads that get taken for something else
const NO = {
  handle: "That looks like a handle, and anybody can read the shelf.",
  secret: "That looks like a secret phrase. Please don’t type that anywhere, here included.",
  email: "That looks like an email address, and anybody can read the shelf.",
  phone: "That looks like a phone number, and anybody can read the shelf.",
  coin: "No coins, tokens or wallet addresses on the shelf. Just things you’d miss.",
  link: "No links, please. Just say what it is.",
  other: "The front desk would rather not hang that one up. Is there another way to say it?"
};
const refuse = (t) => { const k = kind(t); return k ? NO[k] || NO.other : ""; };
const sends = /(^|\.)officenoun\.xyz$/.test(location.hostname), still = matchMedia("(prefers-reduced-motion:reduce)");

/* ours, smallest first. they show until you type something of your own */
const N = (head, body = "bege crt", glasses = "square red") => ({ head, body, accessory: "none", glasses });
const OURS = [
  { words: "the last donut", how: 0, name: "the night guard", noun: N("doughnut") },
  { words: "the good pen", how: 1, name: "the front desk", noun: N("calculator", "bege crt", "square grey light") },
  { words: "the remote", how: 2, name: "whoever’s on the couch", noun: N("couch", "blue sky") },
  { words: "my coffee. it’s on the roof of the car", how: 3, name: "me", noun: N("mug", "red") },
  { words: "my passport", how: 4, name: "", noun: N("plane", "gold", "square black") },
  { words: "my grandma’s dumpling recipe", how: 5, name: "my mother", noun: N("porkbao", "green") },
  { words: "my other sock", how: 6, name: "its brother", noun: N("lint", "teal") },
  { words: "my dog", how: 7, name: "us, please", noun: N("dog", "blue sky", "square black") }
];

let D, pool; const you = { words: "", how: 2, name: "", seed: 1 + Math.floor(Math.random() * 99999) };
const known = (n) => { const has = (k, v) => D.images[k].some((x) => x[0] === v) ? v : D.images[k][0][0]; return { head: has("heads", n.head), body: has("bodies", n.body), accessory: "none", glasses: has("glasses", n.glasses) }; };
const nounOf = (seed) => ({ ...nounFor(pool, "hang " + seed), accessory: "none" });
const shown = () => you.words ? { ...you, noun: nounOf(you.seed) } : { ...OURS[you.how], noun: known(OURS[you.how].noun) };
const sentence = (s) => `A paper tag that says “${s.words}”${s.name ? ` and “If found, please return to ${s.name}”` : ""}, tied to ${WOOD[s.how].on.replace(/^an? /, (a) => a + "real old ")}. A whole Noun is standing next to it. ${because(s.how)}`;

/* the big picture */
const view = $("view"), pen = view.getContext("2d"); let paper, turn = 0, last = -1;
async function show(drop = false) {
  const mine = ++turn, s = shown(), wood = await load(WOOD[s.how].id); if (mine !== turn) return;
  view.setAttribute("aria-label", sentence(s));
  const frame = (d) => { pen.setTransform(1, 0, 0, 1, 0, 0); draw(pen, s, { paper, wood }, d); };
  if (!drop || still.matches || document.hidden) frame(1); else {
    const from = performance.now(); const step = (now) => { if (mine !== turn) return; const t = Math.min(1, (now - from) / 340), u = 1 - t; frame(t < 1 ? 1 - u * u * u + Math.sin(t * Math.PI) * .06 : 1); if (t < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
  }
  for (const n of [s.how + 1, s.how - 1]) if (WOOD[n]) load(WOOD[n].id);
}
const so = () => { const t = WOOD[you.how].so; $("so").textContent = t[0].toUpperCase() + t.slice(1) + "."; $("how").setAttribute("aria-valuetext", `${t}, on ${WOOD[you.how].on}`); };

/* a picture's link carries what's on it */
const tail = (s) => "#" + new URLSearchParams({ w: s.words, h: String(s.how), ...(s.name ? { n: s.name } : {}), s: String(s.seed) }), link = (s) => HOME + tail(s);
function fromLink() {
  const p = new URLSearchParams(location.hash.slice(1)), w = tidy(p.get("w")).slice(0, MOST), n = tidy(p.get("n")).slice(0, NAME), h = Number(p.get("h")), s = Number(p.get("s"));
  if (!w || refuse(w) || (n && refuse(n))) return false;
  Object.assign(you, { words: w, name: n, how: WOOD[h] ? h : 2, seed: Number.isInteger(s) && s > 0 && s < 1e9 ? s : 1 });
  $("what").value = w; $("who").value = n; $("how").value = String(you.how); return true;
}

/* some things shouldn't go up, and one kind of thing matters more than a picture */
const HEAVY = /\b(kill(ing)?|hurt(ing)?|harm(ing)?) (my ?self|me)\b|\bsuicid|\bend(ing)? (my life|it all)\b|\bwant(ed)? to die\b|\b(my |the )?will to live\b|\breason to live\b|\bdon.?t want to (be here|live|wake up)\b|自殺|自杀|死にたい|不想活/i;
function say(text, html) { const p = $("said"); p.hidden = !text && !html; if (html) p.innerHTML = html; else p.textContent = text || ""; }
function wrong(saving) {
  if (!you.words) { say("Type what it is first. It goes on the tag."); $("what").focus(); return true; }
  if (HEAVY.test(you.words) || HEAVY.test(you.name)) { say("", 'If that one’s not a joke, please talk to somebody today. In the US you can call or text <a href="tel:988">988</a>, any time. Anywhere else, <a href="https://findahelpline.com" target="_blank" rel="noopener">findahelpline.com</a> has a number near you.'); return true; }
  /* a picture you keep can say what it likes, near enough. the shelf can't */
  if (saving && ![you.words, you.name].some((t) => ["secret", "other"].includes(kind(t)))) return false;
  const no = refuse(you.words) || (you.name && refuse(you.name)); if (no) { say(no); return true; }
  return false;
}

/* the shelf */
const ID = /^m_[0-9a-z]{4,24}$/, line = (body, k) => (new RegExp(`^${k}: (.*)$`, "m").exec(body) || [])[1] || "";
function read(messages) {
  const out = [], seen = new Set();
  for (const m of messages || []) {
    const b = String(m.body || ""); if (!ID.test(m.id) || HIDE.includes(m.id)) continue;
    const words = tidy(line(b, "hang on to")), name = tidy(line(b, "back to")), how = WOOD.findIndex((w) => w.on === line(b, "on")), seed = Number(line(b, "noun"));
    if (!words || words.length > MOST || name.length > NAME || how < 0 || !Number.isInteger(seed) || seed < 1 || refuse(words) || (name && refuse(name)) || HEAVY.test(words + " " + name)) continue;
    const key = `${words}|${name}`.toLowerCase(); if (seen.has(key)) continue; seen.add(key); out.push({ words, name, how, seed, id: m.id });
  }
  return out;
}
const look = new IntersectionObserver((all) => { for (const e of all) if (e.isIntersecting) { look.unobserve(e.target); e.target.paint(); } }, { rootMargin: "500px" });
function small(s, noun) {
  const a = document.createElement("a"), c = document.createElement("canvas"); a.href = s.id ? link(s) : "#"; c.width = W / 2; c.height = H / 2; c.setAttribute("role", "img"); c.setAttribute("aria-label", sentence(s));
  c.paint = async () => { const wood = await load(WOOD[s.how].id), g = c.getContext("2d"); g.setTransform(.5, 0, 0, .5, 0, 0); draw(g, { ...s, noun }, { paper, wood }); };
  a.append(c); a.addEventListener("click", (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (s.id) { history.replaceState(null, "", tail(s)); fromLink(); } else { clear(); you.how = s.how; $("how").value = String(s.how); } so(); show(true); view.scrollIntoView({ behavior: still.matches ? "auto" : "smooth", block: "center" }); });
  look.observe(c); return a;
}
let up = [];
function shelf() { $("shelf").replaceChildren(...up.slice(0, 40).map((s) => small(s, nounOf(s.seed))), ...OURS.map((s) => small(s, known(s.noun)))); $("ours").textContent = up.length ? "The last eight are ours." : "These eight are ours. Yours goes in front."; }
async function fetchUp() {
  try { const r = await fetch(`${API}?to=${encodeURIComponent(ROOM)}&limit=100`, { signal: AbortSignal.timeout(9000) }), j = await r.json(); up = read((j.messages || []).slice().sort((a, b) => (b.seq || 0) - (a.seq || 0))); shelf(); } catch { /* ours are up either way */ }
}

/* saving and sharing */
const file = () => new Promise((ok) => { const c = document.createElement("canvas"); c.width = W; c.height = H; load(WOOD[shown().how].id).then((wood) => { draw(c.getContext("2d"), shown(), { paper, wood }); c.toBlob(ok, "image/jpeg", .93); }); });
$("save").addEventListener("click", async () => {
  if (wrong(true)) return; const b = await file(), f = new File([b], "hang-on-to-it.jpg", { type: "image/jpeg" });
  if (matchMedia("(pointer:coarse)").matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === "AbortError") return; } }
  const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); say("Saved. It’s called hang-on-to-it.jpg.");
});
const tellUrl = (s) => `https://x.com/intent/post?text=${encodeURIComponent(`what don’t you want to lose? mine’s ${s.words.replace(/[.!?]+$/, "")}. it’s on ${WOOD[s.how].on} now.`)}&url=${encodeURIComponent(link(s))}`;
$("copy").addEventListener("click", async () => { try { await navigator.clipboard.writeText(link(you)); say("Copied. Whoever opens it sees your picture."); } catch { say(link(you)); } });
$("another").addEventListener("click", () => { you.seed = 1 + Math.floor(Math.random() * 99999); if (!you.words) say("That one’s ours. Type something of yours and you’ll get your own Noun."); show(); });
view.addEventListener("click", () => { if (you.words) $("another").click(); else $("what").focus(); });
function clear() { Object.assign(you, { words: "", name: "", seed: 1 + Math.floor(Math.random() * 99999) }); $("what").value = $("who").value = ""; $("after").hidden = true; $("hang").disabled = false; $("hang").textContent = "Hang it up"; say(""); history.replaceState(null, "", location.pathname); }
$("again").addEventListener("click", () => { clear(); show(); $("what").focus(); });

const changed = () => { you.words = tidy($("what").value).slice(0, MOST); you.name = tidy($("who").value).slice(0, NAME); $("after").hidden = true; $("hang").disabled = false; $("hang").textContent = "Hang it up"; say(""); show(); };
$("what").addEventListener("input", changed); $("who").addEventListener("input", changed);
$("how").addEventListener("input", () => { you.how = Number($("how").value); $("after").hidden = true; $("hang").disabled = false; $("hang").textContent = "Hang it up"; say(""); so(); if (you.how !== last) { last = you.how; show(true); } });
$("form").addEventListener("submit", async (e) => {
  e.preventDefault(); document.activeElement?.blur?.(); if (wrong()) return;
  const s = { ...you }, b = $("hang"); b.disabled = true; b.textContent = "Hanging it up…";
  try {
    if (sends) {
      const body = [`hang on to: ${s.words}`, `on: ${WOOD[s.how].on}`, ...(s.name ? [`back to: ${s.name}`] : []), `noun: ${s.seed}`, link(s)].join("\n");
      const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "append", to: ROOM, from: { name: "somebody at the hooks", kind: "human" }, kind: "note", body }), signal: AbortSignal.timeout(12000) }), j = await r.json().catch(() => ({}));
      if (!r.ok || j.ok === false) throw new Error(j.error || r.status); s.id = j.message?.id || "m_mine";
    } else s.id = "m_here" + s.seed;
    up = [s, ...up.filter((x) => x.id !== s.id)]; shelf(); history.replaceState(null, "", tail(s)); b.textContent = "It’s up"; $("tell").href = tellUrl(s); $("after").hidden = false; say(`It’s hanging up, on ${WOOD[s.how].on}. Nobody’s walking off with that.`);
  } catch { b.disabled = false; b.textContent = "Hang it up"; say("That didn’t go up. Give it a minute and try again. The picture still saves."); }
});

$("list").replaceChildren(...WOOD.map((w) => { const li = document.createElement("li"), b = document.createElement("b"), s = document.createElement("span"); b.textContent = w.was; s.textContent = `${w.by}, ${w.year}. ${w.on[0].toUpperCase() + w.on.slice(1)}, here.`; li.append(b, s); return li; }));
function start() {
  D = window.OfficeStaffData; pool = pools(D); pool.head = pool.head.filter((h) => !NOT.has(h)); const theirs = fromLink(); last = you.how; so();
  Promise.all([load("paper"), document.fonts.load("700 60px Jost"), document.fonts.load("500 30px Jost")]).then(([p]) => { paper = p; show(true); shelf(); fetchUp(); });
  if (theirs) say("Somebody made this one. Change any of it and it’s yours.");
  addEventListener("hashchange", () => { if (fromLink()) { so(); show(true); } });
}
if (window.OfficeStaffData) start(); else addEventListener("DOMContentLoaded", start);
