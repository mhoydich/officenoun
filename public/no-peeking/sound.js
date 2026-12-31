// Small sounds: a tick for trying a part on, the towel landing, the towel coming off, and one note from each of you.
export class Sound {
  constructor() { this.off = false; }
  wake() { if (this.off) return null; try { this.c ||= new (window.AudioContext || window.webkitAudioContext)(); if (this.c.state === 'suspended') this.c.resume(); if (!this.out) { this.out = this.c.createGain(); this.out.gain.value = 0.5; this.out.connect(this.c.destination); } return this.c; } catch { this.off = true; return null; } }
  _noise(secs, from, to, loud, wait = 0, q = 0.8) {
    const c = this.wake(); if (!c) return; const n = Math.floor(c.sampleRate * secs), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let l = 0;
    for (let i = 0; i < n; i += 1) { l = l * 0.55 + (Math.random() * 2 - 1) * 0.45; d[i] = l; }
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + wait; s.buffer = b; f.type = 'lowpass'; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + secs);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + secs * 0.18); g.gain.exponentialRampToValueAtTime(0.0001, t + secs); s.connect(f).connect(g).connect(this.out); s.start(t); s.stop(t + secs);
  }
  _note(hz, wait = 0, long = 0.5, loud = 0.2, type = 'triangle') {
    const c = this.wake(); if (!c) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + wait; o.type = type; o.frequency.value = hz; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + long); o.connect(g).connect(this.out); o.start(t); o.stop(t + long + 0.05);
  }
  tick(i = 0) { this._note(520 + (i % 7) * 46, 0, 0.09, 0.1); this._noise(0.03, 3200, 900, 0.1); }
  land() { this._noise(0.5, 1500, 160, 0.55, 0.16); this._note(92, 0.3, 0.22, 0.16, 'sine'); }
  under() { this._noise(0.34, 700, 2400, 0.28); this._noise(0.42, 1500, 200, 0.42, 0.72); }
  tug() { this._noise(0.16, 1100, 2600, 0.16); }
  off_() { this._noise(0.62, 900, 4200, 0.5); }
  ta(n = 4) { [261.63, 329.63, 392, 523.25].slice(0, n).forEach((h, i) => { this._note(h, 0.1 + i * 0.13, 1.5 - i * 0.13, 0.2); this._note(h * 2, 0.1 + i * 0.13, 0.5, 0.05, 'sine'); }); }
}
