// The office tour. The car stays put on the screen and the building goes past it, which is how elevators work if you ask the elevator.
import { SAID } from "./lines.js";
import { RIDERS } from "./riders.js";
export const FLOORS = ["g", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13", "roof"];
export const next = (f, by) => FLOORS[Math.max(0, Math.min(FLOORS.length - 1, FLOORS.indexOf(f) + by))];
export const age = (t = Date.now()) => { const p = ((t - Date.UTC(2000, 0, 6, 18, 14)) / 864e5 / 29.530588853) % 1; return p < 0 ? p + 1 : p; };
export const lit = (p) => Math.round(50 - 50 * Math.cos(2 * Math.PI * p));
/** the lit part of the moon as one path, r wide, seen from the northern half */
export const moon = (p, r = 240) => { const k = Math.cos(2 * Math.PI * p), a = Math.max(.01, Math.abs(k) * r).toFixed(2), w = p < .5; return `M0-${r}A${r} ${r} 0 0 ${w ? 1 : 0} 0 ${r}A${a} ${r} 0 0 ${(k > 0) === w ? 0 : 1} 0-${r}`; };
if (typeof document !== "undefined") start();
function start() {
  const $ = (s) => document.querySelector(s), floors = new Map([...document.querySelectorAll(".floor")].map((e) => [e.dataset.f, e])), car = $("#car"), cap = $("#cap"), calm = matchMedia("(prefers-reduced-motion:reduce)"), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  let now = "", trip = 0, loud = false, ctx = null, src = null, band = null, timer = 0, seat = Math.floor(Math.random() * RIDERS.length); const heard = {};
  const p = age(); $("#moon").setAttribute("d", moon(p)); const words = (f) => SAID[f] + (f === "roof" ? ` tonight's moon is ${lit(p)}% lit.` : "");
  $("#in").hidden = $("#bar").hidden = false;
  const sit = () => { $("#who").innerHTML = RIDERS[seat][1]; car.setAttribute("aria-label", `The elevator. There's a ${RIDERS[seat][0]} in it. Change who's riding`); }; sit();
  car.onclick = () => { seat = (seat + 1) % RIDERS.length; sit(); document.body.classList.remove("hop"); void car.offsetWidth; document.body.classList.add("hop"); };
  // ---- sound: a voice, a bell and a small band
  const load = (n) => heard[n] ||= fetch(`say/${n}.m4a`).then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then((b) => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))).catch(() => { delete heard[n]; return null; });
  const hush = () => { try { src?.stop(); } catch { /* it had finished */ } src = null; };
  function bell(high) { if (!loud) return; const t = ctx.currentTime; for (const [f, g] of [[high ? 1319 : 1109, .16], [high ? 3640 : 3060, .04]]) { const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.value = f; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0001, t + 1.1); o.connect(a).connect(ctx.destination); o.start(t); o.stop(t + 1.2); } }
  async function say(n) {
    hush(); if (!loud) return wait(calm.matches ? 2600 : 900 + words(n).length * 42); const mine = trip, b = await load(n); if (!b) return wait(2200); if (mine !== trip && mine) return;
    const s = src = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); band?.gain.gain.setTargetAtTime(.22, ctx.currentTime, .12); s.start(); await Promise.race([new Promise((ok) => (s.onended = ok)), wait(b.duration * 1000 + 700)]); band?.gain.gain.setTargetAtTime(.5, ctx.currentTime, .2);
  }
  async function sound(on) {
    if (on && !ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A(); } loud = on; $("#snd").setAttribute("aria-pressed", String(on)); $("#snd").textContent = on ? "sound on" : "sound off";
    if (!on) { hush(); band?.gain.gain.setTargetAtTime(0, ctx.currentTime, .05); return; } ctx.resume();
    if (band) band.gain.gain.setTargetAtTime(.5, ctx.currentTime, .2); else { const g = ctx.createGain(); g.gain.value = .5; g.connect(ctx.destination); band = { gain: g }; load("music").then((b) => { if (!b) return; const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = 1; s.loopEnd = 1 + 8 * 4 * 60 / 112; s.connect(g); s.start(); }); }
  }
  // ---- where the car is, and how it gets somewhere else
  const stop = (f) => { const box = floors.get(f).querySelector("svg").getBoundingClientRect(); return Math.max(0, scrollY + box.bottom - parseFloat(getComputedStyle(car).top) - car.offsetHeight); };
  function here() { const y = car.getBoundingClientRect().bottom - 12; for (const [f, e] of floors) { const b = e.getBoundingClientRect(); if (y >= b.top && y < b.bottom) return f; } return now || "roof"; }
  function arrive(f) {
    if (f === now) return; floors.get(now)?.classList.remove("on"); now = f; const e = floors.get(f); e.classList.add("on", "seen"); $("#n").textContent = f; cap.textContent = words(f); document.body.classList.toggle("dark", f === "13"); $("#tell").hidden = true;
    for (const b of document.querySelectorAll(".panel button")) b.dataset.to === f ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current");
    clearTimeout(timer); if (!trip && loud) timer = setTimeout(() => { bell(FLOORS.indexOf(f) % 2); say(f); }, 420);
  }
  function glide(y, ms, mine) { if (calm.matches) { scrollTo(0, y); return wait(60); } const a = scrollY, t0 = performance.now(); return new Promise((ok) => { const step = (t) => { if (mine !== trip) return ok(); const k = Math.min(1, Math.max(0, (t - t0) / ms)); scrollTo(0, a + (y - a) * k * k * (3 - 2 * k)); k < 1 ? requestAnimationFrame(step) : ok(); }; requestAnimationFrame(step); }); }
  let hop = 0; const to = async (f) => { const mine = trip = ++hop, far = Math.abs(FLOORS.indexOf(f) - FLOORS.indexOf(now || here())); hush(); await glide(stop(f), 520 + Math.min(1700, far * 260), mine); if (mine === trip) { trip = 0; arrive(here()); if (loud) { bell(1); say(f); } } };
  async function ride() {
    await sound(true); const mine = trip = ++hop; for (const f of FLOORS) load(f); load("end"); $("#ride").textContent = "going up";
    for (const f of FLOORS) { await glide(stop(f), f === "g" ? 2400 : f === "13" ? 1100 : 820, mine); if (mine !== trip) break; arrive(f); if (f !== "13") bell(FLOORS.indexOf(f) % 2); await say(f); if (mine !== trip) break; await wait(f === "13" ? 60 : 260); if (mine !== trip) break; }
    if (mine === trip) { await wait(500); cap.textContent = SAID.end; await say("end"); $("#tell").hidden = false; trip = 0; } $("#ride").textContent = "take the elevator";
  }
  const off = () => { if (trip) { trip = 0; hush(); } };
  addEventListener("wheel", off, { passive: true }); addEventListener("touchmove", off, { passive: true }); addEventListener("keydown", (e) => { if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(e.key) && !e.target.closest?.("button,a")) off(); });
  addEventListener("scroll", () => { const f = here(); if (f !== now) arrive(f); }, { passive: true });
  $("#ride").onclick = ride; $("#snd").onclick = () => sound(!loud); $("#up").onclick = () => to(next(now || here(), 1)); $("#down").onclick = () => to(next(now || here(), -1));
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-to]"); if (b) return void to(b.dataset.to); const a = e.target.closest('#directory a[href^="#"]'); if (a) { e.preventDefault(); to(a.hash === "#roof" ? "roof" : a.hash.slice(2)); } });
  arrive(here());
}
