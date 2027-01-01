/* pick one. it won't help */
import { LINES, DEEP, SAYS, first, many, morning, place } from "./lines.js";
import { draw, people } from "./scene.js";
const $ = (id) => document.getElementById(id), view = $("view"), c = view.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, PACE = 1.15, LINK = "https://officenoun.xyz/other-line/";
let m = morning(), who = people(), you = -1, t = -1, won = -1, bars = 0, want = 0, count = [0, 0, 0, 0, 0], days = null, dayAt = 0, tries = 0, wins = 0, last = 0, phase = "pick", beeped = [0, 0, 0, 0, 0];
let x = null, vol = null, on = true;
function wake() { try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { /* older phones */ } if (!x) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; x = new A(); vol = x.createGain(); vol.gain.value = on ? .5 : 0; vol.connect(x.destination); } if (x.state === "suspended") x.resume().catch(() => {}); }
const hz = (n) => 440 * 2 ** ((n - 69) / 12), NOTE = [84, 88, 79, 91, 96];
function beep(n, len, v, type = "sine") { if (!x || !on) return; const o = x.createOscillator(), e = x.createGain(), at = x.currentTime; o.type = type; o.frequency.value = hz(n); e.gain.setValueAtTime(.0001, at); e.gain.exponentialRampToValueAtTime(v, at + .004); e.gain.setValueAtTime(v, at + len * .7); e.gain.exponentialRampToValueAtTime(.0001, at + len); o.connect(e); e.connect(vol); o.start(at); o.stop(at + len + .02); }
const say = (s) => { $("says").textContent = s; }, tally = () => { $("tally").textContent = tries ? `First ${wins} ${wins === 1 ? "time" : "times"} out of ${tries}` : ""; };
function start(l) { if (phase === "run" || phase === "days") return; wake(); you = l; if (phase !== "pick") { m = morning(); who = people(); } t = 0; won = -1; want = 0; bars = 0; beeped = [0, 0, 0, 0, 0]; phase = "run"; say("Good choice."); [...document.querySelectorAll("[data-l]")].forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.l === l))); $("again").textContent = "Same line, next morning"; if (calm) { t = m[first(m)][DEEP - 1]; done(); } }
function done() { won = first(m); tries++; const p = place(m, you); if (p === 1) wins++; say(SAYS[p - 1]); tally(); phase = "done"; $("again").hidden = $("hundred").hidden = false; if (p === 1) [84, 88, 91, 96].forEach((n, i) => setTimeout(() => beep(n, .3, .2), i * 90)); else { beep(55, .2, .25, "triangle"); setTimeout(() => beep(50, .4, .25, "triangle"), 190); } }
function hundred() { if (phase === "run" || phase === "days") return; wake(); if (you < 0) you = 2; days = many(100); count = [0, 0, 0, 0, 0]; dayAt = 0; want = 1; phase = "days"; won = -1; say("Same line every morning. A hundred mornings."); if (calm) { bars = 1; days.forEach((l) => count[l]++); settle(); } }
function settle() { const n = count[you]; phase = "done"; say(`Yours was first ${n} times. ${n > 25 ? "The other four got the rest." : "It isn’t you. There are four of them."}`); $("again").hidden = $("hundred").hidden = false; }
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; bars += Math.sign(want - bars) * Math.min(Math.abs(want - bars), dt / .45);
  if (phase === "run") { t += dt / PACE; m.forEach((l, i) => { const k = l.filter((v) => v <= t).length; if (k > beeped[i]) { beeped[i] = k; beep(NOTE[i], .07, i === you ? .2 : .09); } }); if (t >= m[first(m)][DEEP - 1]) done(); }
  else if (phase === "done" && won >= 0 && t < m[won][DEEP - 1] + .6) t += dt / PACE;
  if (phase === "days" && bars === 1) { dayAt += dt; const n = Math.min(100, Math.floor((dayAt / 3.2) ** 1.4 * 100)); let k = count.reduce((a, b) => a + b, 0); while (k < n) { const l = days[k]; count[l]++; k++; beep(NOTE[l] - 12, .05, l === you ? .16 : .06); } if (k >= 100) settle(); }
  const moving = phase === "run" || phase === "days" || bars !== want || (won >= 0 && t < m[won][DEEP - 1] + .6); paint(now); if (moving) requestAnimationFrame(frame); else going = false;
}
const paint = (now = 0) => draw(c, { m, who, you, t, won, bars, count, most: Math.max(...count), clock: now / 1000 });
let going = false; const go = () => { if (going) return; going = true; last = performance.now(); requestAnimationFrame(frame); };
const pick = (l) => { start(l); if (calm) paint(); else go(); };
view.onclick = (e) => { const r = view.getBoundingClientRect(), l = Math.floor((e.clientY - r.top) / r.height * LINES); if (l >= 0 && l < LINES) pick(l); };
document.querySelectorAll("[data-l]").forEach((b) => { b.onclick = () => pick(+b.dataset.l); });
$("again").onclick = () => pick(you < 0 ? 2 : you); $("hundred").onclick = () => { hundred(); if (calm) paint(); else go(); };
$("sound").onclick = () => { on = !on; wake(); if (vol) vol.gain.value = on ? .5 : 0; $("sound").textContent = on ? "Turn the sound off" : "Turn the sound on"; };
$("send").onclick = async () => { const d = { title: "The other line’s always faster", text: "the other line’s always faster. you can check.", url: LINK }; if (matchMedia("(pointer: coarse)").matches && navigator.share) { try { await navigator.share(d); } catch { /* they changed their mind */ } return; } try { await navigator.clipboard.writeText(LINK); $("send").textContent = "Copied. Paste it somewhere"; setTimeout(() => { $("send").textContent = "Send it to somebody in a line"; }, 2600); } catch { prompt("Here’s the link", LINK); } };
await document.fonts.load("700 60px Jost").catch(() => {}); paint(); window.lines = { get phase() { return phase; }, get you() { return you; }, get won() { return won; }, get m() { return m; }, get tries() { return tries; }, get wins() { return wins; }, get count() { return [...count]; } };
