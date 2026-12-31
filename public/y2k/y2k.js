/* a basement, a wall and a gap under a door */
import * as D from "./days.js"; import { plan, draw, under, where } from "./wall.js"; import { room, RW, RH } from "./room.js"; import { card, CW, CH } from "./card.js";
import { tidy, kind } from "../returns/rules.js";
const $ = (id) => document.getElementById(id), still = matchMedia("(prefers-reduced-motion:reduce)"), HOME = "https://officenoun.xyz/y2k/", ROOM = "#y2k", API = "https://pointcast.xyz/api/loom";
const HIDE = []; // a message's id goes in here when he shouldn't have to read it
const MOST = 70, last = D.today(), him = new Image();
const iso = (n) => { const t = D.date(n); return `${t.y}-${String(t.m).padStart(2, "0")}-${String(t.d).padStart(2, "0")}`; };
const from = (s) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ""); if (!m) return 0; const n = D.nth(+m[1], +m[2], +m[3]); return n >= 1 && n <= last && iso(n) === s ? n : 0; };
const nice = (n) => { const s = D.said(n); return s[0].toUpperCase() + s.slice(1); };

/* ---- the two rooms ---- */
function scene(canvas, more) {
  const c = canvas.getContext("2d"); let k = 1, w = 0, off = 0, seen = false, timer = 0;
  const size = () => { const r = Math.min(3, devicePixelRatio || 1), css = canvas.clientWidth; k = Math.max(1, Math.floor(css * r / (RW - 6))); while (k > 1 && RH * k / r > innerHeight * .66) k--; w = Math.ceil(css * r / k); canvas.width = w; canvas.height = RH; canvas.style.height = RH * k / r + "px"; off = Math.floor((w - RW) / 2); canvas.px = k / r; canvas.off = off; paint(); };
  const paint = () => { c.setTransform(1, 0, 0, 1, off, 0); room(c, him, { t: still.matches ? 1.2 : performance.now() / 1000, left: Math.max(0, off) + 1, right: Math.max(0, w - RW - off) + 1, ...more() }); };
  const go = () => { clearInterval(timer); if (seen && !document.hidden) { paint(); if (!still.matches) timer = setInterval(paint, 80); } };
  new IntersectionObserver((e) => { seen = e[0].isIntersecting; go(); }).observe(canvas); document.addEventListener("visibilitychange", go); size(); return { size, paint };
}

/* ---- one day ---- */
const came = from(location.hash.slice(1)); let day = came || D.nth(2012, 6, 21); const pic = $("card").getContext("2d");
function choose(n, { typed = false, quiet = false } = {}) {
  day = n; if (!typed) $("day").value = iso(n); card(pic, him, n, last); $("card").setAttribute("aria-label", `${nice(n)}. He wrote: ${D.diary(n)}`); $("told").textContent = ""; if (!quiet) try { history.replaceState(null, "", "#" + iso(n)); } catch { /* fine */ }
}
$("day").max = iso(last);
$("day").addEventListener("input", () => { const n = from($("day").value); if (n) choose(n, { typed: true }); else if ($("day").value && !/^0/.test($("day").value)) $("told").textContent = "He only went down on December 31, 1999. Pick a day after that, up to today."; });
$("keep").addEventListener("click", async () => {
  const b = await new Promise((y) => $("card").toBlob(y, "image/jpeg", .93)), f = new File([b], `basement-${iso(day)}.jpg`, { type: "image/jpeg" });
  if (matchMedia("(pointer:coarse)").matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === "AbortError") return; } }
  const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); $("told").textContent = `Saved. It’s called ${f.name}.`;
});
$("show").addEventListener("click", () => find(day));

/* ---- the wall, a year at a time ---- */
const years = new Map(); let lit = 0, wide = 0;
function build() {
  const w = document.documentElement.clientWidth; if (w === wide) return; wide = w; const r = Math.min(w > 700 ? 2 : 3, devicePixelRatio || 1), big = w > 700;
  for (let y = D.FIRST; y <= D.date(last).y; y++) {
    let it = years.get(y); if (!it) { const c = document.createElement("canvas"); c.setAttribute("role", "img"); it = { c, y, done: false }; c.year = it; years.set(y, it); $("years").append(c); look.observe(c); }
    it.pl = plan(y, last, w, big ? 32 : 27, big ? 29 : 24); it.r = r; it.c.style.height = it.pl.height + "px"; it.c.width = 0; it.drawn = false; const [a, b] = D.span(y, last), notes = D.WALL.filter((x) => x.n >= a && x.n <= b).map((x) => x.text);
    it.c.setAttribute("aria-label", `${y}. ${b - a + 1} mark${b === a ? "" : "s"}. ${notes.join(" ")}`); if (it.near) paint(it);
  }
}
function paint(it, upto) { const { c, pl, r } = it; if (!c.width || !it.drawn) { c.width = Math.round(pl.width * r); c.height = Math.round(pl.height * r); it.drawn = true; } const g = c.getContext("2d"); g.setTransform(r, 0, 0, r, 0, 0); draw(g, pl, { mark: lit, upto }); }
function scratch(it) { /* he catches up while you're looking */
  if (it.done || still.matches) { it.done = true; return paint(it); } it.done = true; const [a, b] = D.span(it.y, last), t0 = performance.now(), long = Math.min(1300, 300 + (b - a) * 3);
  const step = (now) => { const u = Math.min(1, (now - t0) / long); paint(it, a + Math.floor((b - a + 1) * u) - 1 + (u === 1 ? 1 : 0)); if (u < 1 && it.near) requestAnimationFrame(step); else paint(it); }; requestAnimationFrame(step);
}
const look = new IntersectionObserver((all) => { for (const e of all) { const it = e.target.year; it.near = e.isIntersecting; if (it.near) scratch(it); else if (it.drawn && it.c.width) { it.c.width = 0; it.drawn = false; } } }, { rootMargin: "80px" });
function light(n) { if (n === lit) return; const old = lit && years.get(D.date(lit).y); lit = n; if (old?.near) paint(old); const it = n && years.get(D.date(n).y); if (it?.near && it !== old) paint(it); $("bar").hidden = !n; if (n) { $("when").textContent = nice(n); $("what").textContent = D.diary(n); } }
const hit = (e) => { const it = e.target.year; if (!it) return 0; const b = it.c.getBoundingClientRect(); return under(it.pl, e.clientX - b.left, e.clientY - b.top); };
$("years").addEventListener("click", (e) => { const n = hit(e); if (n) light(n); });
$("years").addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; const n = hit(e); if (n) light(n); });
new IntersectionObserver((e) => { if (!e[0].isIntersecting) light(0); }).observe($("years"));
function find(n) { const it = years.get(D.date(n).y), at = where(it.pl, n); light(n); const y = it.c.getBoundingClientRect().top + scrollY + (at?.y || 0) - innerHeight * .42; scrollTo({ top: y, behavior: still.matches ? "auto" : "smooth" }); }
$("make").addEventListener("click", () => { const n = lit; choose(n); $("pick").scrollIntoView({ behavior: still.matches ? "auto" : "smooth" }); });

/* ---- the gap under the door ---- */
const NO = { handle: "That looks like a handle, and anybody can read these.", secret: "That looks like a secret phrase. Please don’t type that anywhere, here included.", email: "That looks like an email address, and anybody can read these.", phone: "That looks like a phone number, and anybody can read these.", coin: "No coins or wallet addresses, please. He’s got enough on.", link: "No links, please. He hasn’t got the internet.", other: "The front desk would rather not send that one down. Is there another way to say it?" };
const refuse = (t) => { const k = kind(t); return k ? NO[k] || NO.other : ""; };
const HEAVY = /\b(kill(ing)?|hurt(ing)?|harm(ing)?) (my ?self|me)\b|\bsuicid|\bend(ing)? (my life|it all)\b|\bwant(ed)? to die\b|\b(my |the )?will to live\b|\breason to live\b|\bdon.?t want to (be here|live|wake up)\b|自殺|自杀|死にたい|不想活/i;
const sends = /(^|\.)officenoun\.xyz$/.test(location.hostname), ID = /^m_[0-9a-z]{4,24}$/; let sheet = -1, hop = 0, up = [];
const say = (t, help) => { const p = $("said"); p.replaceChildren(); if (!help) { p.textContent = t || ""; return; } const a = document.createElement("a"), b = document.createElement("a"); a.href = "tel:988"; a.textContent = "988"; b.href = "https://findahelpline.com"; b.rel = "noopener"; b.target = "_blank"; b.textContent = "somebody near you"; p.append("If that one’s not a joke, please talk to somebody today. In the US you can call or text ", a, ", any time. Anywhere else, there’s ", b, "."); };
function read(messages) {
  const out = [], seen = new Set(); for (const m of messages || []) { if (!m || !ID.test(m.id) || HIDE.includes(m.id) || m.parent || m.hidden) continue; const w = tidy((/^tell him: (.*)$/m.exec(String(m.body || "")) || [])[1] || ""); if (!w || w.length > MOST || refuse(w) || HEAVY.test(w)) continue; const k = w.toLowerCase(); if (seen.has(k)) continue; seen.add(k); out.push({ id: m.id, w }); } return out;
}
function list() { $("told-him").hidden = !up.length; $("notes").replaceChildren(...up.slice(0, 60).map(({ w }) => { const li = document.createElement("li"), a = document.createElement("span"), b = document.createElement("span"); a.className = "paper"; a.textContent = w; b.className = "back"; b.textContent = `“${D.huh(w)}”`; li.append(a, b); return li; })); }
async function fetchUp() { try { const r = await fetch(`${API}?to=${encodeURIComponent(ROOM)}&limit=100`, { signal: AbortSignal.timeout(9000) }), j = await r.json(); up = read((j.messages || []).slice().sort((a, b) => (b.seq || 0) - (a.seq || 0))); list(); } catch { /* nobody's written, as far as he knows */ } }
function talk(text) { const p = $("huh"), c = $("room"), px = c.px; p.textContent = text; p.hidden = false; p.style.left = Math.max(112, Math.min(c.clientWidth - 112, (142 + c.off) * px)) + "px"; p.style.top = (118 - 14 - 32) * px - 6 + "px"; }
function deliver(w) {
  $("stage").scrollIntoView({ block: "center", behavior: still.matches ? "auto" : "smooth" }); $("huh").hidden = true; if (still.matches) { sheet = 1; rooms[1].paint(); return talk(D.huh(w)); }
  const t0 = performance.now() + 500, step = (now) => { const t = (now - t0) / 1000; sheet = t < 0 ? -1 : Math.min(1, t / 1.3); hop = t > 1.5 && t < 1.9 ? (t - 1.5) / .4 : 0; if (t < 2.1) requestAnimationFrame(step); else talk(D.huh(w)); }; requestAnimationFrame(step);
}
$("slip").addEventListener("submit", async (e) => {
  e.preventDefault(); const w = tidy($("note").value).slice(0, MOST), b = $("slip").querySelector("button"); if (!w) { say("Write something first. He’s got all day."); return $("note").focus(); }
  if (HEAVY.test(w)) return say("", true); const no = refuse(w); if (no) return say(no); document.activeElement?.blur?.(); b.disabled = true; say("");
  try {
    let id = "m_here" + up.length; if (sends) { const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "append", to: ROOM, from: { name: "somebody on the stairs", kind: "human" }, kind: "note", body: `tell him: ${w}\n${HOME}` }), signal: AbortSignal.timeout(12000) }), j = await r.json().catch(() => ({})); if (!r.ok || j.ok === false) throw new Error(j.error || r.status); id = j.message?.id || id; }
    up = [{ id, w }, ...up.filter((x) => x.w.toLowerCase() !== w.toLowerCase())]; list(); $("note").value = ""; deliver(w); say("It went under.");
  } catch { say("It got stuck. Give it a minute and try again."); } b.disabled = false;
});

let rooms = []; const clock = () => { const d = new Date(); return { hour: d.getHours(), minute: d.getMinutes() }; };
him.onload = async () => {
  await Promise.all([document.fonts.load("700 45px Jost"), document.fonts.load("500 40px Jost")]).catch(() => {});
  rooms = [scene($("then"), () => ({ then: true })), scene($("room"), () => ({ then: false, sheet, hop, ...clock() }))]; choose(day, { quiet: true }); build(); $("count").textContent = `It’s day ${D.group(last)}.`; fetchUp(); if (came) $("pick").scrollIntoView();
  let t = 0; addEventListener("resize", () => { clearTimeout(t); t = setTimeout(() => { rooms.forEach((r) => r.size()); build(); }, 160); }); addEventListener("hashchange", () => { const n = from(location.hash.slice(1)); if (n && n !== day) choose(n); });
};
him.src = "him.png";
