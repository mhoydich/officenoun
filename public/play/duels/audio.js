// Shared physical-modeling Web Audio synthesizer for 1v1 Sound Duels. CC0.
// Zero network requests, zero samples, click-free envelopes, master compressor.

let ctx = null;
let master = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function setMuted(next) {
  muted = Boolean(next);
  if (master && ctx) {
    master.gain.setTargetAtTime(muted ? 0.0001 : 0.85, ctx.currentTime, 0.015);
  }
  return muted;
}

export function ensureAudio() {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) {
    ctx = new Ctor();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.knee.value = 18;
    comp.ratio.value = 6;
    comp.attack.value = 0.004;
    comp.release.value = 0.14;
    master = ctx.createGain();
    master.gain.value = muted ? 0.0001 : 0.85;
    master.connect(comp);
    comp.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function connectPanned(audio, node, pan = 0) {
  const clamped = Math.max(-1, Math.min(1, pan));
  if (typeof audio.createStereoPanner === 'function') {
    const panner = audio.createStereoPanner();
    panner.pan.value = clamped;
    node.connect(panner);
    panner.connect(master);
    return panner;
  }
  node.connect(master);
  return node;
}

// 0: brass desk bell, 1: mahogany woodblock, 2: glass coffee mug, 3: steel tuning fork
export const RESONATORS = Object.freeze([
  Object.freeze({ id: 0, name: 'Bell', note: 'C5', freq: 523.25 }),
  Object.freeze({ id: 1, name: 'Block', note: 'D5', freq: 587.33 }),
  Object.freeze({ id: 2, name: 'Mug', note: 'E5', freq: 659.25 }),
  Object.freeze({ id: 3, name: 'Fork', note: 'G5', freq: 783.99 }),
]);

export function playResonator(index, { pan = 0, gain = 0.34, when = 0 } = {}) {
  if (muted) return;
  const audio = ensureAudio();
  if (!audio) return;
  const spec = RESONATORS[index % RESONATORS.length];
  const t = Math.max(audio.currentTime, when || audio.currentTime);
  const out = audio.createGain();
  out.gain.value = gain;
  connectPanned(audio, out, pan);

  if (spec.id === 0) {
    // Brass desk bell: metallic inharmonic partials + bright strike
    const ratios = [1, 2.756, 5.404];
    const amps = [0.62, 0.28, 0.12];
    const decays = [0.58, 0.28, 0.12];
    ratios.forEach((r, i) => {
      const osc = audio.createOscillator();
      const env = audio.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(spec.freq * r, t);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(amps[i], t + 0.003);
      env.gain.exponentialRampToValueAtTime(0.0001, t + decays[i]);
      osc.connect(env);
      env.connect(out);
      osc.start(t);
      osc.stop(t + decays[i] + 0.02);
    });
  } else if (spec.id === 1) {
    // Mahogany woodblock: hollow dual-mode body resonance
    const ratios = [1, 1.58];
    const amps = [0.7, 0.35];
    ratios.forEach((r, i) => {
      const osc = audio.createOscillator();
      const env = audio.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(spec.freq * r * 1.03, t);
      osc.frequency.exponentialRampToValueAtTime(spec.freq * r, t + 0.018);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(amps[i], t + 0.002);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      osc.connect(env);
      env.connect(out);
      osc.start(t);
      osc.stop(t + 0.13);
    });
  } else if (spec.id === 2) {
    // Glass coffee mug: crisp ceramic ping + shimmer overtone
    const ratios = [1, 2.318];
    const amps = [0.58, 0.24];
    const decays = [0.36, 0.16];
    ratios.forEach((r, i) => {
      const osc = audio.createOscillator();
      const env = audio.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(spec.freq * r, t);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(amps[i], t + 0.0025);
      env.gain.exponentialRampToValueAtTime(0.0001, t + decays[i]);
      osc.connect(env);
      env.connect(out);
      osc.start(t);
      osc.stop(t + decays[i] + 0.02);
    });
  } else {
    // Steel tuning fork: pure sustained fundamental + subtle octave ping
    const osc = audio.createOscillator();
    const env = audio.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(spec.freq, t);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.55, t + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);
    osc.connect(env);
    env.connect(out);
    osc.start(t);
    osc.stop(t + 0.75);
  }
}

export function playSonarTick({ pan = 0, proximity = 0, timbre = 'wood', inZone = false } = {}) {
  if (muted) return;
  const audio = ensureAudio();
  if (!audio) return;
  const t = audio.currentTime;
  const baseHz = timbre === 'glass' ? 560 : timbre === 'bell' ? 420 : 310;
  const freq = baseHz + proximity * 390 + (inZone ? 140 : 0);

  const osc = audio.createOscillator();
  const env = audio.createGain();
  osc.type = inZone ? 'triangle' : 'sine';
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(freq * (inZone ? 1.06 : 0.96), t + 0.055);

  const peak = inZone ? 0.28 : 0.12 + proximity * 0.12;
  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(peak, t + 0.003);
  env.gain.exponentialRampToValueAtTime(0.0001, t + (inZone ? 0.075 : 0.05));

  osc.connect(env);
  connectPanned(audio, env, pan);
  osc.start(t);
  osc.stop(t + 0.09);
}

export function playStrike({ pan = 0, quality = 'good', timbre = 'wood' } = {}) {
  if (muted) return;
  const idx = timbre === 'glass' ? 2 : timbre === 'bell' ? 0 : 1;
  playResonator(idx, { pan, gain: quality === 'perfect' ? 0.48 : 0.34 });
  if (quality === 'perfect') {
    playResonator(3, { pan, gain: 0.24 });
  }
}

export function playKeyClack(pan = 0) {
  if (muted) return;
  const audio = ensureAudio();
  if (!audio) return;
  const t = audio.currentTime;
  const len = Math.floor(audio.sampleRate * 0.032);
  const buf = audio.createBuffer(1, len, audio.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.22));
  }
  const src = audio.createBufferSource();
  src.buffer = buf;
  const filter = audio.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1850;
  filter.Q.value = 2.4;
  const gain = audio.createGain();
  gain.gain.value = 0.28;
  src.connect(filter);
  filter.connect(gain);
  connectPanned(audio, gain, pan);
  src.start(t);
}

export function playWhiff(pan = 0) {
  if (muted) return;
  const audio = ensureAudio();
  if (!audio) return;
  const t = audio.currentTime;
  const osc = audio.createOscillator();
  const env = audio.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(165, t);
  osc.frequency.exponentialRampToValueAtTime(92, t + 0.14);
  const filter = audio.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(0.22, t + 0.005);
  env.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
  osc.connect(filter);
  filter.connect(env);
  connectPanned(audio, env, pan);
  osc.start(t);
  osc.stop(t + 0.18);
}

export function playTapeGroan(pan = 0) {
  if (muted) return;
  const audio = ensureAudio();
  if (!audio) return;
  const t = audio.currentTime;
  const osc = audio.createOscillator();
  const env = audio.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(240, t);
  osc.frequency.exponentialRampToValueAtTime(64, t + 0.36);
  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(0.32, t + 0.01);
  env.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
  osc.connect(env);
  connectPanned(audio, env, pan);
  osc.start(t);
  osc.stop(t + 0.4);
}

export function playScore(winner, isMatch = false) {
  if (muted) return;
  const audio = ensureAudio();
  if (!audio) return;
  const pan = winner === 1 ? -0.65 : 0.65;
  const notes = isMatch ? [0, 2, 3, 0] : [0, 3];
  const base = audio.currentTime;
  notes.forEach((n, i) => {
    playResonator(n, { pan, gain: isMatch ? 0.32 : 0.28, when: base + i * 0.1 });
  });
}

export function playUnisonBloom(refHz) {
  if (muted) return;
  const audio = ensureAudio();
  if (!audio) return;
  const t = audio.currentTime;
  [2, 3].forEach((mult, i) => {
    const osc = audio.createOscillator();
    const env = audio.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(refHz * mult, t);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(i === 0 ? 0.26 : 0.12, t + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    osc.connect(env);
    connectPanned(audio, env, 0);
    osc.start(t);
    osc.stop(t + 0.58);
  });
}

export function createBeatDrone() {
  let oscRef = null;
  let oscVar = null;
  let gainNode = null;
  let filter = null;
  let active = false;

  return {
    start(refHz, detuneHz) {
      this.stop();
      const audio = ensureAudio();
      if (!audio) return;
      const t = audio.currentTime;
      oscRef = audio.createOscillator();
      oscVar = audio.createOscillator();
      filter = audio.createBiquadFilter();
      gainNode = audio.createGain();

      oscRef.type = 'triangle';
      oscVar.type = 'triangle';
      oscRef.frequency.setValueAtTime(refHz, t);
      oscVar.frequency.setValueAtTime(refHz + detuneHz, t);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(920, t);
      filter.Q.value = 1.4;

      gainNode.gain.setValueAtTime(0.0001, t);
      gainNode.gain.linearRampToValueAtTime(muted ? 0.0001 : 0.22, t + 0.12);

      oscRef.connect(filter);
      oscVar.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(master);

      oscRef.start(t);
      oscVar.start(t);
      active = true;
    },
    update(refHz, detuneHz, locked) {
      if (!active || !ctx || !oscVar || !filter || !gainNode) return;
      const t = ctx.currentTime;
      oscVar.frequency.setTargetAtTime(refHz + detuneHz, t, 0.015);
      filter.frequency.setTargetAtTime(locked ? 2100 : 920, t, 0.02);
      gainNode.gain.setTargetAtTime(muted ? 0.0001 : (locked ? 0.27 : 0.22), t, 0.02);
    },
    stop() {
      if (!active) return;
      active = false;
      try {
        const t = ctx ? ctx.currentTime : 0;
        if (gainNode && ctx) {
          gainNode.gain.cancelScheduledValues(t);
          gainNode.gain.setTargetAtTime(0.0001, t, 0.025);
        }
        const r = oscRef;
        const v = oscVar;
        if (r) r.stop(t + 0.08);
        if (v) v.stop(t + 0.08);
      } catch {
        // Ignore already-stopped nodes.
      }
      oscRef = null;
      oscVar = null;
      gainNode = null;
      filter = null;
    },
  };
}

export function bindSoundToggle(button) {
  if (!button) return;
  const sync = () => {
    button.textContent = muted ? 'sound off' : 'sound on';
    button.setAttribute('aria-pressed', String(!muted));
  };
  sync();
  button.addEventListener('click', () => {
    setMuted(!muted);
    sync();
    if (!muted) {
      ensureAudio();
      playKeyClack(0);
    }
  });
}
