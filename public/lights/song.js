/* the building as a music roll · CC0. The tune climbs one floor at a time and every lit window is a note.
   Three parts of the building play together: the street floors are the bass, the middle is a mallet, the top is bells. */
(function (root) {
  "use strict";
  var CHORDS = [[53, 57, 60, 64, 67], [50, 53, 57, 60, 64], [58, 62, 65, 69, 72], [48, 52, 55, 58, 62]], STEP = 60 / 108 / 4, STEPS = 32, FLOORS = 15, BASS = [0, 2, 0, 4, 1, 2];
  /* what sounds at one step. isLit(k) says whether window k is lit. */
  function notes(step, isLit) {
    var f = Math.floor(step / STEPS) % FLOORS, c = step % STEPS, ch = CHORDS[f % 4], out = [], k;
    if (c < 30) { k = 550 + (14 - f) * 30 + c; if (isLit(k)) out.push(c % 2 ? { v: "hat", k: k } : { v: "bass", k: k, m: ch[BASS[(c / 2) % 6]] - 12 }); }
    if (c >= 2 && c < 28) { k = 160 + (14 - f) * 26 + c - 2; if (isLit(k)) out.push({ v: "mallet", k: k, m: ch[(c + f) % 5] + 12 + (Math.floor(c / 7) % 2) * 12 }); }
    if (c >= 7 && c < 23) { k = (9 - f % 10) * 16 + c - 7; if (isLit(k)) out.push({ v: "bell", k: k, m: ch[(c * 2) % 5] + 24 }); }
    return out;
  }
  function when(step) { return step * STEP + (step % 2 ? STEP * .14 : 0); }
  root.OfficeSong = { notes: notes, when: when, STEP: STEP, STEPS: STEPS, FLOORS: FLOORS };
  if (typeof document === "undefined") return;

  var ctx, bus, timer, step = 0, t0 = 0, playing = false;
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function tone(type, f, t, a, d, peak) { var o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); o.connect(g); g.connect(bus); o.start(t); o.stop(t + a + d + .02); }
  function hat(t, p) { var n = ctx.createBufferSource(), b = ctx.createBuffer(1, 1200, ctx.sampleRate), d = b.getChannelData(0), i, g = ctx.createGain(), h = ctx.createBiquadFilter(); for (i = 0; i < 1200; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / 1200, 3); n.buffer = b; h.type = "highpass"; h.frequency.value = 6500; g.gain.value = p; n.connect(h); h.connect(g); g.connect(bus); n.start(t); }
  function sound(n, t) {
    if (n.v === "hat") return hat(t, .1);
    var f = hz(n.m); if (n.v === "bass") { tone("triangle", f, t, .006, .34, .3); tone("sine", f, t, .004, .2, .2); }
    else if (n.v === "mallet") { tone("sine", f, t, .003, .42, .16); tone("sine", f * 4, t, .002, .09, .05); }
    else { tone("sine", f, t, .003, .9, .07); tone("sine", f * 2.76, t, .002, .35, .02); }
  }
  function kick(t) { var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(44, t + .09); g.gain.setValueAtTime(.34, t); g.gain.exponentialRampToValueAtTime(.0001, t + .2); o.connect(g); g.connect(bus); o.start(t); o.stop(t + .22); }
  function flash(e, delay) { setTimeout(function () { e.classList.add("sing"); setTimeout(function () { e.classList.remove("sing"); }, 170); }, Math.max(0, delay)); }
  function pump(win, isLit) { var late = ctx.currentTime - (t0 + when(step)); if (late > .5) t0 += late + .1; /* a slow moment moves the tune along instead of playing it all at once */ while (t0 + when(step) < ctx.currentTime + .2) { var t = t0 + when(step); if (step % 8 === 0) kick(t); notes(step, isLit).forEach(function (n) { sound(n, t); flash(win[n.k], (t - ctx.currentTime) * 1000); }); step++; } }
  root.OfficeSong.wake = function () { if (ctx && playing) ctx.resume(); };
  root.OfficeSong.toggle = function (win, isLit) {
    if (playing) { clearInterval(timer); playing = false; ctx.suspend(); return false; }
    if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); bus = ctx.createDynamicsCompressor(); var g = ctx.createGain(); g.gain.value = .8; bus.connect(g); g.connect(ctx.destination); }
    ctx.resume(); t0 = ctx.currentTime + .1 - when(step); playing = true; timer = setInterval(function () { pump(win, isLit); }, 50); return true;
  };
})(typeof window === "undefined" ? globalThis : window);
