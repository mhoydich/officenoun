/* The page: make a player, save the card, join the wall, find somebody to play with.
   Nothing is kept about anybody except what they choose to put on the public board. CC0. */
import { COURTS, H, SIDES, W, anybody, code, decode, draw, imIn, label, makeMine, noun, partAt, step, whoIs } from "./player.js";
import { CALLS, STAYS, ROOM, BOARD, isAddress, tidy } from "/poach/cards.js";
const $ = (id) => document.getElementById(id), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const pic = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const date = new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }), courts = {};
const ROWS = [["side", "I play"], ["known", "Known for"], ["head", "Head"], ["glasses", "Glasses"], ["shirt", "Shirt"], ["color", "Color"], ["paddle", "Paddle"], ["court", "Wall"]];
let me = decode(location.hash.slice(1)) ?? anybody(), parts = null, drawn = 0; const g = $("card").getContext("2d"), name = () => tidy($("who").value).slice(0, 14).trim();

const wallOf = (i) => (courts[i] ??= pic(`court-${i}.webp`).catch(() => null));
async function paint() { const no = ++drawn; if (!parts) return; const p = me, court = await wallOf(p.court); if (no !== drawn) return; draw(g, p, name(), { parts, court, date }); $("card").setAttribute("aria-label", `${name() || "Your"} player card. ${label("head", p.head)} head, ${label("glasses", p.glasses)} glasses, ${label("paddle", p.paddle)} paddle. ${SIDES[p.side]}, known for ${label("known", p.known)}.`); }
function show() { for (const [k] of ROWS) $(`v-${k}`).textContent = label(k, me[k]); history.replaceState(null, "", `#${code(me)}`); paint(); }
const change = (k, by) => { me = step(me, k, by); show(); };
for (const [k, say] of ROWS) {
  const r = document.createElement("div"), s = document.createElement("span"), v = document.createElement("b"); r.className = "row"; s.textContent = say; v.id = `v-${k}`; r.append(s);
  for (const by of [-1, 1]) { const b = document.createElement("button"); b.type = "button"; b.className = by < 0 ? "back" : "next"; b.setAttribute("aria-label", `${say}: ${by < 0 ? "the one before" : "the next one"}`); b.addEventListener("click", () => change(k, by)); if (by > 0) r.append(v); r.append(b); } $("rows").append(r);
}
$("card").addEventListener("click", (e) => { const b = $("card").getBoundingClientRect(); change(partAt(((e.clientX - b.left) / b.width) * W, ((e.clientY - b.top) / b.height) * H), 1); });
let spin = 0; $("ball").addEventListener("click", () => { clearInterval(spin); let n = calm ? 1 : 7; const go = () => { const side = me.side, known = n > 1 ? me.known : undefined; me = { ...anybody(), ...(known === undefined ? {} : { side, known, court: me.court }) }; show(); if (--n <= 0) clearInterval(spin); }; go(); if (n > 0) spin = setInterval(go, 70); });
let wait; $("who").addEventListener("input", () => { clearTimeout(wait); wait = setTimeout(paint, 60); }); $("who").addEventListener("keydown", (e) => { if (e.key === "Enter") $("who").blur(); });

$("save").addEventListener("click", async () => {
  await paint(); const blob = await new Promise((ok) => $("card").toBlob(ok, "image/jpeg", 0.93)), f = new File([blob], `pickleball-noun-${(name() || label("head", me.head)).toLowerCase().replace(/[^a-z0-9]+/g, "-")}.jpg`, { type: "image/jpeg" });
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); $("told").textContent = "There you go."; return; } catch (e) { if (e.name === "AbortError") return; } }
  const url = URL.createObjectURL(blob); if (/iPhone|iPad|Android/i.test(navigator.userAgent)) { let i = $("held"); if (!i) { i = new Image(); i.id = "held"; i.alt = "Your player card"; $("told").after(i); } i.src = url; $("told").textContent = "Press and hold the card under here, then save it to your photos."; return; }
  const a = document.createElement("a"); a.href = url; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 9000); $("told").textContent = "It’s in your downloads.";
});

/* the wall is the same room as the one at /poach, so everybody from the court is in one place */
async function post(from, body) {
  const r = await fetch(BOARD, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "append", to: ROOM, from: { name: from, kind: "human" }, kind: "note", body }) }), j = await r.json().catch(() => ({}));
  if (r.status === 429) throw new Error("There’s a line. Give it a few minutes and try again."); if (!r.ok || !(j.message?.seq > 0)) throw new Error("That didn’t go up. Try again in a minute."); return j.message;
}
let board = [], own = [], meName = "", heard = null, here = [], turn = 0;
/* everybody who's made a player: their newest one, newest last, with the last thing they said if it's still in the air */
function everybody(messages) {
  const by = new Map(); for (const m of messages) { const p = whoIs(m?.body), n = tidy(m?.from?.name), key = n.toLowerCase(), was = by.get(key), body = String(m?.body ?? "").trim(); if (p && n) { by.delete(key); by.set(key, { ...was, name: n, p }); } else if (was && CALLS.includes(body)) { was.say = Date.now() - Date.parse(m.at) < STAYS ? body : undefined; was.said = m.id; } }
  return [...by.values()];
}
async function look() { try { const r = await fetch(`${BOARD}?to=${encodeURIComponent(ROOM)}&limit=200`); board = (await r.json()).messages ?? []; } catch { /* show what we've got */ } hang(); }
function hang() {
  if (!parts) return; here = everybody([...board, ...own.filter((o) => !board.some((m) => m?.id === o.id))]); $("nobody").hidden = here.length > 0; const fresh = heard;
  $("wall").replaceChildren(...here.slice(-60).reverse().map((w) => {
    const li = document.createElement("li"), b = document.createElement("button"), c = document.createElement("canvas"), s = document.createElement("span"); b.type = "button"; c.width = c.height = 32; c.style.setProperty("--c", COURTS[w.p.court][2]); c.getContext("2d").drawImage(noun(parts, w.p), 0, 0); s.textContent = SIDES[w.p.side].replace(" side", ""); b.append(c, w.name, s); b.setAttribute("aria-label", `${w.name}, ${SIDES[w.p.side].toLowerCase()}. See the card.`); b.addEventListener("click", () => meet(w)); li.append(b);
    if (w.say) { const q = document.createElement("q"); q.textContent = w.say; if (fresh && !fresh.has(w.said)) q.className = "new"; li.prepend(q); } return li;
  })); heard = new Set([...(heard ?? []), ...here.map((w) => w.said).filter(Boolean)]);
}
async function meet(w) { draw($("theirs").getContext("2d"), w.p, w.name, { parts, court: await wallOf(w.p.court), date: "" }); $("theirs").setAttribute("aria-label", `${w.name}. ${SIDES[w.p.side]}, known for ${label("known", w.p.known)}.`); $("other").showModal(); }
$("up").addEventListener("click", async () => {
  const who = name(); if (!who) { $("upsaid").textContent = "Put a name on first. A nickname’s fine."; $("who").focus(); return; }
  $("up").disabled = true; $("upsaid").textContent = "Going up."; try { own.push(await post(who, imIn(me))); meName = who; hang(); $("upsaid").textContent = "You’re up. Scroll down and find somebody to play with."; $("up").textContent = "Put the new one up"; $("talk").hidden = false; } catch (e) { $("upsaid").textContent = e.message; } $("up").disabled = false;
});
$("find").addEventListener("click", () => {
  const mine = here.find((w) => w.name.toLowerCase() === meName.toLowerCase())?.p ?? me, others = here.filter((w) => w.name.toLowerCase() !== meName.toLowerCase()), fits = others.filter((w) => w.p.side === 2 || mine.side === 2 || w.p.side !== mine.side), list = fits.length ? fits : others, w = list[turn++ % (list.length || 1)];
  if (!w) { $("found").textContent = "There’s nobody else up yet. Show somebody the code."; return; }
  $("found").textContent = fits.length ? `${w.name}. ${SIDES[w.p.side]}, known for ${label("known", w.p.known)}. Go and say hello.` : `${w.name} plays your side too. One of you will have to move.`;
});
for (const say of CALLS) { const b = document.createElement("button"); b.type = "button"; b.textContent = say; b.addEventListener("click", async () => { const all = [...$("calls").children]; all.forEach((x) => { x.disabled = true; }); try { own.push(await post(meName, say)); hang(); $("talked").textContent = "Everybody on this page can see that."; } catch (e) { $("talked").textContent = e.message; } setTimeout(() => all.forEach((x) => { x.disabled = false; }), 1500); }); $("calls").append(b); }
$("send").addEventListener("submit", async (e) => {
  e.preventDefault(); const a = $("tz").value.trim(), who = name(), b = $("send").querySelector("button"); if (!who) { $("sent").textContent = "Put a name on your card first, at the top. A nickname’s fine."; return; } if (!isAddress(a)) { $("sent").textContent = "That doesn’t look like a Tezos address. It starts with tz and it’s 36 characters long."; return; }
  b.disabled = true; $("sent").textContent = "Sending it over."; try { await post("somebody at the court", makeMine(me, who, a)); $("sent").textContent = "Got it. Your card’s going to be one of one. We make these by hand, so give it a day."; } catch (x) { $("sent").textContent = x.message; b.disabled = false; }
});
/* on its early address, the code has to send people to the page that's really there */
if (location.hostname.endsWith(".pages.dev")) { const c = $("code").querySelector("img"); c.src = "code-early.svg"; c.alt = "A code that opens this page"; $("code").querySelector("p").textContent = "Scan it."; }
for (const [open, box, shut] of [["scan", "code", "shut"], [null, "other", "bye"]]) { if (open) $(open).addEventListener("click", () => $(box).showModal()); $(shut).addEventListener("click", () => $(box).close()); $(box).addEventListener("click", (e) => { if (e.target === $(box)) $(box).close(); }); }

show();
Promise.all([pic("parts.webp"), document.fonts.load("800 90px 'Barlow Condensed'", "A"), document.fonts.load("600 30px Barlow", "A"), document.fonts.load("500 30px Barlow", "A")]).then(([i]) => { parts = i; paint(); look(); let near = false, tick = 0; new IntersectionObserver((e) => { near = e[e.length - 1].isIntersecting; if (near) look(); }).observe($("people")); setInterval(() => { if (!document.hidden && (near || ++tick % 5 === 0)) look(); }, 6000); });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
