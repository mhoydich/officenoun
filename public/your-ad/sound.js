/* ten seconds of music, made on the spot. it's nobody's, so you can use it */
import { END, LONG, ONE, TWO } from "./ad.js";
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
export async function jingle(rate = 44100) {
  const A = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = new A(2, Math.ceil(LONG * rate), rate), out = c.createDynamicsCompressor(), g0 = c.createGain(); out.threshold.value = -16; out.ratio.value = 4; g0.gain.value = .9; out.connect(g0); g0.connect(c.destination);
  const env = (t, peak, len, up = .005) => { const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + up); g.gain.exponentialRampToValueAtTime(.0008, t + len); g.connect(out); return g; };
  const note = (t, f, peak, len, type = "sine", up) => { if (t >= LONG - .02) return; const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.connect(env(t, peak, len, up)); o.start(t); o.stop(Math.min(LONG, t + len + .02)); return o; };
  const tuba = (t, m, len = .34) => { note(t, hz(m), .40, len, "triangle", .02); note(t, hz(m) * 2, .13, len, "sine", .02); note(t, hz(m) * 3, .07, len, "sine", .02); }, mar = (t, m, p = .2) => { note(t, hz(m), p, .42); note(t, hz(m) * 4, p * .28, .09); }, uke = (t, L, p = .055) => L.forEach((m, i) => note(t + i * .008, hz(m), p, .26, "triangle"));
  const thud = (t, p = .7) => { const o = note(t, 62, p, .3); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(52, t + .09); }, pop = (t) => { const o = note(t, 300, .16, .09); o.frequency.setValueAtTime(260, t); o.frequency.linearRampToValueAtTime(900, t + .08); }, ding = (t, m, p = .16) => { note(t, hz(m), p, 1.3); note(t, hz(m) * 2.76, p * .35, .5); };
  const hiss = (t, len, p, f) => { const n = Math.ceil(len * rate), b = c.createBuffer(1, n, rate), d = b.getChannelData(0); let s = 7; for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; } const q = c.createBufferSource(), h = c.createBiquadFilter(); q.buffer = b; h.type = "highpass"; h.frequency.value = f; q.connect(h); h.connect(env(t, p, len)); q.start(t); };
  const B = .3; thud(.02); hiss(.02, .5, .10, 5200); const BASS = [41, 48, 41, 48, 46, 41, 48, 43], CH = [[65, 69, 72], [65, 69, 72], [65, 69, 72], [65, 69, 72], [65, 70, 74], [65, 69, 72], [64, 67, 70], [65, 70, 74]];
  for (let k = 0, t = .6; t < END - .25; t += B * 2, k++) { tuba(t, BASS[k % 8]); uke(t + B, CH[k % 8]); hiss(t + B, .06, .05, 7000); }
  pop(ONE); [72, 72, 74, 77, 74, 72].forEach((m, i) => mar(ONE + .05 + i * .15, m)); pop(TWO); [77, 76, 74, 72, 70, 69, 67].forEach((m, i) => mar(TWO + .05 + i * .15, m));
  /* and the name */
  thud(END, .8); hiss(END, .9, .12, 4200); tuba(END, 41, .5); [65, 69, 72, 77].forEach((m, i) => mar(END + i * .09, m, .22)); tuba(END + .6, 48); tuba(END + .9, 46); uke(END + .75, [65, 70, 74]); tuba(END + 1.2, 48); uke(END + 1.35, [64, 67, 70]); [79, 77, 76].forEach((m, i) => mar(END + .9 + i * .2, m, .17)); tuba(END + 1.8, 41, 1); thud(END + 1.8, .55); [65, 69, 72, 77].forEach((m) => mar(END + 1.8, m, .13)); uke(END + 1.8, [65, 69, 72, 77], .07); ding(END + 1.8, 89);
  const b = await new Promise((ok, no) => { c.oncomplete = (e) => ok(e.renderedBuffer); const p = c.startRendering(); p?.then?.(ok, no); });
  /* as loud as everybody else's, and no louder */
  let top = 0; for (let k = 0; k < 2; k++) for (const v of b.getChannelData(k)) top = Math.max(top, Math.abs(v)); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] / (top || 1) * 2.1) * .8; } return b;
}
