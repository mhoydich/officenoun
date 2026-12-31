/* put a meeting in your calendar that nobody's coming to */
import { MEETINGS, REST, DAYS, tidy, meeting, restFor, link, open, span, credit, google, ics, post } from "./meetings.js";
import { CREW } from "../last-meeting/agenda.js";
import { grid } from "../returns/art.js";
const $ = (id) => document.getElementById(id), still = matchMedia("(prefers-reduced-motion:reduce)"), el = (t, text, at = {}) => { const e = document.createElement(t); if (text) e.textContent = text; for (const [k, v] of Object.entries(at)) e.setAttribute(k, v); return e; };
const q = open(location.hash); let o = q || tidy({ m: MEETINGS[Math.floor(Math.random() * MEETINGS.length)].id, day: 4, at: "15:00", weekly: false }), turn = 0, was = "", timers = [], seen = [];
const later = (f, ms) => timers.push(setTimeout(f, still.matches ? 0 : ms)), rest = () => restFor(o, turn);

/* a rubber stamp */
let A = null; function thunk() { try { A ||= new (window.AudioContext || window.webkitAudioContext)(); if (A.state !== "running") A.resume(); const t = A.currentTime + .01, g = A.createGain(), s = A.createOscillator(), n = A.createBufferSource(), b = A.createBuffer(1, A.sampleRate * .12, A.sampleRate), d = b.getChannelData(0), f = A.createBiquadFilter(), h = A.createGain(); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / d.length * 9); s.frequency.setValueAtTime(170, t); s.frequency.exponentialRampToValueAtTime(58, t + .14); g.gain.setValueAtTime(.9, t); g.gain.exponentialRampToValueAtTime(.001, t + .2); s.connect(g); g.connect(A.destination); s.start(t); s.stop(t + .22); n.buffer = b; f.type = "lowpass"; f.frequency.value = 1900; h.gain.value = .5; n.connect(f); f.connect(h); h.connect(A.destination); n.start(t); } catch { /* it still stamps */ } }

function face(k) { const c = el("canvas", "", { width: 32, height: 32, "aria-hidden": "true" }), g = c.getContext("2d"); grid(CREW[k].noun).forEach((r, y) => r.forEach((v, x) => { if (v) { g.fillStyle = v; g.fillRect(x, y, 1, 1); } })); return c; }
function links() { const r = rest(), now = new Date(); $("google").href = google(o, r, now, Intl.DateTimeFormat().resolvedOptions().timeZone); if (was) URL.revokeObjectURL(was); was = $("ics").href = URL.createObjectURL(new Blob([ics(o, r, now)], { type: "text/calendar" })); $("ics").download = `cancelled-${o.m}.ics`; $("x").href = post(o); }
function when() { $("when").textContent = `${o.weekly ? "Every " : ""}${DAYS[o.day - 1]}, ${span(o)}`; links(); }
function show(loud) {
  timers.forEach(clearTimeout); timers = []; const m = meeting(o), r = rest(), card = $("card"); card.className = ""; $("what").textContent = m.what; $("why").textContent = m.why; when(); $("who").replaceChildren(el("li", "you", { class: "you" }), ...m.who.map((k) => { const li = el("li", "", { title: CREW[k].name }); li.append(face(k), el("span", CREW[k].name)); return li; }));
  const i = $("pic"); i.alt = `${credit(r)}.`; i.src = `pics/${r.id}.webp`; $("say").textContent = r.say; $("by").replaceChildren(el("a", credit(r), { href: r.url, rel: "noopener" }));
  void card.offsetWidth; later(() => { card.classList.add("stamped"); if (loud) thunk(); }, loud ? 420 : 900); later(() => card.classList.add("gone"), loud ? 860 : 1500); later(() => card.classList.add("open"), loud ? 1150 : 1900);
}
function another() { seen.push(o.m); let left = MEETINGS.filter((x) => !seen.includes(x.id)); if (!left.length) { seen = [o.m]; turn++; left = MEETINGS.filter((x) => x.id !== o.m); } o = { ...o, m: left[Math.floor(Math.random() * left.length)].id }; if (location.hash) history.replaceState(null, "", location.pathname); told(""); show(true); }
const told = (t) => { $("told").textContent = t; $("told").hidden = !t; };

DAYS.forEach((d, i) => $("day").append(el("option", d, { value: i + 1 })));
function put() { $("day").value = o.day; $("at").value = o.at; $("weekly").value = o.weekly ? "w" : "o"; }
for (const id of ["day", "at", "weekly"]) $(id).addEventListener("input", () => { o = tidy({ m: o.m, day: $("day").value, at: $("at").value, weekly: $("weekly").value === "w" }); when(); });
$("another").addEventListener("click", another); $("card").addEventListener("click", (e) => { if (!e.target.closest("a")) another(); });
$("send").addEventListener("click", async () => { const u = link(o), text = "i’ve cancelled a meeting with you."; if (matchMedia("(pointer:coarse)").matches && navigator.share) { try { await navigator.share({ text, url: u }); return; } catch (x) { if (x.name === "AbortError") return; } } try { await navigator.clipboard.writeText(u); told("Copied. Send it to whoever needs the half hour."); } catch { told(u); } });
$("list").replaceChildren(...REST.map((r) => { const li = el("li"); li.append(el("a", r.title, { href: r.url, rel: "noopener" }), `, ${r.by}, ${r.year}, at ${r.at}`); return li; }));
function start() { if (q) { $("h").textContent = "Somebody’s cancelled a meeting with you."; $("lead").textContent = "Put it in your calendar and the half hour’s yours. Nobody can book over it."; } put(); show(false); addEventListener("hashchange", () => { const n = open(location.hash); if (n) { o = n; put(); show(true); } }); }
if (window.OfficeStaffData) start(); else addEventListener("DOMContentLoaded", start);
