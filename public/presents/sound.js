/* nothing here makes a noise until somebody has tapped something. */
let ac = null;
function ctx() {
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === "suspended") ac.resume().catch(() => {});
    return ac;
  } catch { return null; }
}
function ping(a, to, freq, at, length, level, type = "sine") {
  const o = a.createOscillator(), v = a.createGain();
  o.type = type; o.frequency.value = freq;
  v.gain.setValueAtTime(0.0001, at); v.gain.exponentialRampToValueAtTime(level, at + 0.006); v.gain.exponentialRampToValueAtTime(0.0001, at + length);
  o.connect(v).connect(to); o.start(at); o.stop(at + length + 0.02);
}
/* something glassy, heard through cardboard */
export function rattle() {
  const a = ctx(); if (!a) return;
  const low = a.createBiquadFilter(); low.type = "lowpass"; low.frequency.value = 1500; low.connect(a.destination);
  const t = a.currentTime;
  for (let i = 0; i < 5; i++) {
    const at = t + i * 0.058 + Math.random() * 0.025;
    ping(a, low, 150 + Math.random() * 60, at, 0.07, 0.22, "triangle");
    ping(a, low, 940 + Math.random() * 520, at + 0.008, 0.09, 0.07);
  }
}
export function rustle(long = 0.3) {
  const a = ctx(); if (!a) return;
  const n = a.createBuffer(1, Math.floor(a.sampleRate * long), a.sampleRate), d = n.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.06 ? 1 : 0.18) * (1 - i / d.length);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), v = a.createGain();
  s.buffer = n; f.type = "highpass"; f.frequency.value = 1400; v.gain.value = 0.16;
  s.connect(f).connect(v).connect(a.destination); s.start();
}

/* deck the halls (nos galan, an old welsh tune). note, beats. */
const N = { B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880, B5: 987.77, C6: 1046.5 };
const A = "G5 1.5,F5 .5,E5 1,D5 1,C5 1,D5 1,E5 1,C5 1,D5 .5,E5 .5,F5 .5,D5 .5,E5 1.5,D5 .5,C5 1,B4 1,C5 2";
const B = "D5 1.5,E5 .5,F5 1,D5 1,E5 1.5,F5 .5,G5 1,D5 1,E5 .5,Fs5 .5,G5 1,A5 .5,B5 .5,C6 1,B5 1,A5 1,G5 2";
const C = "G5 1.5,F5 .5,E5 1,D5 1,C5 1,D5 1,E5 1,C5 1,A5 .5,A5 .5,A5 .5,A5 .5,G5 1.5,F5 .5,E5 1,D5 1,C5 2";
export const TUNE = [A, A, B, C].join(",").split(",").map((s) => { const [n, b] = s.split(" "); return [N[n], Number(b)]; });

let box = null;
export function stopTune() { if (box) { box.gain.disconnect(); clearTimeout(box.timer); box = null; } }
/* once through, running down as the spring does. says how many seconds it'll take. */
export function playTune(done) {
  const a = ctx(); if (!a) return 0;
  stopTune();
  const gain = a.createGain(); gain.gain.value = 0.85; gain.connect(a.destination);
  let t = a.currentTime + 0.12;
  TUNE.forEach(([f, beats], i) => {
    const u = i / (TUNE.length - 1), beat = 0.3 * (1 + 0.16 * u + 1.25 * u ** 7);
    ping(a, gain, f, t, 1.5, 0.13); ping(a, gain, f * 2.0, t, 0.5, 0.028); ping(a, gain, f * 5.43, t, 0.11, 0.016);
    t += beat * beats;
  });
  const secs = t - a.currentTime + 0.6;
  box = { gain, timer: setTimeout(() => { box = null; done?.(); }, secs * 1000) };
  return secs;
}
