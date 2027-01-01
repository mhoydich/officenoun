/* a pin going into cork, and a note that goes up as the board fills. it's off until you ask for it */
let A = null, out = null; export let on = false;
export function sound(yes) {
  on = yes; if (!yes) { if (out) out.gain.value = 0; return; }
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { /* older phones */ }
  if (!A) { const K = window.AudioContext || window.webkitAudioContext; if (!K) return; A = new K(); out = A.createGain(); const q = A.createDynamicsCompressor(); out.connect(q); q.connect(A.destination); } out.gain.value = .9; A.resume?.();
}
function hiss(at, len, lo, hi, g) { const t = A.currentTime + .01 + at, n = Math.floor(A.sampleRate * len), b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = A.createBufferSource(), h = A.createBiquadFilter(), l = A.createBiquadFilter(), v = A.createGain(); h.type = "highpass"; h.frequency.value = lo; l.type = "lowpass"; l.frequency.value = hi; v.gain.value = g; s.buffer = b; s.connect(h); h.connect(l); l.connect(v); v.connect(out); s.start(t); }
function bar(f, at, len, g, to) { const t = A.currentTime + .01 + at, o = A.createOscillator(), a = A.createGain(); o.type = "sine"; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len * .6); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .004); a.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(a); a.connect(out); o.start(t); o.stop(t + len + .05); }
const hz = (n) => 440 * 2 ** ((n - 69) / 12), TUNE = [60, 64, 67, 69, 72, 71, 74, 76, 79];
export const pin = (n = 1) => { if (!A || !on) return; hiss(0, .05, 300, 3200, .8); bar(190, 0, .13, .7, 80); const k = TUNE[(n - 1) % 9]; bar(hz(k), .1, .9, .34); bar(hz(k + 12), .1, .4, .1); };
export const drop = () => { if (!A || !on) return; hiss(0, .09, 800, 5200, .35); bar(hz(67), .02, .2, .2, hz(55)); hiss(.24, .06, 200, 1600, .5); };
