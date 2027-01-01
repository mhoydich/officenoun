/* one bell at the start, and a better one if you finish early. nothing unless you ask for it */
let A = null, out = null; export let on = false;
export const wake = (yes) => { on = yes; if (!yes) return; try { if (!A) { if (navigator.audioSession) navigator.audioSession.type = "playback"; A = new (window.AudioContext || window.webkitAudioContext)(); out = A.createGain(); out.gain.value = .6; out.connect(A.destination); } if (A.state !== "running") A.resume(); } catch { A = null; } };
const bell = (at, hz, l, g) => { for (const [m, a, k] of [[1, 1, 1], [2.76, .28, .4], [5.4, .1, .2]]) { const o = A.createOscillator(), e = A.createGain(); o.frequency.value = hz * m; e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(g * a, at + .006); e.gain.exponentialRampToValueAtTime(.0006, at + l * k); o.connect(e); e.connect(out); o.start(at); o.stop(at + l * k + .02); } };
export const ding = () => { if (!A || !on) return; bell(A.currentTime + .02, 1174.7, 1.8, .5); };
export const early = () => { if (!A || !on) return; const t = A.currentTime + .02; [783.99, 987.77, 1174.7, 1568].forEach((f, i) => bell(t + i * .1, f, 1.6, .34)); };
