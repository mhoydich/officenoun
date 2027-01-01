/* shoes on a carpet, and a name for every bar. it's off until you ask for it */
let A = null, out = null; export let on = false;
export function sound(yes) {
  on = yes; if (!yes) { if (out) out.gain.value = 0; return; }
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { /* older phones */ }
  if (!A) { const K = window.AudioContext || window.webkitAudioContext; if (!K) return; A = new K(); out = A.createGain(); const q = A.createDynamicsCompressor(); out.connect(q); q.connect(A.destination); } out.gain.value = .8; A.resume?.();
}
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
function bar(n, at = 0, len = .5, g = .3) { if (!A || !on) return; const t = A.currentTime + .01 + at; for (const [m, v, l] of [[1, g, len], [3.98, g * .3, len * .25]]) { const o = A.createOscillator(), a = A.createGain(); o.type = "sine"; o.frequency.value = hz(n) * m; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + .004); a.gain.exponentialRampToValueAtTime(.0008, t + l); o.connect(a); a.connect(out); o.start(t); o.stop(t + l + .05); } }
export const step = (k) => { if (!A || !on) return; const t = A.currentTime + .01, n = Math.floor(A.sampleRate * .07), b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 7); const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); f.type = "lowpass"; f.frequency.value = k % 2 ? 620 : 480; g.gain.value = .5; s.buffer = b; s.connect(f); f.connect(g); g.connect(out); s.start(t); bar([48, 55, 52, 57][k % 4], 0, .28, .24); };
export const name = (i) => { bar([67, 69, 71, 72, 74, 76][i % 6], 0, .45, .34); bar([72, 74, 76, 79, 81, 84][i % 6], .09, .6, .24); };
export const hello = () => [67, 67, 72, 76].forEach((n, i) => bar(n, i * .13, .4, .3)), asks = () => [72, 71, 74].forEach((n, i) => bar(n, i * .13, .45, .28));
export const yes = () => { bar(76, 0, .4, .34); bar(81, .1, .7, .3); }, no = () => { bar(62, 0, .3, .34); bar(58, .15, .6, .3); }, home = (n) => [60, 64, 67, 72, 76, 79].slice(0, Math.max(2, n)).forEach((m, i) => bar(m, i * .08, .9, .26));
