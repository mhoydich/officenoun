import {read, write} from './records.js';

let ctx, bus;
let sound = read('sound', true) === true;
const notes = [392, 440, 523.25, 587.33, 659.25, 784, 880, 1046.5, 1174.66, 1318.5];

export function wake() {
  if (!sound) return;
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      bus = ctx.createGain();
      bus.gain.value = .6;
      bus.connect(ctx.destination);
    }
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {});
  } catch { /* A silent game is still playable. */ }
}

function tone(hz, length, volume, delay = 0, end = hz, type = 'sine') {
  if (!sound || !ctx || !bus) return;
  const start = ctx.currentTime + delay;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(hz, start);
  oscillator.frequency.exponentialRampToValueAtTime(end, start + length);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + .006);
  gain.gain.exponentialRampToValueAtTime(.0001, start + length);
  oscillator.connect(gain).connect(bus);
  oscillator.start(start);
  oscillator.stop(start + length + .01);
}

export function chime(index = 0, delay = 0) {
  const hz = notes[index % notes.length];
  tone(hz, .46, .16, delay);
  tone(hz * 2.005, .2, .04, delay);
  tone(hz * 1.5, .4, .035, delay + .035);
}

export function tap(weight = .6) {
  tone(650, .075, .12 * weight, 0, 240, 'triangle');
  tone(248, .095, .1 * weight, 0, 92);
}

export function win() {
  [0, 2, 4, 5, 7].forEach((n, i) => chime(n, i * .078));
}

export function bindSound() {
  const button = document.querySelector('#sound');
  function show() {
    button.hidden = false;
    button.querySelector('use').setAttribute('href', '/arcade/icons.svg#' + (sound ? 'on' : 'off'));
    button.setAttribute('aria-pressed', String(sound));
    button.title = sound ? 'Mute sound' : 'Turn on sound';
    bus?.gain.setTargetAtTime(sound ? .6 : 0, ctx.currentTime, .016);
  }
  button.addEventListener('click', () => {
    sound = !sound;
    write('sound', sound);
    wake();
    show();
    if (sound) chime(3);
  });
  function sync() { sound = read('sound', true) === true; show(); }
  addEventListener('storage', sync);
  addEventListener('pageshow', sync);
  show();
}
