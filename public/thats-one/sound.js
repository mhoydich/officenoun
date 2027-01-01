/* somebody's head going up a wall, and coming back down. it's off until you ask for it */
let A = null, out = null; export let on = false;
export function sound(yes) {
  on = yes; if (!yes) { if (out) out.gain.value = 0; return; }
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { /* older phones */ }
  if (!A) { const K = window.AudioContext || window.webkitAudioContext; if (!K) return; A = new K(); out = A.createGain(); const q = A.createDynamicsCompressor(); out.connect(q); q.connect(A.destination); } out.gain.value = .9; A.resume?.();
}
function hiss(at, len, lo, hi, g, rough) { const t = A.currentTime + .01 + at, n = Math.floor(A.sampleRate * len), b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) { const q = i / n; d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * Math.min(1, q * 1.05)) ** .6 * (rough ? .6 + .4 * Math.sign(Math.sin(i / A.sampleRate * 6.283 * (70 + 40 * q))) : 1); } const s = A.createBufferSource(), h = A.createBiquadFilter(), l = A.createBiquadFilter(), v = A.createGain(); h.type = "highpass"; h.frequency.value = lo; l.type = "lowpass"; l.frequency.value = hi; v.gain.value = g; s.buffer = b; s.connect(h); h.connect(l); l.connect(v); v.connect(out); s.start(t); }
function bar(n, at, len, g) { const t = A.currentTime + .01 + at, o = A.createOscillator(), a = A.createGain(); o.type = "sine"; o.frequency.value = 440 * 2 ** ((n - 69) / 12); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .004); a.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(a); a.connect(out); o.start(t); o.stop(t + len + .05); }
const ok = () => A && on, NOTES = [60, 62, 64, 67, 69];
export const scratch = (len = .3) => { if (ok()) hiss(0, len, 1600, 6200, .85, true); };
export const land = (i = 0) => { if (!ok()) return; hiss(0, .05, 120, 900, .7); bar(38, 0, .16, .5); const k = i % 5; if (k === 4) [60, 64, 67, 72].forEach((n, j) => bar(n, .1 + j * .07, 1, .2)); else { bar(NOTES[k], .1, .7, .26); bar(NOTES[k] + 12, .1, .5, .08); } };
export const step = () => { if (ok()) hiss(0, .03, 200, 1100, .32); };
export const hop = () => { if (ok()) { bar(67, 0, .16, .2); bar(72, .08, .22, .2); } };
export const tada = () => { if (ok()) [67, 72, 76, 79].forEach((n, j) => bar(n, .35 + j * .1, .9, .2)); };
