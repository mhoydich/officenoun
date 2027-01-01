/* a gavel, a cricket, and a big stone going uphill. it's off until you ask for it */
let A = null, out = null; export let on = false;
export function sound(yes) {
  on = yes; if (!yes) { if (out) out.gain.value = 0; return; }
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { /* older phones */ }
  if (!A) { const K = window.AudioContext || window.webkitAudioContext; if (!K) return; A = new K(); out = A.createGain(); const q = A.createDynamicsCompressor(); out.connect(q); q.connect(A.destination); } out.gain.value = .9; A.resume?.();
}
function hiss(at, len, lo, hi, g, rough = 0) { const t = A.currentTime + .01 + at, n = Math.floor(A.sampleRate * len), b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) { const q = i / n; d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * Math.min(1, q * 1.1)) ** .7 * (rough ? .6 + .4 * Math.sign(Math.sin(i / A.sampleRate * 6.283 * rough)) : 1); } const s = A.createBufferSource(), h = A.createBiquadFilter(), l = A.createBiquadFilter(), v = A.createGain(); h.type = "highpass"; h.frequency.value = lo; l.type = "lowpass"; l.frequency.value = hi; v.gain.value = g; s.buffer = b; s.connect(h); h.connect(l); l.connect(v); v.connect(out); s.start(t); }
function tone(f, at, len, g, to = f) { const t = A.currentTime + .01 + at, o = A.createOscillator(), a = A.createGain(); o.type = "sine"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len * .6); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .004); a.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(a); a.connect(out); o.start(t); o.stop(t + len + .05); }
const hz = (n) => 440 * 2 ** ((n - 69) / 12), live = () => A && on;
export const knock = () => { if (!live()) return; for (const t of [0, .17]) { tone(310, t, .13, .6); hiss(t, .05, 400, 2400, .5); } }, talk = (i) => { if (!live()) return; const n = [[57, 62], [67, 69], [60, 64], [69, 74], [76, 72]][i] || [60, 64]; n.forEach((q, k) => tone(hz(q), k * .13, .4, .22)); };
export const crickets = () => { if (!live()) return; for (let i = 0; i < 8; i++) for (let k = 0; k < 5; k++) tone(4300, .5 + i * .7 + k * .04, .03, .04); };
export const shove = (n) => { if (!live()) return; hiss(0, .34, 140, 1100, .9, 23); tone(hz(45 + [0, 3, 5, 7, 10, 12][Math.floor(n / 3) % 6]), 0, .4, .4); };
export const thud = () => { if (!live()) return; tone(92, 0, .5, .9, 50); hiss(0, .2, 60, 500, .8); [60, 64, 67, 72].forEach((n, i) => tone(hz(n), .3 + i * .09, .8, .2)); }, birds = () => { if (!live()) return; [[.1, 2600], [.3, 3000], [.46, 2500], [1, 2900], [1.15, 3200]].forEach(([t, f]) => tone(f, t, .14, .07, f * 1.3)); };
