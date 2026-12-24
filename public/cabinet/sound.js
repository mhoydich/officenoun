/* the noise it makes. all of it made here: a small wheezy reed organ, wood and tin for the drawers,
   and what a cabinet sounds like going over. the same code plays it live and records it for filming. */
import { OPEN, SHUT, FALL, UP, STOOD, bend } from "./motion.js";
import { hz } from "./rules.js";

export function instrument(ctx) {
  const limit = ctx.createDynamicsCompressor();
  limit.threshold.value = -9; limit.knee.value = 0; limit.ratio.value = 20; limit.attack.value = .003; limit.release.value = .2;
  const out = ctx.createGain(); out.gain.value = .9; limit.connect(out).connect(ctx.destination);
  const organ = ctx.createGain(); organ.gain.value = .3; organ.connect(limit);
  const knocks = ctx.createGain(); knocks.gain.value = .8; knocks.connect(limit);
  /* half a second of hiss, the same every time */
  const hiss = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate), data = hiss.getChannelData(0);
  for (let i = 0, a = 7; i < data.length; i++) { a = (a * 48271) % 2147483647; data[i] = a / 1073741823.5 - 1; }
  const noise = (when, to) => { const n = ctx.createBufferSource(); n.buffer = hiss; n.loop = true; n.start(when); n.stop(to); return n; };
  const gain = (value) => { const g = ctx.createGain(); g.gain.value = value; return g; };
  const filter = (type, f, q = .7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const osc = (type, f, when) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.start(when); return o; };
  /* something that hits and dies away */
  const hit = (node, when, level, long, to = knocks) => {
    const g = gain(0); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(level, when + .004); g.gain.setTargetAtTime(0, when + .006, long / 4);
    node.connect(g).connect(to);
  };
  const tone = (type, f, when, level, long, f1) => {
    const o = osc(type, f, when); if (f1) o.frequency.exponentialRampToValueAtTime(f1, when + long); o.stop(when + long * 2); hit(o, when, level, long);
  };
  const dust = (type, f, when, level, long, q) => { const n = noise(when, when + long * 2), b = filter(type, f, q); n.connect(b); hit(b, when, level, long); };

  return {
    ctx,
    /* a reed: two that don't quite agree, one an octave up, a slow tremble and some breath */
    note(m, when, level = 1) {
      const f = hz(m), env = gain(0), trem = gain(1), low = filter("lowpass", Math.min(4200, 500 + f * 5), .6), oscs = [];
      for (const [type, times, much] of [["sawtooth", 1, .34], ["square", 1.0042, .2], ["sawtooth", .9967, .2], ["sine", 2.002, .16]]) {
        const o = osc(type, f * times, when), g = gain(much); o.connect(g).connect(low); oscs.push(o);
      }
      const lfo = osc("sine", 4.6 + (m % 5) * .23, when), depth = gain(.11); lfo.connect(depth).connect(trem.gain); oscs.push(lfo);
      const breath = noise(when, when + 3600), band = filter("bandpass", Math.min(6000, f * 4), 1.4), much = gain(.09); breath.connect(band).connect(much).connect(env);
      low.connect(env).connect(trem).connect(organ);
      /* low ones want more to be heard */
      const loud = level * Math.min(1.5, Math.pow(262 / f, .3));
      env.gain.setValueAtTime(0, when); env.gain.setTargetAtTime(loud, when, .045);
      return {
        bend(cents, at) { for (const o of oscs.slice(0, 4)) o.detune.setTargetAtTime(cents, at, .03); },
        level(v, at) { env.gain.setTargetAtTime(loud / level * v, at, .05); },
        stop(at) { env.gain.setTargetAtTime(0, at, .045); for (const o of oscs) o.stop(at + .4); breath.stop(at + .4); }
      };
    },
    /* so that eight drawers are about as loud as one */
    share(n, at) { organ.gain.setTargetAtTime(.3 / Math.sqrt(Math.max(1, n)), at, .04); },
    /* the runners */
    slide(when, long, shutting) {
      const n = noise(when, when + long + .1), b = filter("bandpass", shutting ? 420 : 620, 1.2), g = gain(0);
      b.frequency.linearRampToValueAtTime(shutting ? 300 : 1100, when + long);
      g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(shutting ? .1 : .16, when + long * .9); g.gain.linearRampToValueAtTime(0, when + long + .02);
      n.connect(b).connect(g).connect(knocks);
    },
    /* arriving: wood, and a little tin */
    open(when, hard = 1) {
      tone("sine", 140, when, .7 * hard, .11, 62);
      dust("lowpass", 700, when, .55 * hard, .05);
      for (const [f, l] of [[1870, .05], [2930, .035], [4410, .018]]) tone("sine", f, when + .004, l * hard, .14);
      /* and the one rattle */
      dust("bandpass", 2300, when + .085, .09 * hard, .03, 3);
    },
    shut(when, hard = 1) { tone("sine", 92, when, .75 * hard, .1, 48); dust("lowpass", 260, when, .7 * hard, .07); },
    creak(when, long) {
      const o = osc("sawtooth", 62, when), b = filter("bandpass", 880, 9), g = gain(0); o.stop(when + long);
      for (let i = 0, t = when; t < when + long - .05; i++) {
        t += .05 + ((i * 37) % 11) / 90;
        o.frequency.setValueAtTime(48 + ((i * 53) % 41) + (t - when) * 16, t); g.gain.setTargetAtTime(i % 3 === 2 ? .04 : .2 + (t - when) * .12, t, .012);
      }
      o.connect(b).connect(g).connect(knocks);
    },
    crash(when) {
      tone("sine", 90, when, 1.2, .5, 30);
      dust("lowpass", 1600, when, 1, .4);
      dust("highpass", 2500, when, .3, .25);
      for (const [f, at, l] of [[311, 0, .25], [523, .01, .18], [857, .02, .14], [1330, .07, .1], [2210, .13, .07]]) tone("triangle", f, when + at, l, .5);
      for (const at of [.16, .31, .55]) { dust("lowpass", 500, when + at, .5 - at * .5, .09); tone("sine", 70, when + at, .5 - at * .5, .1, 45); }
    }
  };
}

/* plays whatever's happened in the sim since last time. `at(t)` turns the sim's seconds into the context's */
export function player(inst) {
  const voices = new Map();
  let notes = 0, stops = 0, falls = 0;
  return {
    feed(s, at) {
      const now = at(s.t);
      for (; notes < s.notes.length; notes++) { const n = s.notes[notes]; voices.set(n, { v: inst.note(n.m, at(n.on), n.level), levels: 0 }); }
      let sounding = 0;
      for (const [n, h] of voices) {
        for (; h.levels < (n.levels?.length || 0); h.levels++) h.v.level(n.levels[h.levels][1], at(n.levels[h.levels][0]));
        if (n.off !== undefined && n.off <= s.t) { h.v.stop(at(n.off)); voices.delete(n); continue; }
        h.v.bend(bend(s), now); sounding++;
      }
      inst.share(sounding, now);
      for (; stops < s.stops.length; stops++) {
        const k = s.stops[stops];
        if (k.hard < .02) continue;
        const long = k.kind === "open" ? OPEN : SHUT;
        inst.slide(at(k.t - long), long, k.kind === "shut");
        inst[k.kind](at(k.t), Math.min(1, .4 + k.hard * .6));
      }
      for (; falls < s.falls.length; falls++) {
        const f = s.falls[falls];
        inst.creak(at(f.t0), FALL);
        inst.crash(at(f.t0 + FALL));
        inst.creak(at(f.t0 + UP), STOOD - UP - .3);
        inst.shut(at(f.t0 + STOOD), 1);
      }
    },
    hush(at) { for (const [, h] of voices) h.v.stop(at); voices.clear(); }
  };
}

export function wav(buffer) {
  const data = buffer.getChannelData(0), n = data.length, v = new DataView(new ArrayBuffer(44 + n * 2));
  const word = (at, s) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  word(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); word(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, buffer.sampleRate, true); v.setUint32(28, buffer.sampleRate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); word(36, "data"); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, data[i])) * 32767, true);
  return new Blob([v.buffer], { type: "audio/wav" });
}
