// The building hums — original composition and synthesis, CC0.
export const duration = 64;
export const sampleRate = 22050;
export const voices = ['lift', 'lamps', 'copier', 'fan', 'kettle', 'rain'];
export const floors = { lift: 0, lamps: 0, copier: 1, fan: 1, kettle: 2, rain: 2 };
const notes = [];
const add = (voice, time, midi, length, gain) => notes.push({ voice, floor: floors[voice], time, midi, length, gain });
// Sixteen four-second bars, four four-bar phrases with a small answering figure.
const roots = [45, 48, 41, 43, 45, 48, 41, 40, 45, 48, 41, 43, 45, 43, 40, 45];
roots.forEach((root, bar) => {
  const t = bar * 4;
  add('lift', t, root, 1.4, .22); add('lift', t + 2.5, root + 12, .65, .13);
  [0, 1.5, 3].forEach((beat, i) => add('lamps', t + beat, root + [24, 31, 28][i], .65, .1));
  [1, 3].forEach(beat => add('copier', t + beat, 48, .17, .12));
  for (let i = 0; i < 8; i++) add('fan', t + i * .5, 76, .09, i % 2 ? .025 : .045);
  const phrase = bar % 4 === 3 ? [31, 28, 24] : [24, 26, 31];
  [.5, 2, 3.5].forEach((beat, i) => add('kettle', t + beat, root + phrase[i], .45, .105));
  [.25, 1.25, 2.75, 3.75].forEach((beat, i) => add('rain', t + beat, root + 36 + i * 2, .18, .035));
});
notes.sort((a, b) => a.time - b.time || voices.indexOf(a.voice) - voices.indexOf(b.voice));
export function score() { return notes.map(note => ({ ...note })); }
export function loopTime(t) { return ((t % duration) + duration) % duration; }
export function pulse(voice, t) {
  t = loopTime(t);
  let value = 0;
  for (const n of notes) if (n.voice === voice) {
    const age = loopTime(t - n.time);
    if (age < n.length) value = Math.max(value, 1 - age / n.length);
  }
  return value;
}
// No random generator or oscillator state: a note sample is a pure function.
export function noteSample(n, age, rate = sampleRate) {
  if (age < 0 || age >= n.length) return 0;
  const phase = 2 * Math.PI * 440 * 2 ** ((n.midi - 69) / 12) * age;
  const envelope = Math.min(age / .006, 1) * (1 - age / n.length) ** 2;
  const noise = Math.sin((Math.floor(age * rate) + 1) * 127.1 + n.time * 311.7) * 43758.5453;
  const hiss = (noise - Math.floor(noise)) * 2 - 1;
  let wave;
  switch (n.voice) {
    case 'lift': wave = Math.sin(phase) * .8 + Math.sin(phase * 2) * .2; break;
    case 'lamps': wave = Math.sin(phase) * .75 + Math.sin(phase * 3) * .25; break;
    case 'copier': wave = hiss * .7 + Math.sin(phase * (1 + 3 * Math.exp(-age * 60))) * .3; break;
    case 'fan': wave = hiss; break;
    case 'kettle': wave = Math.sin(phase) * .85 + Math.sin(phase * 2) * .15; break;
    case 'rain': wave = Math.sin(phase * (1 + .15 * Math.exp(-age * 40))) * .6 + hiss * .4; break;
  }
  return wave * envelope * n.gain;
}
export function render(voice = null, rate = sampleRate) {
  const out = new Float32Array(Math.round(duration * rate));
  for (const n of notes) {
    if (voice && n.voice !== voice) continue;
    const start = Math.round(n.time * rate);
    for (let i = 0; i < Math.ceil(n.length * rate); i++) out[(start + i) % out.length] += noteSample(n, i / rate, rate);
  }
  return out;
}
