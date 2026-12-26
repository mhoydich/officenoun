import { KINDS, COATS, EYES, WALLS, MARKS, RANKS, HOME, ROOM, W, H, make, badge, paint, art, keyOf, parse, read, tooPrivate, clean, jobFor } from "./pets.js";
const $ = (i) => document.getElementById(i), D = window.OfficeStaffData, API = "https://pointcast.xyz/api/loom", OURS = ["spithas.chews%20legs.0-6-2-2-1-d-9", "gerald.quacks%20at%20the%20door.3-0-0-3-3-0-1", "sushi.forgets%20why%20he%27s%20here.4-0-0-0-4-0-0", "dave.steals%20the%20good%20pens.9-0-0-1-2-0-5"];
const draw = (p) => badge(p, art(paint(D, p))), el = (t, s) => { const e = document.createElement(t); if (s != null) e.textContent = s; return e; };
/* the token is the only way to take a post down, so it's kept in memory too if the browser won't save it */
let held = null, kept = true;
const mem = { get() { if (held) return held; try { const v = JSON.parse(localStorage.getItem("pets.mine")); held = Array.isArray(v) ? v.filter((m) => m && m.id && m.token) : []; } catch { held = []; } return held; }, set(v) { held = v; try { localStorage.setItem("pets.mine", JSON.stringify(v.slice(-200))); kept = true; } catch { kept = false; } } };
let turn = 0, hung = [], busy = false;
const val = (n) => (document.querySelector(`input[name="${n}"]:checked`) || { value: "" }).value;
const now = () => make({ name: $("name").value || $("name").placeholder, does: $("does").value || $("does").placeholder, kind: val("kind"), main: val("main"), second: val("second"), eyes: val("eyes"), wall: val("wall"), marks: [...document.querySelectorAll('input[name="mark"]:checked')].map((i) => i.value), turn });

function radios(box, name, list, look, note) {
  list.forEach(([what, v], i) => { const l = el("label"), r = document.createElement("input"); r.type = "radio"; r.name = name; r.value = v; r.checked = !i; r.setAttribute("aria-label", what); l.append(r); look(l, v, what); $(box).append(l); r.addEventListener("change", () => { say(name, note, list); show(true); }); }); say(name, note, list);
}
const say = (name, note, list) => { const f = list.find((x) => x[1] === val(name)); $(note).textContent = f ? f[0] : ""; };
KINDS.forEach(([k], i) => { const l = el("label"), r = document.createElement("input"); r.type = "radio"; r.name = "kind"; r.value = k; r.checked = !i; r.setAttribute("aria-label", k); l.append(r); $("kinds").append(l); r.addEventListener("change", () => { $("kindnote").textContent = k; show(true); }); }); $("kindnote").textContent = KINDS[0][0];
const dot = (l, v) => { if (v) l.style.background = v[0] === "#" ? v : "#" + v; else l.className = "any"; };
radios("main", "main", COATS, dot, "mainnote"); radios("second", "second", COATS, dot, "secondnote"); radios("eyes", "eyes", EYES, dot, "eyesnote"); radios("walls", "wall", WALLS, dot, "wallnote");
MARKS.forEach(([id, what]) => { const l = el("label", what), r = document.createElement("input"); r.type = "checkbox"; r.name = "mark"; r.value = id; l.append(r); $("marks").append(l); r.addEventListener("change", () => show(true)); });
/* every animal in the list wears the coat you've picked */
function animals() { const p = now(); document.querySelectorAll("#kinds label").forEach((l, i) => { const q = make({ ...p, kind: KINDS[i][0] }), s = l.querySelector("svg"); if (s) s.remove(); l.insertAdjacentHTML("beforeend", `<svg viewBox="1 0 30 30" shape-rendering="crispEdges" aria-hidden="true">${art(paint(D, q))}</svg>`); }); }
function show(swing) {
  const p = now(), b = $("badge"); b.innerHTML = draw(p); $("peek").innerHTML = b.innerHTML; const s = b.querySelector("svg"); s.setAttribute("role", "img"); s.setAttribute("aria-label", `A staff badge. ${p.name}, a ${p.kind}: ${jobFor(p, p.turn)}`); if (swing) { b.classList.remove("swing"); void b.offsetWidth; b.classList.add("swing"); animals(); } $("said").textContent = ""; mine();
}
$("name").addEventListener("input", () => show()); $("does").addEventListener("input", () => show()); $("again").onclick = () => { turn = (turn + 1) % RANKS; show(true); }; $("f").addEventListener("submit", (e) => e.preventDefault());

/* a picture has to carry its own letters */
async function b64(u) { const b = new Uint8Array(await (await fetch(u)).arrayBuffer()); let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); }
async function picture(p) {
  const f = await Promise.all([[700, "../lights/jost-latin-700-normal.woff2"], [500, "../lights/jost-latin-500-normal.woff2"]].map(async ([w, u]) => `@font-face{font-family:Jost;font-weight:${w};src:url(data:font/woff2;base64,${await b64(u)})}`)), im = new Image(), cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(draw(p).replace(">", "><style>" + f.join("") + "</style>")); await im.decode(); for (let i = 0; i < 3; i++) { cv.getContext("2d").drawImage(im, 0, 0, W, H); await new Promise((r) => setTimeout(r, 60)); } return new Promise((r) => cv.toBlob(r, "image/png"));
}
const file = (p) => clean(p.name, 24).replace(/[^\p{L}\p{N} _-]/gu, "") + " badge.png", link = () => HOME + "#" + keyOf(now()), words = (p) => `${p.name} starts tomorrow.\n\n${jobFor(p, p.turn)}.\n\n${link()}`;
function keep(blob, p) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file(p); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); }
$("save").onclick = async () => { const p = now(); $("said").textContent = "One second."; try { keep(await picture(p), p); $("said").textContent = `Saved. ${p.name} starts tomorrow.`; } catch { $("said").textContent = "That didn't work. A screenshot's fine, too."; } };
/* phones can hand the picture straight to X. a computer saves it first, and then it's one paste */
$("x").onclick = async () => {
  const p = now(), phone = matchMedia("(pointer:coarse)").matches; let blob; try { blob = await picture(p); } catch { /* the link still works */ }
  if (blob && phone && navigator.canShare) { const f = new File([blob], file(p), { type: "image/png" }), d = { files: [f], text: words(p) }; if (navigator.canShare(d)) { try { await navigator.share(d); return; } catch (e) { if (e.name === "AbortError") return; } } }
  if (blob) { keep(blob, p); $("said").textContent = "We saved the badge to your device. Drop it into the post."; } open("https://x.com/intent/post?text=" + encodeURIComponent(words(p)), "_blank", "noopener");
};
$("link").onclick = async () => { try { await navigator.clipboard.writeText(link()); $("said").textContent = "Copied."; } catch { $("said").textContent = link(); } };

/* ---- the wall ---- */
async function post(b) { const r = await fetch(API, { method: "POST", signal: AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined, headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).catch(() => { throw new Error("We didn't hear back. It might've worked anyway, so look at the wall before you try again."); }), j = await r.json().catch(() => ({})); if (!r.ok || j.ok === false) throw new Error(j.error === "rate_limited" ? `That's a lot at once. Try again in ${j.retryAfterSec || 60} seconds.` : "It didn't go up. Try again in a minute."); return j; }
const same = (a, b) => a.name.toLowerCase() === b.name.toLowerCase() && a.kind === b.kind, upNow = () => { const p = now(); return mem.get().find((m) => hung.some((h) => h.id === m.id) && same(parse(m.key) || {}, p)); };
function mine() { const m = upNow(); $("hang").textContent = m ? (m.key === keyOf(now()) ? "take it down" : "swap the badge on the wall") : "hang it on the wall"; }
$("hang").onclick = async () => {
  if (busy) return; const p = now(), k = keyOf(p), old = upNow(); if (!$("name").value.trim()) { $("said").textContent = "It needs a name first."; $("name").focus(); return; }
  for (const i of ["name", "does"]) { const bad = tooPrivate($(i).value); if (bad) { $("said").textContent = `That looks like ${bad === "email address" ? "an" : "a"} ${bad}, and anybody can read the wall.`; $(i).focus(); return; } }
  if (!old && hung.some((h) => same(h.pet, p))) { $("said").textContent = `There's already a ${p.kind} called ${p.name}. Add an initial?`; return; }
  busy = true; $("hang").disabled = true;
  try {
    if (old) { await post({ action: "withdraw", to: old.addr, token: old.token }); hung = hung.filter((h) => h.id !== old.id); mem.set(mem.get().filter((m) => m.id !== old.id)); }
    if (old && old.key === k) $("said").textContent = "It's down."; else { const j = await post({ to: ROOM, from: { name: p.name.slice(0, 40), kind: "human" }, kind: "note", body: `${p.name}, a ${p.kind}. ${jobFor(p, p.turn)}.\nhttps://officenoun.xyz/pets/#${k}` }); mem.set([...mem.get(), { id: j.message.id, addr: j.address, token: j.editToken, key: k }]); hung.unshift({ id: j.message.id, at: Date.now(), key: k, pet: p }); $("said").textContent = `${p.name}'s on the wall.` + (kept ? "" : " This browser won't remember it, so take it down before you close the page if you'll want to."); }
    const t = $("said").textContent; wall(); mine(); $("said").textContent = t;
  } catch (e) { wall(); mine(); $("said").textContent = e.message; } busy = false; $("hang").disabled = false;
};
function wall() {
  const kids = [...hung.map((h) => [h.key, h.pet]), ...OURS.map((k) => [k, parse(k)])].slice(0, 200).map(([k, p]) => { const a = el("a"); a.href = "#" + k; a.innerHTML = draw(p); a.setAttribute("aria-label", `${p.name}, a ${p.kind}: ${jobFor(p, p.turn)}`); a.querySelector("svg").setAttribute("aria-hidden", "true"); return a; }); $("staff").replaceChildren(...kids);
  const n = hung.length; $("count").textContent = n ? `${n === 1 ? "One pet has" : n + " pets have"} started so far, not counting ours. Ours are the last four.` : "These four are ours. They were here before we were.";
}
async function pull() { try { const r = await fetch(API + "?to=" + encodeURIComponent(ROOM) + "&since=0"); if (!r.ok) return; const was = hung.map((h) => h.id).join(); hung = read((await r.json()).messages); if (hung.map((h) => h.id).join() !== was) wall(); mine(); } catch { /* the wall can wait */ } }

/* somebody's badge, if the link has one on it */
function load() { const p = parse(location.hash); if (!p) return false; $("name").value = p.name; $("does").value = p.does; turn = p.turn; for (const [n, v] of [["kind", p.kind], ["main", p.main], ["second", p.second], ["eyes", p.eyes], ["wall", p.wall]]) { const r = [...document.querySelectorAll(`input[name="${n}"]`)].find((i) => i.value === v); if (r) r.checked = true; } document.querySelectorAll('input[name="mark"]').forEach((i) => { i.checked = p.marks.includes(i.value); }); $("kindnote").textContent = p.kind; say("main", "mainnote", COATS); say("second", "secondnote", COATS); say("eyes", "eyesnote", EYES); say("wall", "wallnote", WALLS); return true; }
addEventListener("hashchange", () => { if (load()) { show(true); $("badge").scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); } });
/* on a phone the badge is a long way down, so a small one follows you */
new IntersectionObserver(([e]) => { $("peek").hidden = e.isIntersecting || e.boundingClientRect.top < 0; }).observe($("badge"));
load(); show(); animals(); wall(); pull(); setInterval(() => { if (!document.hidden) pull(); }, 30000);
window.PetsDesk = { picture, now };
