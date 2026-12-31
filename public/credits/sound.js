/* a projector, a theatre organ playing a waltz of ours, and people who clap. the phone makes all of it */
let A = null, out, room, trem; const NT = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, hz = (n) => 440 * 2 ** ((NT[n[0]] + (n.includes("#") ? 1 : n.includes("b") ? -1 : 0) - 9) / 12 + Number(n.at(-1)) - 4);
const Q = 60 / 126, CH = "F F Dm Dm Gm C7 F C7 F A7 Dm Bb F C7 F F".split(" "), BASS = { F: "F2", Dm: "D2", Gm: "G2", C7: "C2", A7: "A2", Bb: "Bb2" }, TRI = { F: "A3 C4 F4", Dm: "A3 D4 F4", Gm: "Bb3 D4 G4", C7: "Bb3 C4 E4", A7: "G3 C#4 E4", Bb: "Bb3 D4 F4" };
const TUNE = "C5 2 A4 1 C5 2 F5 1 E5 2 D5 1 D5 3 Bb4 2 G4 1 Bb4 2 E5 1 D5 2 C5 1 C5 3 C5 2 F5 1 G5 2 E5 1 F5 2 A5 1 G5 1 F5 1 D5 1 C5 2 A4 1 G4 2 E5 1 F5 3 F5 2 - 1".split(" ");
let vox, flute, bass, noise;
export function wake() {
  try {
    if (!A) {
      A = new (window.AudioContext || window.webkitAudioContext)(); out = A.createDynamicsCompressor(); out.threshold.value = -15; out.connect(A.destination); const n = A.sampleRate * 1.4 | 0, b = A.createBuffer(2, n, A.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 6); } const v = A.createConvolver(); v.buffer = b; room = A.createGain(); room.gain.value = .3; room.connect(v); v.connect(out);
      const w = (h) => A.createPeriodicWave(new Float32Array(h.length + 1), new Float32Array([0, ...h])); vox = w([.5, .75, 1, .62, .5, .22, .16, .1]); flute = w([1, .16, .05]); bass = w([1, .4, .12]); trem = A.createOscillator(); trem.frequency.value = 6.1; trem.start();
      noise = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (A.state !== "running") A.resume(); return true;
  } catch { A = null; return false; }
}
let run = null;
function pipe(bus, t, f, d, g, wave) { const o = A.createOscillator(), e = A.createGain(), k = A.createGain(); o.setPeriodicWave(wave); o.frequency.value = f; k.gain.value = f * .0055; trem.connect(k); k.connect(o.frequency); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + .022); e.gain.setValueAtTime(g, t + d); e.gain.linearRampToValueAtTime(0, t + d + .1); o.connect(e); e.connect(bus); o.start(t); o.stop(t + d + .12); }
function clap(bus, t, g, f) { const s = A.createBufferSource(), q = A.createBiquadFilter(), e = A.createGain(); s.buffer = noise; q.type = "bandpass"; q.frequency.value = f; q.Q.value = 1.1; e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(.0001, t + .04); s.connect(q); q.connect(e); e.connect(bus); s.start(t, Math.random() * 1.8, .05); }
/* plays from now until `long` seconds from now. `claps` is [[when, how much, for how long]] */
export function play(long, claps) {
  hush(); if (!A) return; const T = A.currentTime + .06, bus = A.createGain(); bus.gain.value = .9; bus.connect(out); bus.connect(room); run = bus;
  const p = A.createBufferSource(), b = A.createBuffer(1, A.sampleRate, A.sampleRate), d = b.getChannelData(0); for (let k = 0; k < 24; k++) { const at = Math.floor(k / 24 * d.length); for (let i = 0; i < 700; i++) d[at + i] += (Math.random() * 2 - 1) * Math.exp(-i / 170) * (.75 + .25 * Math.random()); } p.buffer = b; p.loop = true; const q = A.createBiquadFilter(), pg = A.createGain(); q.type = "bandpass"; q.frequency.value = 1700; q.Q.value = .5; pg.gain.value = .05; p.connect(q); q.connect(pg); pg.connect(bus); p.start(T); p.stop(T + long + .4);
  let z = T + .4, n = 0; const stop = T + long - .3; for (; z < stop; z += 3 * Q, n++) { const c = CH[n % 16]; pipe(bus, z, hz(BASS[c]), Q * .9, .13, bass); for (const k of [1, 2]) if (z + k * Q < stop) for (const x of TRI[c].split(" ")) pipe(bus, z + k * Q, hz(x), Q * .4, .03, vox); }
  z = T + .4; for (let i = 0; z < stop; i = (i + 2) % TUNE.length) { const l = Number(TUNE[i + 1]) * Q; if (TUNE[i] !== "-") { const f = hz(TUNE[i]), g = Math.min(l * .94, stop - z); pipe(bus, z, f, g, .05, vox); pipe(bus, z, f * 2, g, .05, flute); } z += l; }
  for (const [at, g, len] of claps || []) for (let k = 0; k < 12 + 22 * g; k++) { let q2 = T + at + Math.random() * .5; const r = 1 / (3.6 + Math.random() * 2), e = T + at + len * (.62 + Math.random() * .4), v = .16 * g * (.4 + .6 * Math.random()), f = 900 + Math.random() * 1400; while (q2 < e) { clap(bus, q2, Math.max(.001, v * Math.min(1, (e - q2) / .6)), f); q2 += r * (.92 + .16 * Math.random()); } }
}
export function hush() { if (run && A) { try { run.gain.setTargetAtTime(0, A.currentTime, .08); const r = run; setTimeout(() => r.disconnect(), 600); } catch { /* fine */ } run = null; } }
