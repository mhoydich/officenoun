/* paper tearing, and two staples. it's off until you ask for it */
let A = null, out = null; export let on = false;
export function sound(yes) {
  on = yes; if (!yes) { if (out) out.gain.value = 0; return; }
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { /* older phones */ }
  if (!A) { const K = window.AudioContext || window.webkitAudioContext; if (!K) return; A = new K(); out = A.createGain(); const q = A.createDynamicsCompressor(); out.connect(q); q.connect(A.destination); } out.gain.value = .9; A.resume?.();
}
function hiss(at, len, lo, hi, g, rough) { const t = A.currentTime + .01 + at, n = Math.floor(A.sampleRate * len), b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) { const q = i / n; d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * Math.min(1, q * 1.05)) ** .6 * (rough ? .55 + .45 * Math.sign(Math.sin(i / A.sampleRate * 6.283 * (38 + 60 * q))) : 1); } const s = A.createBufferSource(), h = A.createBiquadFilter(), l = A.createBiquadFilter(), v = A.createGain(); h.type = "highpass"; h.frequency.value = lo; l.type = "lowpass"; l.frequency.value = hi; v.gain.value = g; s.buffer = b; s.connect(h); h.connect(l); l.connect(v); v.connect(out); s.start(t); }
function bar(n, at, len, g) { const t = A.currentTime + .01 + at, o = A.createOscillator(), a = A.createGain(); o.type = "sine"; o.frequency.value = 440 * 2 ** ((n - 69) / 12); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .004); a.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(a); a.connect(out); o.start(t); o.stop(t + len + .05); }
export const rip = (i = 0) => { if (!A || !on) return; hiss(0, .26, 1400, 7200, .9, true); [[60, 67], [62, 69], [64, 71], [65, 72], [67, 74], [69, 76]][i % 6].forEach((n, k) => bar(n, .2 + k * .09, .7, .24)); };
export const staple = () => { if (!A || !on) return; for (const t of [0, .22]) { hiss(t, .03, 900, 5000, 1); bar(40, t, .12, .5); } }, back = () => { if (!A || !on) return; hiss(0, .16, 500, 2600, .5); bar(64, .1, .4, .2); };
