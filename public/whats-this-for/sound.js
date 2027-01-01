/* two notes for yes, one for no, and the couch. it's off until you ask for it */
let A = null, out = null; export let on = false;
export function sound(yes) {
  on = yes; if (!yes) { if (out) out.gain.value = 0; return; }
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { /* older phones */ }
  if (!A) { const K = window.AudioContext || window.webkitAudioContext; if (!K) return; A = new K(); out = A.createGain(); const q = A.createDynamicsCompressor(); out.connect(q); q.connect(A.destination); } out.gain.value = .9; A.resume?.();
}
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
function bar(n, at, len, g, type = "sine") { const t = A.currentTime + .01 + at, o = A.createOscillator(), a = A.createGain(), f = A.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = type === "sine" ? 9000 : 620; o.type = type; o.frequency.value = hz(n); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + (type === "sine" ? .004 : .03)); a.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(f); f.connect(a); a.connect(out); o.start(t); o.stop(t + len + .05); }
export const yes = () => { if (A && on) { bar(72, 0, .5, .3); bar(79, .11, .8, .32); } }, no = () => { if (A && on) { bar(58, 0, .35, .3); bar(53, .14, .5, .32); } };
/* he's got his own two notes, and when he's right he gets a third */
export const couch = (right) => { if (A && on) { bar(41, 0, .34, .5, "sawtooth"); bar(right ? 48 : 36, .22, .6, .55, "sawtooth"); if (right) bar(53, .5, 1, .5, "sawtooth"); } };
export const end = (n) => { if (A && on) [60, 64, 67, 72, 76].slice(0, 2 + Math.round(n / 11 * 3)).forEach((k, i) => bar(k, i * .11, .9, .28)); };
