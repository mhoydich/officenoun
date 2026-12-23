import { STOCKS, card, make, titleFor, extFor, keyOf, parse, nounFor, clean } from "../printer/cards.js";
import { DAYS, noon, ROOM, PULLED, STAFF, read, inBowl, pick, nextDay, lastDay, DAYNAME, until, tooPrivate, bowl, place, FISH } from "./bowl.js";
const $ = (i) => document.getElementById(i), still = matchMedia("(prefers-reduced-motion:reduce)").matches, D = window.OfficeStaffData, KINDS = [D.images.bodies, D.images.accessories, D.images.heads, D.images.glasses], API = "https://pointcast.xyz/api/loom", arts = {};
const noun = (n) => arts[n] || (arts[n] = nounFor(KINDS, D.palette, n)), el = (t, s, c) => { const e = document.createElement(t); if (s != null) e.textContent = s; if (c) e.className = c; return e; };
const mem = { get() { try { return JSON.parse(localStorage.getItem("fishbowl.mine")); } catch { return null; } }, set(v) { try { v ? localStorage.setItem("fishbowl.mine", JSON.stringify(v)) : localStorage.removeItem("fishbowl.mine"); } catch { /* private window */ } } };
let cards = [], ready = false, down = false, mine = mem.get(), turn = 0, own = false, blocks = {}, falling = false;
const same = (s) => s.toLowerCase().replace(/^@+/, "").trim(), picked = () => (document.querySelector("#stocks input:checked") || { value: "monday" }).value;
const now = () => make({ name: $("name").value || "Your Name", title: $("title").value, line: $("line").value, stock: picked() });

/* ---- the form ---- */
STOCKS.forEach(([id, what], i) => { const l = document.createElement("label"), r = document.createElement("input"); r.type = "radio"; r.name = "stock"; r.value = id; r.checked = !i; r.setAttribute("aria-label", id + ": " + what); l.append(r); $("stocks").append(l); r.onchange = say; });
function say() { const s = STOCKS.find((x) => x[0] === picked()); $("note").textContent = s[0] + ", " + s[1]; }
async function swatches() { const c = now(), a = await noun(c.name); if (now().name !== c.name) return; document.querySelectorAll("#stocks label").forEach((l) => { const old = l.querySelector("svg"); if (old) old.remove(); l.insertAdjacentHTML("beforeend", card({ ...now(), stock: l.querySelector("input").value }, a)); l.querySelector("svg").setAttribute("aria-hidden", "true"); }); }
let wait; const soon = () => { clearTimeout(wait); wait = setTimeout(swatches, 90); };
$("name").addEventListener("input", () => { if (!own) $("title").value = $("name").value.trim() ? titleFor(clean($("name").value, 34), turn) : ""; soon(); });
$("title").addEventListener("input", () => { own = !!$("title").value.trim(); soon(); }); $("line").addEventListener("input", soon);
$("again").onclick = () => { own = false; $("title").value = titleFor(clean($("name").value, 34) || "Your Name", ++turn); soon(); };
const bad = (t, i) => { $("msg").textContent = t; if (i) $(i).focus(); };
async function post(b) { const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }), j = await r.json().catch(() => ({})); if (!r.ok || j.ok === false) throw new Error(j.error === "rate_limited" ? `That's a lot of cards at once. Try again in ${j.retryAfterSec || 60} seconds.` : "It didn't go in. Try again in a minute."); return j; }

/* a card falling into glass: three flutters and a tick */
function noise() { try { const ac = new (window.AudioContext || window.webkitAudioContext)(), t0 = ac.currentTime + .02, n = ac.sampleRate * .16 | 0, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n) ** 2; [0, .3, .62].forEach((t, i) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; f.type = "bandpass"; f.frequency.value = 1900 - i * 380; f.Q.value = .8; g.gain.value = .11 + i * .03; s.connect(f).connect(g).connect(ac.destination); s.start(t0 + t); }); [2093, 5274].forEach((q, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = t0 + 1.1; o.frequency.value = q; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.09 / (1 + i * 3), t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .5 - i * .2); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .6); }); } catch { /* quiet is fine */ } }

$("f").addEventListener("submit", async (e) => {
  e.preventDefault(); bad(""); const n = clean($("name").value, 34); if (!n) return bad("It needs a name. Any name you like.", "name");
  for (const i of ["name", "title", "line"]) { const p = tooPrivate($(i).value); if (p) return bad(`That looks like ${p === "email address" ? "an" : "a"} ${p}, and anybody can read what's in the bowl. An @ is safer.`, i); }
  if (cards.some((c) => same(c.card.name) === same(n)) || STAFF.some((c) => same(c.name) === same(n))) return bad(`There's already a card for ${n} in here. Add an initial?`, "name");
  const c = now(), key = keyOf(c), b = $("go"); b.disabled = true; b.textContent = "dropping it in";
  try { const j = await post({ to: ROOM, from: { name: c.name.slice(0, 40), kind: "human" }, kind: "note", body: "card: https://pointcast.xyz/printer/" + key }); mine = { id: j.message.id, addr: j.address, token: j.editToken, key }; mem.set(mine); await fall(c); cards.push({ id: mine.id, at: Date.now(), key, card: c }); draw(); }
  catch (x) { bad(x.message); }
  b.disabled = false; b.textContent = "drop it in";
});
async function fall(c) {
  const a = await noun(c.name); noise(); if (still) return; const box = $("fall"), [x, y, r] = place(STAFF.length + current().length); box.innerHTML = card(c, a); const s = box.querySelector("svg"), w = box.clientWidth * .34, h = w * 600 / 1050, k = $("bowl").clientWidth / 800;
  s.style.setProperty("--x", (x * k - (box.clientWidth * .33 + w / 2)) + "px"); s.style.setProperty("--y", (y * k - h / 2) + "px"); s.style.setProperty("--r", r + "deg"); falling = true; if ($("bowl").getBoundingClientRect().top < -80 || $("bowl").getBoundingClientRect().top > innerHeight * .6) $("bowl").scrollIntoView({ block: "center", behavior: "smooth" });
  await new Promise((f) => setTimeout(f, 1180)); box.innerHTML = ""; falling = false;
}
/* ---- the bowl ---- */
const current = () => { const l = lastDay(Date.now()), p = blocks[l], out = p && p.who ? p.who.id : ""; return inBowl(cards, Infinity).filter((c) => c.id !== out); };
async function draw() {
  const list = [...STAFF.map((c) => ({ card: c })), ...current()], all = await Promise.all(list.map(async (c) => ({ card: c.card, art: await noun(c.card.name) }))); if (falling) return;
  $("bowl").innerHTML = bowl(all); $("bowl").setAttribute("aria-label", `A glass bowl with ${all.length} business cards in it. A sign says: drop your card, win a drawing.`); words(); yours(); pulled();
}
const cardsIn = (n) => n === 1 ? "one card" : n + " cards";
function words() {
  const t = Date.now(), d = nextDay(t), n = current().length, b = el("b"), w = $("next"); if (!d) { b.textContent = "That was the last drawing."; w.replaceChildren(b, "He'd like his bowl back."); $("f").hidden = true; return; }
  b.textContent = noon(d) - t < 12 * 36e5 ? "Next drawing: today at noon." : `Next drawing: ${DAYNAME(d)} at noon.`;
  w.replaceChildren(b, `That's in ${until(noon(d) - t)}, Pacific time. ` + (!ready ? "" : down ? "We can't see into the bowl right now." : n ? `There ${n === 1 ? "is" : "are"} ${cardsIn(n)} in the bowl, not counting ours.` : "Nobody's in yet, so the first card in has very good odds."));
}
async function yours() {
  const box = $("mine"), c = mine && make(parse(mine.key) || { name: "" }), here = mine && (cards.find((x) => x.id === mine.id) || !ready), won = mine && (PULLED.some((p) => p.key === mine.key) || Object.values(blocks).some((b) => b.who && b.who.id === mine.id)); $("f").hidden = !!here || !nextDay(Date.now()); box.hidden = !here; if (!here || !c) return;
  const a = await noun(c.name), n = current().length, h = el("h2", won ? "It came out." : "It's in."), p = el("p", won ? "We're drawing you at work. It'll be on this page, and on X." : `${n > 1 ? `You're one of ${n}.` : "It's just you so far."} If it comes out at noon, we'll draw you at work.`), g = el("div", null, "btns"), x = el("button", "tell somebody"), t = el("button", "take it back out", "b2");
  x.type = t.type = "button"; x.onclick = () => open("https://x.com/intent/post?text=" + encodeURIComponent(`my card's in the fishbowl. every day at noon they hold a drawing, and the winner gets a drawing.\n\nhttps://officenoun.xyz/fishbowl`), "_blank", "noopener");
  t.onclick = async () => { t.disabled = true; try { await post({ action: "withdraw", to: mine.addr, token: mine.token }); cards = cards.filter((q) => q.id !== mine.id); mine = null; mem.set(null); draw(); } catch { t.textContent = "That didn't work. Try again in a minute."; t.disabled = false; } };
  g.append(x); if (!won) g.append(t); box.innerHTML = card(c, a); box.querySelector("svg").setAttribute("role", "img"); box.querySelector("svg").setAttribute("aria-label", `Your card: ${c.name}, ${c.title}, ${c.line}`); box.append(h, p, g);
}
/* ---- noon ---- */
async function pulled() {
  const box = $("pulled"), kids = []; for (const p of [...PULLED].reverse()) { const c = make(parse(p.key)), a = el("article"), i = document.createElement("img"); i.src = p.art; i.alt = p.alt || ""; i.loading = "lazy"; a.append(i, el("h3", `${c.name}, ${c.title}`), el("p", `${DAYNAME(p.day)}, December ${p.day}.`)); kids.push(a); }
  const l = lastDay(Date.now()), b = blocks[l]; if (l && b && b.who && !PULLED.some((p) => p.day === l)) { const a = el("article"), c = b.who.card; a.innerHTML = card(c, await noun(c.name)); a.append(el("h3", `${c.name}, ${c.title}`), el("p", `Came out ${DAYNAME(l)} at noon. The drawing's being drawn.`)); kids.unshift(a); }
  if (!kids.length) kids.push(el("p", !l ? "Nothing yet. The first card comes out Wednesday, December 23, at noon." : b && b.n === 0 ? "Nothing yet. There weren't any cards in the bowl at noon, except ours." : "Nothing yet.")); box.replaceChildren(...kids);
  if (b && b.hash && b.n) $("sum").textContent = `${DAYNAME(l)}'s block was ${b.level.toLocaleString("en-US")}. Its number was ${b.number.toLocaleString("en-US")}, there ${b.n === 1 ? "was one card" : `were ${b.n} cards`}, and ${b.left ? `${b.left} was left over, so it was card ${b.card}` : "nothing was left over, so it was the last card"}.`;
}
/* the first block after noon, and the card it lands on */
async function noonSum() {
  const l = lastDay(Date.now()); if (!l || blocks[l] || !ready || down) return; try { const r = await fetch(`https://api.tzkt.io/v1/blocks?timestamp.ge=${new Date(noon(l)).toISOString().slice(0, 19)}Z&limit=1&select=level,hash,timestamp`), [b] = await r.json(); if (!b) return; const list = inBowl(cards, noon(l), l), s = await pick(b.hash, list.length); blocks[l] = { ...b, ...s, n: list.length, who: list[s.card - 1] || null }; draw(); } catch { /* try again on the next round */ }
}
async function pull() { try { const r = await fetch(API + "?to=" + encodeURIComponent(ROOM) + "&since=0"); if (!r.ok) throw 0; const j = await r.json(), was = cards.map((c) => c.id).join(); cards = read(j.messages); const first = !ready; ready = true; if (first || down || was !== cards.map((c) => c.id).join()) { down = false; draw(); } } catch { if (!ready || !down) { ready = true; down = true; draw(); } } noonSum(); }

$("fish").innerHTML = FISH; say(); const k = parse(location.hash); if (k && !mine) { $("name").value = k.name; $("title").value = k.title || titleFor(k.name); own = !!k.title; $("line").value = k.line; const r = document.querySelector(`#stocks input[value="${k.stock}"]`); if (r) r.checked = true; say(); }
Promise.all([...document.fonts].map((f) => f.load().catch(() => 0))).then(swatches); draw(); pull(); setInterval(() => { if (!document.hidden) pull(); }, 20000); setInterval(words, 20000);
