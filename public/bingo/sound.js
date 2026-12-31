/* two noises: a small pop, and one of those paper horns that unrolls. made here, from nothing. CC0 */
let ctx = null, off = false;
export const mute = () => (off = !off);
const hush = (n = 1) => { const b = ctx.createBuffer(1, ctx.sampleRate * n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
function tone(type, from, to, at, long, loud) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + long * .7); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + .012); g.gain.exponentialRampToValueAtTime(.0008, at + long); o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + long + .05); }
export function play(what) {
  if (off) return;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume?.(); const t = ctx.currentTime + .01;
    tone("sine", 330, 720, t, .13, .16); if (what !== "line") return;
    const o = ctx.createOscillator(), w = ctx.createOscillator(), d = ctx.createGain(), f = ctx.createBiquadFilter(), g = ctx.createGain(), n = ctx.createBufferSource(), ng = ctx.createGain(); /* the horn */
    o.type = "sawtooth"; o.frequency.setValueAtTime(392, t + .16); o.frequency.linearRampToValueAtTime(466, t + .3); o.frequency.setValueAtTime(466, t + .8); o.frequency.linearRampToValueAtTime(330, t + 1.15); w.frequency.value = 27; d.gain.value = 16; w.connect(d).connect(o.frequency); f.type = "bandpass"; f.frequency.value = 1150; f.Q.value = .8;
    g.gain.setValueAtTime(0, t + .14); g.gain.linearRampToValueAtTime(.2, t + .24); g.gain.setValueAtTime(.2, t + .85); g.gain.linearRampToValueAtTime(0, t + 1.18); o.connect(f); n.buffer = hush(1.2); ng.gain.value = .22; n.connect(ng).connect(f); f.connect(g).connect(ctx.destination); for (const s of [o, w, n]) { s.start(t + .14); s.stop(t + 1.2); }
    [523, 659, 784, 1047].forEach((q, i) => tone("triangle", q, q, t + 1.1 + i * .1, .5, .12));
  } catch { /* no sound, then */ }
}
