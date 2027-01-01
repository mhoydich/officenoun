/* every block makes a noise. which note it is depends on the last number on it */
let ac, out; const STEP = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
export function wake() { try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch {} ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (!out) { out = ac.createGain(); out.gain.value = .5; const d = ac.createDynamicsCompressor(); out.connect(d); d.connect(ac.destination); } ac.resume(); }
export function hush() { ac?.suspend(); }
const ping = (f, v, len, type = "triangle", at = 0) => { if (!ac || ac.state !== "running") return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .05); };
export const block = (n, tone, slow) => { const f = tone / 2 * 2 ** (STEP[n % 10] / 12); ping(f, slow ? .5 : .26, slow ? 1.5 : .22); if (slow) ping(f * 2.01, .12, .9, "sine"); };
export const caught = (grade) => { const a = grade > 1 ? [523, 659, 784, 1047, 1319] : grade ? [523, 659, 784, 1047] : [523, 784]; a.forEach((f, i) => ping(f, .4, .5, "triangle", i * .075)); };
