/* everything you hear is made here, when you kick. nothing's downloaded */
let A = null, out = null; export let on = true; export const mute = (v) => { on = v; if (out) out.gain.value = v ? .8 : 0; };
export function wake() { if (A) { if (A.state === "suspended") A.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; A = new C(); out = A.createGain(); out.gain.value = on ? .8 : 0; out.connect(A.destination); }
const env = (g, at, a, d, v) => { g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(v, at + a); g.gain.exponentialRampToValueAtTime(.0001, at + a + d); };
function tone(f, at, d, v, type = "sine", to = f) { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + d); env(g, at, .006, d, v); o.connect(g).connect(out); o.start(at); o.stop(at + d + .1); }
function hiss(at, d, v, lo, hi) { const n = Math.ceil(A.sampleRate * d), b = A.createBuffer(1, n, A.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1; const s = A.createBufferSource(), h = A.createBiquadFilter(), l = A.createBiquadFilter(), g = A.createGain(); s.buffer = b; h.type = "highpass"; h.frequency.value = lo; l.type = "lowpass"; l.frequency.value = hi; env(g, at, .004, d, v); s.connect(h).connect(l).connect(g).connect(out); s.start(at); }
const go = (f) => (...a) => { if (A && on) f(A.currentTime + .005, ...a); };
export const kick = go((z) => { tone(150, z, .16, .7, "sine", 48); hiss(z, .06, .3, 300, 2600); });
export const clack = go((z) => { for (let i = 0; i < 3; i++) { hiss(z + i * .06, .03, .34, 700, 4200); tone(230 - i * 26, z + i * .06, .05, .22, "triangle", 130); } });
export const glass = go((z) => { hiss(z, .12, .55, 2400, 11000); for (let i = 0; i < 14; i++) tone(2300 + Math.random() * 4600, z + .02 + Math.random() * .7, .12, .07); });
export const alarm = go((z) => { hiss(z, .08, .4, 120, 1500); tone(90, z, .14, .5, "sine", 50); for (let i = 0; i < 4; i++) { tone(880, z + .1 + i * .36, .15, .09, "square"); tone(660, z + .28 + i * .36, .15, .09, "square"); } });
export const thud = go((z) => { tone(120, z, .12, .4, "sine", 60); });
export const yes = go((z) => { [392, 494, 587, 784, 988].forEach((f, i) => { tone(f, z + .12 + i * .07, .9, .15, "triangle"); tone(f * 2, z + .12 + i * .07, .5, .05); }); for (const a of [.5, 1.1, 1.6]) { tone(110, z + a, .3, .35, "sine", 40); hiss(z + a, .4, .12, 500, 5000); } });
