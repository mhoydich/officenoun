/* pots, one glass, and a lot of people a little way off. it's all made here, there's no recording */
import { hz } from "./tune.js";
let C, out, room, hush, night, cheerBuf, click;
const noiseBuf = (sec, f) => { const b = C.createBuffer(1, Math.round(C.sampleRate * sec), C.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = f(i / C.sampleRate, i); return b; };
/* everybody at once: thirty voices that don't quite agree */
const voices = (sec) => { const n = 30, v = Array.from({ length: n }, () => [200 + Math.random() * 330, Math.random() * .35, .5 + Math.random() * .7, Math.random() * 6.28]), ph = v.map(() => 0), r = C.sampleRate; return noiseBuf(sec, (t) => { let x = 0; for (let i = 0; i < n; i++) { const [p, s, l, o] = v[i]; ph[i] += 6.28318 * p * (1 + .24 * Math.sin(3.14159 * Math.min(1, Math.max(0, (t - s) / l)))) / r; x += Math.sin(ph[i]) + .35 * Math.sin(2 * ph[i] + o); } return (x / n + (Math.random() - .5) * .16) * Math.min(1, t / .12) * Math.min(1, (sec - t) / 1.1); }); };
export const wake = () => {
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
  if (!C) { try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { /* then it's up to the switch on the side */ } C = new A(); out = C.createDynamicsCompressor(); out.threshold.value = -12; out.ratio.value = 5; const loud = C.createGain(); loud.gain.value = 1.4; out.connect(loud); loud.connect(C.destination);
    /* the glass in the window. it's shut until somebody opens it */ hush = C.createBiquadFilter(); hush.type = "lowpass"; hush.frequency.value = 480; hush.connect(out);
    /* the street between the two sides */ const ir = noiseBuf(1.3, (t) => (Math.random() * 2 - 1) * Math.exp(-t * 4.6)); room = C.createConvolver(); room.buffer = ir; const wet = C.createGain(); wet.gain.value = .22; room.connect(wet); wet.connect(hush);
    click = noiseBuf(.05, (t) => (Math.random() * 2 - 1) * Math.exp(-t * 130)); cheerBuf = voices(2.6); }
  if (C.state !== "running") C.resume().catch(() => {}); return C;
};
const part = (at, f, g, len, to) => { const o = C.createOscillator(), a = C.createGain(); o.frequency.value = f; a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(g, at + .003); a.gain.exponentialRampToValueAtTime(1e-4, at + len); o.connect(a); a.connect(to); o.start(at); o.stop(at + len + .02); };
/* somebody's pot. the little ones ring and the big ones thud */
export const hit = (note, { wait = 0, g = 1, pan = 0 } = {}) => {
  if (!C) return; const at = C.currentTime + .012 + wait, f = hz(note), small = f > 620, p = C.createStereoPanner ? C.createStereoPanner() : C.createGain(); if (p.pan) p.pan.value = pan; p.connect(hush); p.connect(room);
  for (const [r, v, l] of small ? [[1, .26, 1.1], [2.76, .10, .5], [5.4, .05, .22]] : [[1, .34, .85], [2.32, .12, .34], [4.25, .06, .18]]) part(at, f * r, v * g, l, p);
  const s = C.createBufferSource(), a = C.createGain(); s.buffer = click; a.gain.value = .11 * g; s.connect(a); a.connect(p); s.start(at);
};
export const glass = (g = 1) => { if (!C) return; const at = C.currentTime + .01; for (const [f, v, l] of [[2093, .06, .7], [5776, .03, .3], [11300, .012, .12]]) part(at, f, v * g, l, hush); };
export const cheer = (g = 1, wait = 0) => { if (!C) return; const s = C.createBufferSource(), a = C.createGain(), b = C.createBiquadFilter(); s.buffer = cheerBuf; b.type = "bandpass"; b.frequency.value = 900; b.Q.value = .5; a.gain.value = 1.5 * g; s.connect(b); b.connect(a); a.connect(hush); a.connect(room); s.start(C.currentTime + wait); };
/* up goes the sash, and there's a whole street out there */
export const open = () => {
  if (!C) return; const t = C.currentTime; hush.frequency.cancelScheduledValues(t); hush.frequency.setValueAtTime(480, t); hush.frequency.exponentialRampToValueAtTime(15000, t + .42);
  const s = C.createBufferSource(), a = C.createGain(), b = C.createBiquadFilter(); s.buffer = noiseBuf(.36, (x) => (Math.random() * 2 - 1) * Math.sin(Math.PI * x / .36)); b.type = "bandpass"; b.frequency.value = 820; a.gain.value = .22; s.connect(b); b.connect(a); a.connect(out); s.start(t); part(t + .34, 140, .3, .16, out);
  if (!night) { night = C.createBufferSource(); let y = 0; night.buffer = noiseBuf(4, () => (y += (Math.random() * 2 - 1 - y) * .03)); night.loop = true; const g = C.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + 1.2); night.connect(g); g.connect(out); night.start(t); }
};
export const shut = () => { if (C) { hush.frequency.cancelScheduledValues(C.currentTime); hush.frequency.setValueAtTime(480, C.currentTime); } };
