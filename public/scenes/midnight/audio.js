import { seconds, events } from './timeline.js';
const TAU = 2 * Math.PI;
// Event-local deterministic noise also makes independently rendered chunks identical.
function noise(i, seed) {
  let n = Math.imul(i + seed, 1597334677); n ^= n >>> 16;
  return (n >>> 0) / 2147483648 - 1;
}
export function sample(e, age, rate) {
  if (age <= 0 || age >= e.duration || !e.gain) return 0;
  const attack = Math.min(1, age / .012), release = Math.min(1, (e.duration - age) / .05);
  const env = attack * attack * release * release;
  const f = 440 * 2 ** ((e.midi - 69) / 12), p = TAU * f * age;
  const partial = (ratio, gain) => f * ratio < rate * .45 ? Math.sin(p * ratio) * gain : 0;
  const ring = partial(1, .72) + partial(2.01, .18) + partial(3.97, .07);
  let v;
  if (['phone', 'bell', 'typebell', 'gift', 'send'].includes(e.kind)) {
    v = ring * Math.exp(-age * (e.kind === 'phone' ? 3 : 5));
  } else if (e.kind === 'kettle') {
    v = (partial(1, .82) + partial(2, .1)) * Math.sin(Math.PI * age / e.duration);
  } else if (e.kind === 'firework' || e.kind === 'sweep' || e.kind === 'chain') {
    v = (noise(Math.floor(age * rate / 6), Math.round(e.at * 100)) * .35 + partial(.25, .2)) * Math.sin(Math.PI * age / e.duration) ** 2;
  } else {
    v = (noise(Math.floor(age * rate), Math.round(e.at * 100)) * .45 + partial(1, .3)) * Math.exp(-age * (e.kind === 'midnight' ? 6 : 30));
  }
  return v * env * e.gain;
}
export function renderAudio(rate, start = 0, duration = seconds) {
  if (!Number.isInteger(rate) || rate < 1000 || rate > 192000) throw new RangeError('sample rate must be an integer from 1000 to 192000');
  if (!Number.isFinite(start) || !Number.isFinite(duration) || start < 0 || duration < 0 || start + duration > seconds) throw new RangeError('audio range outside scene');
  const offset = Math.round(start * rate), length = Math.round(duration * rate);
  const left = new Float32Array(length), right = new Float32Array(length);
  for (const e of events) {
    if (!e.gain || e.at >= start + duration || e.at + e.duration <= start) continue;
    const first = Math.max(offset, Math.ceil(e.at * rate)), last = Math.min(offset + length, Math.ceil((e.at + e.duration) * rate));
    const l = Math.sqrt((1 - e.pan) / 2), r = Math.sqrt((1 + e.pan) / 2);
    for (let i = first; i < last; i++) {
      const v = sample(e, i / rate - e.at, rate);
      left[i - offset] += v * l; right[i - offset] += v * r;
    }
  }
  return { left, right };
}
export const sound = rate => renderAudio(rate);
