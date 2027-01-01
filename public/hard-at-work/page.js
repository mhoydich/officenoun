/* from the front, everybody's hard at work */
import { BOUNCE, KNOCK, draw } from "./scene.js";
const $ = (id) => document.getElementById(id), view = $("view"), c = view.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, LINK = "https://officenoun.xyz/hard-at-work/";
let k = 0, want = 0, n = 0, q = 0, over = -1, stillFor = 0, best = 0, sawIt = false, caught = 0, walked = 0, feet = 0, hand = null, last = 0, heard = false;
const gap = () => Math.max(.3, .62 - n * .006);
/* sound, once somebody's touched something */
let x = null, vol = null, on = true;
function wake() { try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { /* older phones */ } if (!x) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; x = new A(); vol = x.createGain(); vol.gain.value = on ? .7 : 0; vol.connect(x.destination); } if (x.state === "suspended") x.resume().catch(() => {}); }
function knock(f, len, v, pan = 0) { if (!x || !on) return; const o = x.createOscillator(), e = x.createGain(), t = x.currentTime; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .82, t + len); e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(v * (1 - .55 * (1 - k)), t + .002); e.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(e); if (x.createStereoPanner) { const s = x.createStereoPanner(); s.pan.value = pan; e.connect(s); s.connect(vol); } else e.connect(vol); o.start(t); o.stop(t + len + .02); }
/* what it says under the picture */
const AT = [[10, "They think you’ve gone."], [25, "You’re good at standing still."], [50, "That’s longer than most meetings."], [75, "You could get some work done, you know."], [100, "A hundred. Nobody’s ever let them get this far."]];
function line() {
  if (calm) return k < .5 ? "Everybody’s hard at work." : "They’re playing ping pong.";
  if (k < .04 && over >= KNOCK.DONE) return "See? Hard at work.";
  if (k < .04 && over >= KNOCK.FALL) return "He’s fine. He’s resting his eyes.";
  if (k < .04 && over >= 0) return "That’s nobody’s.";
  if (stillFor < .5 && walked > .02) return caught > 2 ? `They heard you. They’d got to ${caught}.` : k < .3 ? "Everybody’s hard at work." : "They can hear you walking.";
  if (k < .04) return n > 3 ? "That noise? That’s typing." : "Everybody’s hard at work.";
  if (k < .55) return "You can go a bit further round than that.";
  const said = AT.filter(([a]) => n >= a).at(-1); return `They’re on ${n}. ${said ? said[1] : "Don’t move."}`;
}
function show() { const s = line(), e = $("says"); if (e.textContent !== s) e.textContent = s; const b = want > .5 ? "Go back to the front" : "Walk round the side"; if ($("walk").textContent !== b) $("walk").textContent = b; const r = best > 3 ? `Longest you’ve stood still: ${best}` : ""; if ($("best").textContent !== r) $("best").textContent = r; }
function stop() { if (k > .5 && n > best) best = n; caught = k > .5 ? n : 0; n = 0; q = 0; }
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
  const was = k; if (!hand) { const d = want - k, most = dt / 1.5; if (Math.abs(d) > .0005) k += Math.sign(d) * Math.min(Math.abs(d), most * (.25 + 1.5 * Math.min(1, Math.abs(d) * 2.2))); else k = want; }
  const moved = Math.abs(k - was) > .0004 || (hand && hand.moved > 0); if (hand) hand.moved = Math.max(0, hand.moved - dt);
  if (moved) { if (stillFor > .1) { if (n) stop(); else caught = 0; } stillFor = 0; walked += dt; feet += dt; if (feet > .27) { feet = 0; knock(150, .07, .28, k - .5); } } else stillFor += dt;
  if (k > .12 && over >= 0) { over = -1; sawIt = false; }
  const still = stillFor > .5;
  if (still && over < 0) { const g = gap(), b = q < BOUNCE; if (!n && !q) { n = 1; heard = true; knock(1050, .07, .5, -.3); } q += dt / g; if (b && q >= BOUNCE) knock(760, .05, .3, n % 2 ? .2 : -.2); if (q >= 1) { q -= 1; n++; knock(n % 2 ? 1050 : 930, .07, .5, n % 2 ? .35 : -.35); } }
  if (k < .01 && still && !sawIt && over < 0 && n >= 9) { sawIt = true; over = 0; n = 0; q = 0; }
  if (over >= 0 && over < 9) { const a = over; over += dt; for (const [s, f] of [[.62, 520], [.98, 900], [1.2, 860], [KNOCK.FALL + .48, 120], [KNOCK.RISE, 300]]) if (a < s && over >= s) knock(f, f < 200 ? .22 : .08, .6, .3); }
  draw(c, { k, n, q, gap: gap(), over, t: now / 1000, still }); show(); requestAnimationFrame(frame);
}
/* walking */
const go = (to) => { want = Math.min(1, Math.max(0, to)); if (calm) { k = want; draw(c, { k, n: 1, q: .3, gap: .6, over: -1, t: 0, still: false }); show(); } };
$("walk").onclick = () => { wake(); go(want > .5 ? 0 : 1); };
view.onpointerdown = (e) => { if (e.button) return; wake(); hand = { id: e.pointerId, x: e.clientX, k, moved: 0 }; try { view.setPointerCapture(e.pointerId); } catch { /* no such pointer */ } };
view.onpointermove = (e) => { if (!hand || hand.id !== e.pointerId) return; const d = (hand.x - e.clientX) / view.getBoundingClientRect().width, to = Math.min(1, Math.max(0, hand.k + d * 1.7)); if (Math.abs(to - k) > .002) hand.moved = .12; if (calm) { go(to); return; } k = want = to; };
view.onpointerup = view.onpointercancel = (e) => { if (hand && hand.id === e.pointerId) { hand = null; wake(); } };
view.onkeydown = (e) => { const d = { ArrowLeft: -.2, ArrowRight: .2, Home: -1, End: 1 }[e.key]; if (!d) return; e.preventDefault(); wake(); go(want + d); };
$("sound").onclick = () => { on = !on; wake(); if (vol) vol.gain.value = on ? .7 : 0; $("sound").textContent = on ? "Turn the sound off" : "Turn the sound on"; };
$("send").onclick = async () => { const d = { title: "Everybody’s hard at work", text: "everybody’s hard at work.", url: LINK }; if (matchMedia("(pointer: coarse)").matches && navigator.share) { try { await navigator.share(d); } catch { /* they changed their mind */ } return; } try { await navigator.clipboard.writeText(LINK); $("send").textContent = "Copied, now paste it somewhere"; setTimeout(() => { $("send").textContent = "Send it to somebody at work"; }, 2600); } catch { prompt("Here’s the link", LINK); } };
await document.fonts.load("700 60px Jost").catch(() => {});
window.office = { get k() { return k; }, get n() { return n; }, get over() { return over; }, get best() { return best; }, get heard() { return heard; } };
if (calm) { draw(c, { k, n: 1, q: .3, gap: .6, over: -1, t: 0, still: false }); show(); } else requestAnimationFrame((t) => { last = t; frame(t); });
