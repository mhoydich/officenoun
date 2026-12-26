import { seconds, load, draw, sound } from './scene.js';
import { addressOptions, clamp } from './timeline.js';
const $ = id => document.getElementById(id);
const config = addressOptions(location.search);
const ready = load(config);
window.scene = { seconds, draw, sound, ready };
const ctx = $('picture').getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let still = reduced.matches, heldFrame = 0, position = 0, playing = false;
let ac, gain, origin = 0, queued = 0, busy = false, generation = 0, worker, animation;
const sources = new Set();
function current() { return playing && ac ? clamp(ac.currentTime - origin, 0, seconds) : position; }
function paint() { draw(ctx, still ? heldFrame : current()); }
function update() {
  const t = current();
  $('seek').value = String(t);
  $('elapsed').textContent = `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')} / 13:00`;
  $('play').textContent = playing ? 'pause' : t >= seconds ? 'play again' : t > 0 ? 'continue' : 'begin with sound';
}
function clearAudio() {
  generation++; busy = false;
  for (const source of sources) { source.onended = null; try { source.stop(); } catch {} }
  sources.clear();
}
function queue() {
  if (!playing || busy || queued >= seconds || queued > current() + 24) return;
  busy = true;
  worker.postMessage({ id: generation, rate: ac.sampleRate, start: queued, duration: Math.min(12, seconds - queued) });
}
function fail(error) {
  position = current(); playing = false; cancelAnimationFrame(animation); clearAudio();
  if (ac) void ac.suspend();
  $('status').textContent = `sound could not start. ${error.message || 'try again.'}`;
  update();
}
async function play() {
  if (playing) {
    position = current(); playing = false; cancelAnimationFrame(animation); await ac.suspend(); update(); return;
  }
  if (position >= seconds) { position = 0; heldFrame = 0; }
  try {
    if (!ac) {
      ac = new AudioContext(); gain = ac.createGain(); gain.connect(ac.destination);
      worker = new Worker(new URL('./audio-worker.js', import.meta.url), { type: 'module' });
      worker.onerror = () => fail(new Error('audio worker unavailable.'));
      worker.onmessage = ({ data }) => {
        if (data.id !== generation) return;
        busy = false;
        if (data.error) { fail(new Error(data.error)); return; }
        const buffer = ac.createBuffer(2, data.left.length, data.rate);
        buffer.copyToChannel(data.left, 0); buffer.copyToChannel(data.right, 1);
        const source = ac.createBufferSource(); source.buffer = buffer; source.connect(gain);
        sources.add(source); source.onended = () => { sources.delete(source); queue(); };
        const intended = origin + data.start, late = Math.max(0, ac.currentTime - intended);
        if (late < data.duration) source.start(Math.max(ac.currentTime, intended), late);
        else sources.delete(source);
        queued = data.start + data.duration; queue();
      };
    }
    // A suspended AudioContext freezes the same clock used by the picture.
    const resuming = sources.size > 0;
    if (!resuming) { clearAudio(); origin = ac.currentTime - position + .2; queued = position; }
    gain.gain.value = $('mute').getAttribute('aria-pressed') === 'true' ? 0 : 1;
    await ac.resume(); playing = true; queue(); update();
    $('status').textContent = still ? 'still picture. the sound continues.' : 'one night, thirteen minutes.';
    animation = requestAnimationFrame(frame);
  } catch (error) { fail(error); }
}
function frame() {
  if (!playing) return;
  paint(); update(); queue();
  if (current() >= seconds) { position = seconds; playing = false; clearAudio(); void ac.suspend(); $('status').textContent = 'one light left on.'; update(); return; }
  animation = requestAnimationFrame(frame);
}
$('play').addEventListener('click', play);
$('mute').addEventListener('click', () => {
  const muted = $('mute').getAttribute('aria-pressed') !== 'true';
  $('mute').setAttribute('aria-pressed', String(muted)); $('mute').textContent = muted ? 'unmute' : 'mute';
  if (gain) gain.gain.setTargetAtTime(muted ? 0 : 1, ac.currentTime, .025);
});
function setStill(value) {
  heldFrame = current(); still = value;
  $('still').setAttribute('aria-pressed', String(still));
  $('still').textContent = still ? 'moving picture' : 'still picture';
  paint();
}
$('still').addEventListener('click', () => setStill(!still));
reduced.addEventListener('change', e => setStill(e.matches));
$('seek').addEventListener('input', async () => {
  playing = false; cancelAnimationFrame(animation); clearAudio(); if (ac) await ac.suspend();
  position = Number($('seek').value); heldFrame = position; paint(); update();
  $('status').textContent = 'paused here. continue when you’re ready.';
});
$('full').addEventListener('click', async () => {
  try { if (document.fullscreenElement) await document.exitFullscreen(); else await $('screen').requestFullscreen(); }
  catch { $('status').textContent = 'full screen is unavailable in this browser.'; }
});
document.addEventListener('keydown', e => {
  if (e.code === 'Space' && (e.target === document.body || e.target === $('picture'))) { e.preventDefault(); void play(); }
});
try {
  await ready; setStill(still); update(); $('play').disabled = false;
  if (config.city) document.title = `${config.city} · the last few minutes.`;
  if (still) $('status').textContent = 'still picture is on for reduced motion. sound starts with your tap.';
} catch { $('status').textContent = 'the office could not load. please reload to try again.'; }
