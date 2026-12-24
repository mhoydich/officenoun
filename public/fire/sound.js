/* the sound, all made here: the low breathing of it, crackle, and a soft whoosh when a sheet catches. off until tapped. */
export function makeSound() {
  const A = window.AudioContext || window.webkitAudioContext;
  if (!A) return null;
  const ac = new A(), out = ac.createGain(); out.gain.value = .8; out.connect(ac.destination);
  const rate = ac.sampleRate;
  const buffer = (seconds, each) => { const b = ac.createBuffer(1, Math.ceil(rate * seconds), rate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = each(i, d.length); return b; };
  let last = 0;
  const brown = buffer(4, () => { last = (last + (Math.random() * 2 - 1) * .02) / 1.02; return last * 3.2; }), white = buffer(2, () => Math.random() * 2 - 1);
  const clicks = Array.from({ length: 14 }, () => { const tau = .0006 + Math.random() * .004; return buffer(.03, (i, n) => (Math.random() * 2 - 1) * Math.exp(-i / rate / tau) * Math.min(1, (n - i) / 60)); });
  function play(buf, { at = ac.currentTime, type = "lowpass", freq = 1000, q = .7, gain = .1, loop = false } = {}) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = buf; s.loop = loop; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = gain;
    s.connect(f); f.connect(g); g.connect(out); s.start(at); return { s, f, g };
  }
  play(brown, { freq: 230, gain: .3, loop: true });
  play(white, { type: "bandpass", freq: 520, q: .8, gain: .012, loop: true });
  let ahead = 0;
  const crackle = (at, gain) => play(clicks[Math.random() * clicks.length | 0], { at, type: "highpass", freq: 700 + Math.random() * 2600, gain });
  function schedule() {
    ahead = Math.max(ahead, ac.currentTime);
    while (ahead < ac.currentTime + .4) {
      ahead += -Math.log(1 - Math.random()) * .22;
      const loud = .05 * Math.exp((Math.random() - .5) * 2.4);
      for (let i = 0, n = 1 + Math.random() * 4 | 0; i < n; i++) crackle(ahead + Math.random() * .2, Math.min(.3, loud * (.4 + Math.random())));
    }
  }
  let timer = 0;
  return {
    on() { ac.resume(); ahead = 0; clearInterval(timer); timer = setInterval(schedule, 150); schedule(); },
    off() { clearInterval(timer); ac.suspend(); },
    catches() {
      if (ac.state !== "running") return;
      const t = ac.currentTime, w = play(white, { type: "bandpass", freq: 300, q: .9, gain: 0, loop: true });
      w.f.frequency.setValueAtTime(260, t); w.f.frequency.exponentialRampToValueAtTime(2200, t + .8); w.f.frequency.exponentialRampToValueAtTime(500, t + 2.6);
      w.g.gain.setValueAtTime(.0001, t); w.g.gain.exponentialRampToValueAtTime(.13, t + .7); w.g.gain.exponentialRampToValueAtTime(.0001, t + 2.7); w.s.stop(t + 2.8);
      for (let i = 0; i < 130; i++) { const u = Math.random() ** 1.4 * 2.6; crackle(t + u, .16 * Math.random() ** 2 * (1 - u / 3)); }
    }
  };
}
