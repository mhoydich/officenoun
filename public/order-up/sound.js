/* the bell on the counter. it's all made here, there's no recording */
let C, out, keep;
export const wake = () => {
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
  if (!C) { try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { /* then it's up to the switch on the side */ } C = new A(); out = C.createDynamicsCompressor(); out.threshold.value = -10; out.ratio.value = 6; out.connect(C.destination);
    /* something very quiet, so the phone doesn't decide we've finished */ const b = C.createBuffer(1, C.sampleRate, C.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (i % 2 ? 1 : -1) * 1e-5; keep = C.createBufferSource(); keep.buffer = b; keep.loop = true; keep.connect(out); keep.start(); }
  if (C.state !== "running") C.resume().catch(() => {}); return C;
};
const tone = (at, f, g, len, type = "sine") => { const o = C.createOscillator(), a = C.createGain(); o.type = type; o.frequency.value = f; a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(g, at + .003); a.gain.exponentialRampToValueAtTime(1e-4, at + len); o.connect(a); a.connect(out); o.start(at); o.stop(at + len + .02); };
const ding = (at, g = 1) => { for (const [f, v, l] of [[1397, .2, 1.9], [2810, .12, 1.3], [4190, .07, .8], [5900, .03, .4]]) tone(at, f, v * g, l); };
export const tap = () => { if (C) tone(C.currentTime + .02, 1500, .06, .07, "triangle"); };
/* one of them goes in: ding ding */
export const go = () => { if (!C) return; const t = C.currentTime + .03; ding(t); ding(t + .24, .8); };
/* all of it's ready */
export const up = () => { if (!C) return; const t = C.currentTime + .03; for (let i = 0; i < 5; i++) ding(t + i * .2, 1); for (let i = 0; i < 3; i++) tone(t + i * .27, 1046.5, .09, .2, "square"); [349, 440, 523, 698].forEach((f, i) => tone(t + 1.1 + i * .09, f, .12, 1.8, "triangle")); };
