/* a bell, a clock and nothing else. it's all made here, there's no recording */
let C, out, keep;
export const wake = () => {
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
  if (!C) { try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { /* then it's up to the switch on the side */ } C = new A(); out = C.createDynamicsCompressor(); out.threshold.value = -10; out.ratio.value = 6; out.connect(C.destination);
    /* something very quiet, so the phone doesn't decide we've finished */ const b = C.createBuffer(1, C.sampleRate, C.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (i % 2 ? 1 : -1) * 1e-5; keep = C.createBufferSource(); keep.buffer = b; keep.loop = true; keep.connect(out); keep.start(); }
  if (C.state !== "running") C.resume().catch(() => {}); return C;
};
const tone = (bus, at, f, g, len, type = "sine") => { const o = C.createOscillator(), a = C.createGain(); o.type = type; o.frequency.value = f; a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(g, at + .004); a.gain.exponentialRampToValueAtTime(1e-4, at + len); o.connect(a); a.connect(bus); o.start(at); o.stop(at + len + .02); };
const ring = (bus, at) => { for (const [r, g, l] of [[.5, .16, 4.2], [1, .3, 3.6], [1.19, .18, 2.8], [1.5, .1, 2.2], [2, .21, 2.4], [2.51, .07, 1.5], [3.01, .08, 1.2], [4.16, .05, .8], [5.43, .03, .6]]) tone(bus, at, 196 * r, g, l); };
/* ring everything from t onward. at is where t happens on the sound clock */
export const play = (t, at) => { if (!C) return null; const bus = C.createGain(); bus.connect(out); const on = (s) => at + (s - t); for (let i = 0; i < 10; i++) if (i >= t) tone(bus, on(i), i % 2 ? 1500 : 1900, .05 + .006 * i, .06, "triangle"); for (let i = 0; i < 12; i++) if (10 + i * 3 >= t - .05) ring(bus, Math.max(C.currentTime, on(10 + i * 3))); return bus; };
export const hush = (bus) => { if (!bus || !C) return; bus.gain.setValueAtTime(bus.gain.value, C.currentTime); bus.gain.linearRampToValueAtTime(0, C.currentTime + .15); setTimeout(() => bus.disconnect(), 400); };
export const tap = () => { if (C) tone(out, C.currentTime + .02, 1500, .06, .07, "triangle"); };
