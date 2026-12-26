import { HOUSE, FILMED, ROOM, MAX, clean, tooPrivate, coiny, link, host, make, words, read, panels, storyboard } from "./commercials.js";
const $ = (i) => document.getElementById(i), D = window.OfficeStaffData, API = "https://pointcast.xyz/api/loom", el = (t, s, c) => { const e = document.createElement(t); if (s != null) e.textContent = s; if (c) e.className = c; return e; };
/* the token is the only way to take a post down, so it's kept in memory too if the browser won't save it */
let held = null, kept = true;
const box = { get() { if (held) return held; try { const v = JSON.parse(localStorage.getItem("commercials.mine")); held = Array.isArray(v) ? v.filter((m) => m && m.id && m.token) : []; } catch { held = []; } return held; }, set(v) { held = v; try { localStorage.setItem("commercials.mine", JSON.stringify(v.slice(-200))); kept = true; } catch { kept = false; } } };
let wall = [], busy = false;
const ids = ["what", "does", "link", "who"], form = () => Object.fromEntries(ids.map((i) => [i, $(i).value]));
/* until you type, the preview's about the stapler */
function preview() {
  const f = form(), empty = !ids.some((i) => f[i].trim()), a = empty ? HOUSE[0] : f;
  $("board").innerHTML = storyboard(D, a); $("whose").textContent = empty ? "here's the stapler's. type and it becomes yours." : "yours, so far.";
}
$("f").addEventListener("input", () => { $("told").textContent = ""; preview(); });

function card(a, mine) {
  const li = el("li", null, "ad"), head = el("div", null, "head"), ol = el("ol", null, "board"), foot = el("p", null, "by");
  head.append(el("h3", a.what)); if (a.ours) head.append(el("b", "ours", "tag"));
  ol.innerHTML = storyboard(D, a);
  if (a.link) { const l = el("a", host(a.link)); l.href = link(a.link); l.rel = "nofollow noopener ugc"; foot.append(l, document.createTextNode(" · ")); }
  foot.append(document.createTextNode(`thank you, ${a.who}.`));
  li.append(head, el("p", a.does, "does"), ol, foot); if (a.note) li.append(el("p", a.note, "note"));
  if (mine) { const b = el("button", "take it down", "b2"); b.type = "button"; b.onclick = async () => { b.disabled = true; try { await post({ action: "withdraw", to: mine.addr, token: mine.token }); box.set(box.get().filter((x) => x.id !== mine.id)); wall = wall.filter((x) => x.id !== mine.id); pin(); $("gone").textContent = "it's down."; } catch (e) { $("gone").textContent = e.message; b.disabled = false; } }; li.append(b); }
  return li;
}
/* the finished ones: a film, a button for each language, and the words */
function film(a) {
  const li = el("li", null, "film"), v = el("video"), say = el("details"), ol = el("ol"), pickers = el("div", null, "langs"), foot = el("p", null, "by"), l = el("a", host(a.link)); l.href = link(a.link); l.rel = "nofollow noopener ugc";
  v.controls = true; v.playsInline = true; v.preload = "none"; v.width = 1280; v.height = 720; v.setAttribute("aria-label", `a thirty second commercial for ${a.what}`);
  const show = (f, play) => { v.src = f.src; v.poster = f.poster; v.lang = ol.lang = f.lang; ol.replaceChildren(...f.words.map((w) => el("li", w))); for (const b of pickers.children) b.setAttribute("aria-pressed", String(b.dataset.lang === f.lang)); if (play) v.play().catch(() => {}); };
  for (const f of a.films) { const b = el("button", f.name, "b2"); b.type = "button"; b.lang = b.dataset.lang = f.lang; b.onclick = () => show(f, true); pickers.append(b); }
  show(a.films.find((f) => (navigator.language || "").toLowerCase().startsWith(f.lang)) || a.films[0]);
  say.append(el("summary", "the words"), ol); foot.append(l, document.createTextNode(` · made by ${a.who}. filmed ${a.on}.`));
  li.append(el("h3", a.what), v, pickers, foot, say); return li;
}
function pin() {
  const mine = box.get();
  $("wall").replaceChildren(...wall.slice(0, 24).map((a) => card(a, mine.find((m) => m.id === a.id))), ...HOUSE.map((a) => card({ ...a, ours: true })));
  $("count").textContent = wall.length ? "newest first. ours are at the bottom." : "nobody's sent one yet. these three are ours.";
}

async function post(b) { const r = await fetch(API, { method: "POST", signal: AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined, headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).catch(() => { throw new Error("we didn't hear back. it might've worked anyway, so look at the wall before you try again."); }), j = await r.json().catch(() => ({})); if (!r.ok || j.ok === false) throw new Error(j.error === "rate_limited" ? `that's a lot at once. try again in ${Number(j.retryAfterSec) || 60} seconds.` : "it didn't go. try again in a minute."); return j; }
const no = (id, t) => { $("told").textContent = t; $(id).focus(); };
$("f").addEventListener("submit", async (e) => {
  e.preventDefault(); if (busy) return; const f = form(), a = make(f);
  if (a.what.length < 2) return no("what", "what did you make?");
  if (a.does.length < 2) return no("does", "what does it do? one sentence.");
  if (!a.who) return no("who", "who made it? a name or an @handle is fine.");
  if (f.link.trim() && !a.link) return no("link", "that link doesn't look right. it should start with https, or be left empty.");
  if (coiny(f.what, f.does, f.link, f.who)) return no("what", "we don't do commercials for coins or tokens. nothing personal. if you made something else, we'd love to hear it.");
  for (const i of ["what", "does", "who"]) { const bad = tooPrivate(f[i]); if (bad) return no(i, `that looks like ${bad === "email address" ? "an" : "a"} ${bad}, and anybody can read this wall.`); }
  if (/https?:|www\./i.test(a.what + " " + a.does)) return no(/https?:|www\./i.test(a.does) ? "does" : "what", "the link goes in the link box.");
  if (wall.some((w) => (w.what + "\n" + w.does).toLowerCase() === (a.what + "\n" + a.does).toLowerCase())) return no("what", "that one's already on the wall.");
  if ($("fax").value) { $("told").textContent = "it's in. we'll get to it."; return; }
  busy = true; $("send").disabled = true; $("told").textContent = "sending.";
  try { const j = await post({ to: ROOM, from: { name: "a visitor", kind: "human" }, kind: "note", body: words(a) }); box.set([...box.get(), { id: j.message.id, addr: j.address, token: j.editToken }]); wall.unshift({ id: j.message.id, ...a }); for (const i of ids) $(i).value = ""; preview(); pin(); $("told").textContent = "it's on the wall. we'll get to it." + (kept ? "" : " this browser won't remember it, so take it down before you close the page if you'll want to."); } catch (x) { $("told").textContent = x.message; } busy = false; $("send").disabled = false;
});
for (const i of ids) $(i).maxLength = MAX[i];
async function pull() { try { const r = await fetch(API + "?to=" + encodeURIComponent(ROOM) + "&since=0"); if (!r.ok) return; const next = read((await r.json()).messages); if (next.map((x) => x.id).join() !== wall.map((x) => x.id).join()) { wall = next; pin(); } } catch { /* the wall can wait */ } }
$("reel").append(...FILMED.map(film)); preview(); pin(); pull(); setInterval(() => { if (!document.hidden) pull(); }, 60000);
