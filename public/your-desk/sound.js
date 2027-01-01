/* everything's got a note of its own. it's off until you ask for it */
let A = null, out = null; export let on = false;
export function sound(yes) {
  on = yes; if (!yes) { if (out) out.gain.value = 0; return; }
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { /* older phones */ }
  if (!A) { const K = window.AudioContext || window.webkitAudioContext; if (!K) return; A = new K(); out = A.createGain(); const q = A.createDynamicsCompressor(); out.connect(q); q.connect(A.destination); } out.gain.value = .9; A.resume?.();
}
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
function bar(n, at, len, g, type = "sine") { const t = A.currentTime + .01 + at, o = A.createOscillator(), a = A.createGain(), f = A.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = type === "sine" ? 9000 : 700; o.type = type; o.frequency.value = hz(n); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + (type === "sine" ? .004 : .03)); a.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(f); f.connect(a); a.connect(out); o.start(t); o.stop(t + len + .05); }
/* a few notes each, in the order they'd say it */
const SAY = { calendar: [67, 71, 74], portrait: [60, 60, 67], clock: [84, 79, 84, 79], desk: [48, 50, 51], lamp: [79, 83], pot: [62, 58], lunch: [55, 54], pens: [76, 74, 76, 74], chair: [91, 88, 91], jacket: [64, 67, 72], plant: [60, 57, 53], dog: [72, 76, 72], cat: [69, 68] };
export const talk = (id) => { if (A && on) (SAY[id] || [72]).forEach((n, i) => bar(n, i * .11, .5, .3, n < 56 ? "sawtooth" : "sine")); };
export const good = () => { if (A && on) [60, 64, 67, 72].forEach((n, i) => bar(n, i * .09, .9, .26)); };
