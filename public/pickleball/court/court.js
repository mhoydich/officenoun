/* The court: one phone runs it. Nothing leaves the phone unless somebody shares the picture at the end. CC0. */
import { COURTS, SIDES, anybody, code, decode, noun, paddle, whoIs } from "../player.js";
import { tidy, BOARD, ROOM } from "/poach/cards.js";
import { HEADS } from "../parts.js";
import { QUESTIONS } from "./questions.js";
import { awards, back, begin, clock, finish, lineup, over, point, start, table, winner } from "./night.js";
const $ = (id) => document.getElementById(id), KEY = "pickleball-court", VIEWS = ["setup", "play", "after", "next", "awards"], calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const pic = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }, button = (text, cls) => { const b = el("button", cls, text); b.type = "button"; return b; };
let parts = null, s = null, crew = [], line = null, asked = [], chosen = { right: null, crown: null }, view = "setup", lock = null, sound = null, loud = false;
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ s, crew, asked, view, line, where: $("where").value, until: $("until").value })); } catch { /* it still works until you close it */ } };
const P = (id) => s.people.find((p) => p.id === id), names = (ids) => { const l = ids.map((i) => P(i).name); return l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} and ${l.at(-1)}`; };

/* a crown that sits on any head. it finds the top of the head and goes there */
const CROWN = ["y...y...y", "yy.yyy.yy", "yyyyyyyyy", "yryytyyry", "ddddddddd"], GOLD = { y: "#ffd23c", d: "#c8951a", r: "#f3322c", t: "#2bb8aa" };
export function crowned(src) {
  const c = el("canvas"); c.width = 32; c.height = 38; const g = c.getContext("2d"), d = src.getContext("2d").getImageData(0, 0, 32, 32).data; g.drawImage(src, 0, 6); let top = 31, sum = 0, n = 0;
  for (let y = 0; y < 32 && top === 31; y++) { let run = 0; for (let x = 0; x < 32; x++) if (d[(y * 32 + x) * 4 + 3]) run++; if (run >= 4) top = y; } for (let y = top; y < top + 3; y++) for (let x = 0; x < 32; x++) if (d[(y * 32 + x) * 4 + 3]) { sum += x; n++; }
  const cx = Math.max(0, Math.min(23, Math.round(sum / (n || 1)) - 4)), cy = Math.max(0, top + 6 - 4); CROWN.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== ".") { g.fillStyle = GOLD[ch]; g.fillRect(cx + x, cy + y, 1, 1); } })); return c;
}
function face(p, crown = false, cls = "") { const c = el("canvas", `face ${cls}`.trim()), q = decode(p.noun) ?? anybody(); c.width = 32; c.height = 38; c.style.setProperty("--c", COURTS[q.court][2]); if (parts) { const n = noun(parts, q); c.getContext("2d").drawImage(crown ? crowned(n) : n, 0, crown ? 0 : 6); } c.setAttribute("aria-hidden", "true"); return c; }

function go(v) {
  view = v; for (const k of VIEWS) $(k).hidden = k !== v; document.body.className = v; ({ setup, play, after, next, awards: night })[v](); keep(); scrollTo(0, 0);
  if (v === "play") navigator.wakeLock?.request("screen").then((l) => { lock = l; }).catch(() => {}); else { lock?.release?.().catch(() => {}); lock = null; }
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && view === "play") navigator.wakeLock?.request("screen").then((l) => { lock = l; }).catch(() => {}); });

/* sound */
function hear() { if (!sound) try { sound = new (window.AudioContext || window.webkitAudioContext)(); } catch { /* quiet, then */ } sound?.resume?.(); }
function note(f, at, len, vol, type = "triangle", to = f) { if (!sound) return; const n = sound.currentTime + at, o = sound.createOscillator(), v = sound.createGain(); o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(to, n + len); v.gain.setValueAtTime(vol, n); v.gain.exponentialRampToValueAtTime(0.001, n + len); o.connect(v).connect(sound.destination); o.start(n); o.stop(n + len + 0.02); }
const pop = () => note(1250, 0, 0.08, 0.5, "triangle", 780), hooray = () => [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.11, i === 3 ? 0.6 : 0.16, 0.22));
const say = (t) => { if (!loud || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.rate = 1.05; speechSynthesis.speak(u); };

/* who's playing */
const plain = () => { let q; do q = anybody(); while (/crown/i.test(HEADS[q.head])); return q; }; /* one of the heads is a crown, and that would only confuse things */
function newcomer(name, p) { const q = p ?? { ...plain(), side: 2 }; return { name, noun: code(q), side: q.side }; }
function row(p, { face: onFace, side: onSide, drop }) {
  const li = el("li"), f = button(undefined, "pic"), sd = button(SIDES[p.side].replace(" side", ""), "side"), x = button("×", "x"); f.append(face(p)); f.setAttribute("aria-label", `Give ${p.name} a different head`); f.addEventListener("click", onFace); sd.setAttribute("aria-label", `${p.name} plays ${SIDES[p.side].toLowerCase()}. Change it.`); sd.addEventListener("click", onSide); x.setAttribute("aria-label", `Take ${p.name} off`); x.addEventListener("click", drop); li.append(f, el("b", "", p.name), sd, x); return li;
}
function setup() {
  $("crew").replaceChildren(...crew.map((p, i) => row(p, { face: () => { const q = decode(p.noun); crew[i] = { ...p, noun: code({ ...plain(), side: p.side, known: q?.known ?? 0 }) }; setup(); keep(); }, side: () => { const n = (p.side + 1) % 3; crew[i] = { ...p, side: n, noun: code({ ...decode(p.noun), side: n }) }; setup(); keep(); }, drop: () => { crew.splice(i, 1); setup(); keep(); } })));
  $("hint").hidden = !crew.length; $("go").disabled = crew.length < 2; $("go").textContent = crew.length < 2 ? "Start" : crew.length < 4 ? "Start, singles" : `Start with ${crew.length}`;
}
const addTo = (list, raw) => { const n = tidy(raw).slice(0, 14).trim(); if (!n || list.length >= 16) return null; let name = n, i = 2; while (list.some((p) => p.name.toLowerCase() === name.toLowerCase())) name = `${n.slice(0, 12)} ${i++}`; return name; };
$("add").addEventListener("submit", (e) => { e.preventDefault(); const list = $("name").value.split(","); for (const raw of list) { const n = addTo(crew, raw); if (n) crew.push(newcomer(n)); } $("name").value = ""; $("name").focus(); setup(); keep(); });
$("bring").addEventListener("click", async () => {
  $("bring").disabled = true; $("brought").textContent = "Having a look."; try { const r = await fetch(`${BOARD}?to=${encodeURIComponent(ROOM)}&limit=200`, { signal: AbortSignal.timeout?.(8000) }), by = new Map(); for (const m of (await r.json()).messages ?? []) { const p = whoIs(m?.body), n = tidy(m?.from?.name); if (p && n && Date.now() - Date.parse(m.at) < 12 * 3600e3) by.set(n.toLowerCase(), { name: n, p }); }
    let n = 0; for (const w of by.values()) if (!crew.some((c) => c.name.toLowerCase() === w.name.toLowerCase()) && crew.length < 16) { crew.push(newcomer(w.name, w.p)); n++; } $("brought").textContent = n ? `${n} came in. Take off anybody who isn’t here.` : "Nobody new’s gone up on the wall today."; setup(); keep(); } catch { $("brought").textContent = "There’s no signal for that. Type the names in instead."; } $("bring").disabled = false;
});
function until() { const v = $("until").value; if (!/^\d\d:\d\d$/.test(v)) return 0; const d = new Date(), [h, m] = v.split(":").map(Number); d.setHours(h, m, 0, 0); if (d.getTime() < Date.now() - 3600e3) d.setDate(d.getDate() + 1); return d.getTime(); }
$("go").addEventListener("click", () => { hear(); s = start(crew, { end: until(), where: tidy($("where").value).slice(0, 24), now: Date.now() }); asked = []; line = null; go("next"); });

/* up next */
const left = () => { const c = clock(s, Date.now()); if (c.left === null) return ""; const m = Math.ceil(c.left / 60e3); if (m <= 0) return "Time’s up"; return `${m >= 60 ? `${Math.floor(m / 60)} hr ${m % 60}` : m} min left${c.games > 1 ? `, about ${c.games} games` : c.games === 1 ? ", about one game" : ", last one"}`; };
const team = (ids) => { const d = el("div", "team"); for (const i of ids) { const w = el("span"); w.append(face(P(i), s.crown === i), P(i).name); d.append(w); } return d; };
function next() {
  line ??= lineup(s); $("left2").textContent = left(); if (!line) { $("line").replaceChildren(el("p", "", "You need two people to play.")); $("sits").textContent = ""; $("start").disabled = true; return; } $("start").disabled = false;
  const a = team(line.teams[0]), b = team(line.teams[1]); a.classList.add("a"); b.classList.add("b"); $("line").replaceChildren(a, b); $("sits").textContent = line.sat.length ? `${names(line.sat)} ${line.sat.length === 1 ? "sits" : "sit"} this one out.` : "Everybody’s on.";
  $("board").hidden = !s.games.length; $("table").replaceChildren(...table(s).map((p) => { const li = el("li"); li.append(face(p, s.crown === p.id), el("b", "", p.name), el("span", "", `${p.crowns} ${p.crowns === 1 ? "crown" : "crowns"}, ${p.wins} of ${p.games}`)); return li; }));
}
$("mix").addEventListener("click", () => { line = lineup(s, Math.random, line ? JSON.stringify(line.teams) : ""); next(); keep(); });
$("start").addEventListener("click", () => { hear(); const fresh = QUESTIONS.map((_, i) => i).filter((i) => !asked.includes(i)); if (!fresh.length) { asked = []; fresh.push(...QUESTIONS.keys()); } const want = asked.length % 3 === 1, pool = fresh.filter((i) => Boolean(QUESTIONS[i][1]) !== want), q = (pool.length ? pool : fresh)[Math.floor(Math.random() * (pool.length || fresh.length))]; asked.push(q); s = begin(s, line, q, Date.now()); line = null; go("play"); });
$("people").addEventListener("click", () => { crowd(); $("crowd").showModal(); });
function crowd() { $("who2").replaceChildren(...s.people.map((p) => { const li = el("li"), b = button(p.gone ? "Gone" : "Here", p.gone ? "side out" : "side"); b.setAttribute("aria-pressed", String(!p.gone)); b.addEventListener("click", () => { s = { ...s, people: s.people.map((q) => (q.id === p.id ? { ...q, gone: !q.gone } : q)) }; crowd(); }); li.append(face(p), el("b", "", p.name), b); return li; })); }
$("add2").addEventListener("submit", (e) => { e.preventDefault(); const n = addTo(s.people, $("name2").value); if (n) s = { ...s, people: [...s.people, { id: s.people.length, ...newcomer(n), gone: false }] }; $("name2").value = ""; crowd(); });
$("ok").addEventListener("click", () => $("crowd").close()); $("crowd").addEventListener("close", () => { line = null; next(); keep(); });

/* playing */
const halves = [document.querySelector(".half.a"), document.querySelector(".half.b")];
function play() {
  if (!s?.live) { go(s ? "next" : "setup"); return; } $("gno").textContent = `Game ${s.games.length + 1}`; $("left").textContent = left(); $("q").textContent = QUESTIONS[s.live.q][0]; $("done").hidden = true; $("loud").setAttribute("aria-pressed", String(loud));
  halves.forEach((h, k) => { h.querySelector(".who").replaceChildren(...s.live.teams[k].map((i) => { const w = el("span"); w.append(face(P(i), s.crown === i), P(i).name); return w; })); h.setAttribute("aria-label", `A point for ${names(s.live.teams[k])}`); }); score();
}
function score() { halves.forEach((h, k) => { h.querySelector(".num").textContent = s.live.score[k]; }); $("undo").disabled = !s.live.log.length; $("stop").disabled = winner(s.live.score) === null; if (over(s)) ended(); }
function ended() { const w = winner(s.live.score); $("won").textContent = `${names(s.live.teams[w])}, ${s.live.score[w]}–${s.live.score[1 - w]}.`; $("done").hidden = false; $("toafter").focus({ preventScroll: true }); }
halves.forEach((h, k) => h.addEventListener("click", () => { if (over(s) || !$("done").hidden) return; hear(); s = point(s, k); pop(); const n = h.querySelector(".num"); n.classList.remove("hit"); void n.offsetWidth; n.classList.add("hit"); score(); keep(); const [a, b] = s.live.score, hi = Math.max(a, b), gp = hi >= 10 && Math.abs(a - b) >= 1 && !over(s); say(over(s) ? `Game. ${names(s.live.teams[winner(s.live.score)])}.` : `${k ? b : a}, ${k ? a : b}.${gp ? " Game point." : ""}`); if (over(s)) hooray(); }));
const undo = () => { s = back(s); $("done").hidden = true; score(); keep(); }; $("undo").addEventListener("click", undo); $("notyet").addEventListener("click", () => { if (over(s)) undo(); else $("done").hidden = true; });
$("stop").addEventListener("click", ended); $("loud").addEventListener("click", () => { loud = !loud; $("loud").setAttribute("aria-pressed", String(loud)); say("Okay. I’ll call it."); }); $("toafter").addEventListener("click", () => { chosen = { right: null, crown: null }; go("after"); });

/* after: the question, and the crown */
function after() {
  if (!s?.live) { go(s ? "next" : "setup"); return; } const g = s.live, w = winner(g.score), W = g.teams[w], L = g.teams[1 - w], [q, a, rule] = QUESTIONS[g.q]; $("result").textContent = `${names(W)}, ${g.score[w]}–${g.score[1 - w]}`;
  $("whose").textContent = a ? `${names(L)}, this one’s yours.` : "There’s no right answer. Settle it at the net."; $("q2").textContent = q; $("tell").hidden = !a; $("answer").hidden = true; $("marks").hidden = true; $("answer").textContent = a ? `${a} (Rule ${rule}, 2027)` : "";
  $("crownq").textContent = W.length > 1 ? `${names(L)}, who gets the crown?` : `The crown’s ${P(W[0]).name}’s.`; $("crowned").textContent = ""; $("tonext").disabled = true; $("nobody").hidden = W.length < 2;
  $("pick").replaceChildren(...W.map((i) => { const b = button(undefined, "one"); b.append(face(P(i)), P(i).name); b.addEventListener("click", () => give(i, b)); return b; })); if (W.length === 1) give(W[0], $("pick").firstChild, true);
}
function give(i, b, quiet) { chosen.crown = i; [...$("pick").children].forEach((x) => { x.classList.toggle("on", x === b); const k = s.live.teams[winner(s.live.score)][[...$("pick").children].indexOf(x)]; x.replaceChildren(face(P(k), x === b, x === b && !calm ? "drop" : ""), P(k).name); }); $("crowned").textContent = `${P(i).name} wears it until the next one.`; $("tonext").disabled = false; if (!quiet) { hear(); hooray(); } }
$("tell").addEventListener("click", () => { $("answer").hidden = false; $("tell").hidden = true; $("marks").hidden = false; });
for (const [id, v] of [["yes", true], ["no", false]]) $(id).addEventListener("click", () => { chosen.right = v; $("yes").setAttribute("aria-pressed", String(v)); $("no").setAttribute("aria-pressed", String(!v)); });
const done = () => { s = finish(s, { ...chosen, now: Date.now() }); line = null; $("yes").removeAttribute("aria-pressed"); $("no").removeAttribute("aria-pressed"); go("next"); }; $("tonext").addEventListener("click", done); $("nobody").addEventListener("click", () => { chosen.crown = null; done(); });

/* the awards, as one picture */
const F = (z) => `800 ${z}px 'Barlow Condensed',sans-serif`, B = (z, w = 600) => `${w} ${z}px Barlow,sans-serif`;
async function night() {
  const a = awards(s), c = $("poster"), g = c.getContext("2d"), top = a[0], rest = a.slice(1), rh = Math.max(104, Math.min(150, 960 / Math.max(1, rest.length))), H = 838 + rest.length * rh + 104; c.height = H; const q = decode(top.noun), back_ = await pic(`../court-${q.court}.webp`).catch(() => null);
  g.fillStyle = "#f4efe3"; g.fillRect(0, 0, 1080, H); if (back_) g.drawImage(back_, 0, 60, 1080, 700, 0, 0, 1080, 700); else { g.fillStyle = COURTS[q.court][2]; g.fillRect(0, 0, 1080, 700); }
  let z = 420; const word = top.name.toUpperCase(); do { g.font = F(z); z -= 4; } while (g.measureText(word).width > 1000 && z > 90); g.fillStyle = COURTS[q.court][1] ? "#16231f" : "#f4efe3"; g.textAlign = "center"; g.fillText(word, 540, Math.max(150, 40 + z * 0.74)); g.textAlign = "left"; g.imageSmoothingEnabled = false;
  const n = crowned(noun(parts, q)), paper = el("canvas"); paper.width = 32; paper.height = 38; const pg = paper.getContext("2d"); pg.drawImage(n, 0, 0); pg.globalCompositeOperation = "source-in"; pg.fillStyle = "#f4efe3"; pg.fillRect(0, 0, 32, 38); const u = 15, x0 = 540 - 16 * u - 10, y0 = 700 - 38 * u; for (let i = 0; i < 16; i++) g.drawImage(paper, x0 + Math.cos((i / 8) * Math.PI) * 7, y0 + Math.sin((i / 8) * Math.PI) * 7, 32 * u, 38 * u); g.drawImage(n, x0, y0, 32 * u, 38 * u); const pad = paddle(q.paddle); g.drawImage(pad, x0 + 23 * u, 700 - 18 * u, pad.width * u, pad.height * u);
  g.fillStyle = "#f4efe3"; g.fillRect(0, 700, 1080, H - 700); g.fillStyle = "#16231f"; g.font = F(64); g.fillText(`${top.title}.`, 48, 772); g.font = B(30, 500); g.fillStyle = "#586661"; g.fillText(`${top.why}.`, 48, 812);
  rest.forEach((p, i) => { const y = 838 + i * rh, sz = rh - 20; g.fillStyle = "#d5cdbb"; g.fillRect(48, y, 984, 2); const pq = decode(p.noun); g.fillStyle = COURTS[pq.court][2]; g.fillRect(48, y + 11, sz, sz); g.drawImage(noun(parts, pq), 48, y + 11, sz, sz); g.fillStyle = "#16231f"; g.font = F(Math.min(62, rh * 0.48)); g.fillText(p.name, 48 + sz + 24, y + rh * 0.5); const nw = g.measureText(p.name).width; g.font = B(Math.min(32, rh * 0.25)); g.fillText(p.title, 48 + sz + 24, y + rh * 0.82); g.fillStyle = "#586661"; g.font = B(Math.min(27, rh * 0.22), 500); g.textAlign = "right"; if (nw < 420) g.fillText(p.why, 1032, y + rh * 0.48); g.textAlign = "left"; });
  const d = new Date(s.began).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }); g.fillStyle = "#16231f"; g.fillRect(0, H - 84, 1080, 84); g.fillStyle = "#f4efe3"; g.font = B(29); g.fillText(`${s.where ? `${s.where}, ` : ""}${d}. ${s.games.length} ${s.games.length === 1 ? "game" : "games"}.`, 48, H - 32); g.textAlign = "right"; g.font = B(27, 500); g.fillText("officenoun.xyz/pickleball", 1032, H - 32); g.textAlign = "left"; g.imageSmoothingEnabled = true;
  c.setAttribute("aria-label", a.map((p) => `${p.name}: ${p.title}, ${p.why}.`).join(" ")); hooray();
}
$("end").addEventListener("click", () => { hear(); go("awards"); }); $("more").addEventListener("click", () => go("next"));
let sure = 0; $("wipe").addEventListener("click", () => { if (Date.now() - sure > 4000) { sure = Date.now(); $("wipe").textContent = "Tap again to wipe this one"; setTimeout(() => { $("wipe").textContent = "Start a new night"; }, 4000); return; } crew = s.people.filter((p) => !p.gone).map(({ name, noun: n, side }) => ({ name, noun: n, side })); s = null; line = null; asked = []; go("setup"); });
$("save").addEventListener("click", async () => {
  const blob = await new Promise((ok) => $("poster").toBlob(ok, "image/jpeg", 0.92)), f = new File([blob], "the-night.jpg", { type: "image/jpeg" }); if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); $("told").textContent = "There you go."; return; } catch (e) { if (e.name === "AbortError") return; } }
  if (/iPhone|iPad|Android/i.test(navigator.userAgent)) { $("told").textContent = "Take a screenshot of it. This browser won’t share pictures."; return; } const a = el("a"); a.href = URL.createObjectURL(blob); a.download = f.name; a.click(); $("told").textContent = "It’s in your downloads.";
});

setInterval(() => { if (s && !document.hidden) { if (view === "play") $("left").textContent = left(); if (view === "next") $("left2").textContent = left(); } }, 10000);
try { const k = JSON.parse(localStorage.getItem(KEY) || "null"); if (k) { ({ s, line } = k); crew = (k.crew ?? []).filter((p) => decode(p.noun)); asked = k.asked ?? []; $("where").value = k.where ?? ""; $("until").value = k.until ?? ""; view = VIEWS.includes(k.view) ? k.view : "setup"; } } catch { /* start fresh */ }
if (!$("until").value) { const h = (new Date().getHours() + 2) % 24; $("until").value = `${String(h).padStart(2, "0")}:00`; } if (!s) view = "setup";
Promise.all([pic("../parts.webp"), document.fonts.load("800 90px 'Barlow Condensed'", "A"), document.fonts.load("600 30px Barlow", "A")]).then(([i]) => { parts = i; go(view); });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("../sw.js").catch(() => {});
