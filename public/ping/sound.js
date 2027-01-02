/* Every sound is made here from a sine wave. Nothing is recorded, and there's no echo on a signal. */

export function sound() {
  let ctx = null;
  const get = () => {
    if (!ctx) { const Make = window.AudioContext || window.webkitAudioContext; if (!Make) return null; ctx = new Make(); }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  };
  const tone = (hz, at, len, loud) => {
    const c = get(); if (!c) return;
    const osc = c.createOscillator(), gain = c.createGain(), t = c.currentTime + at;
    osc.type = "sine"; osc.frequency.value = hz;
    gain.gain.setValueAtTime(0.0001, t); gain.gain.exponentialRampToValueAtTime(loud, t + 0.008); gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.connect(gain); gain.connect(c.destination); osc.start(t); osc.stop(t + len + 0.03);
  };
  return {
    ping: (at = 0) => { tone(880, at, 0.34, 0.22); tone(1320, at, 0.2, 0.07); },
    long: () => { tone(660, 0, 0.3, 0.2); tone(880, 0.22, 0.6, 0.22); tone(1320, 0.22, 0.3, 0.06); },
    beep: (len) => tone(700, 0, Math.max(0.06, len), 0.18),
  };
}
