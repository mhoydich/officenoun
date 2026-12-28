import { bindSoundToggle, ensureAudio, playResonator, playSonarTick, playUnisonBloom } from './audio.js';
import { drawNounOn } from './nouns.js';

bindSoundToggle(document.getElementById('sound-btn'));

document.getElementById('test-left')?.addEventListener('click', () => {
  ensureAudio();
  playSonarTick({ pan: -0.95, proximity: 0.75, timbre: 'bell', inZone: true });
});

document.getElementById('test-right')?.addEventListener('click', () => {
  ensureAudio();
  playSonarTick({ pan: 0.95, proximity: 0.75, timbre: 'bell', inZone: true });
});

document.getElementById('test-chime')?.addEventListener('click', () => {
  ensureAudio();
  playResonator(0, { pan: 0, gain: 0.34 });
  playUnisonBloom(261.63);
});

const pingCtx = document.getElementById('art-ping')?.getContext('2d');
const echoCtx = document.getElementById('art-echo')?.getContext('2d');
const drawCtx = document.getElementById('art-draw')?.getContext('2d');

function drawHubCards(ts) {
  const t = ts / 1000;

  if (pingCtx) {
    const c = pingCtx;
    c.fillStyle = '#0d1222';
    c.fillRect(0, 0, 320, 120);
    c.fillStyle = 'rgba(94,224,184,0.16)';
    c.fillRect(62, 16, 38, 88);
    c.fillStyle = 'rgba(255,184,31,0.16)';
    c.fillRect(220, 16, 38, 88);
    c.strokeStyle = '#33426b';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(62, 60);
    c.lineTo(258, 60);
    c.stroke();

    const u = 0.5 + 0.42 * Math.sin(t * 2.1);
    const px = 62 + u * 196;
    c.strokeStyle = '#5ee0b8';
    c.lineWidth = 2;
    c.beginPath();
    for (let i = 0; i <= 48; i++) {
      const f = i / 48;
      const sx = 62 + f * 196;
      const env = Math.exp(-Math.pow((f - u) * 7, 2));
      const sy = 60 + Math.sin(f * 30 + t * 8) * 18 * env;
      if (i === 0) c.moveTo(sx, sy);
      else c.lineTo(sx, sy);
    }
    c.stroke();
    c.fillStyle = '#fbf7ee';
    c.beginPath();
    c.arc(px, 60, 6, 0, Math.PI * 2);
    c.fill();
    drawNounOn(c, 14, 8, 36, 48, false);
    drawNounOn(c, 27, 264, 36, 48, true);
  }

  if (echoCtx) {
    const c = echoCtx;
    c.fillStyle = '#0d1222';
    c.fillRect(0, 0, 320, 120);
    const colors = ['#ffb81f', '#ef4b30', '#5ee0b8', '#7fb2ff'];
    const active = Math.floor(t * 2.4) % 4;
    colors.forEach((col, i) => {
      const cx = 92 + i * 46;
      const lit = i === active;
      c.fillStyle = lit ? col : '#18213a';
      c.strokeStyle = col;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(cx, 60, lit ? 16 : 12, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    });
    drawNounOn(c, 19, 8, 36, 48, false);
    drawNounOn(c, 33, 264, 36, 48, true);
  }

  if (drawCtx) {
    const c = drawCtx;
    c.fillStyle = '#0d1222';
    c.fillRect(0, 0, 320, 120);
    const beat = 1.5 + 4.5 * (0.5 + 0.5 * Math.cos(t * 1.1));
    c.strokeStyle = beat < 2.2 ? '#ffb81f' : '#5ee0b8';
    c.lineWidth = 2;
    c.beginPath();
    for (let i = 0; i <= 64; i++) {
      const f = i / 64;
      const sx = 66 + f * 188;
      const sy = 60 + Math.sin(f * 26 + t * 10) * Math.cos(f * beat * 2.2 + t * 3) * 24;
      if (i === 0) c.moveTo(sx, sy);
      else c.lineTo(sx, sy);
    }
    c.stroke();
    drawNounOn(c, 8, 8, 36, 48, false);
    drawNounOn(c, 41, 264, 36, 48, true);
  }

  if (!reduced) requestAnimationFrame(drawHubCards);
}

const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduced) {
  drawHubCards(0);
} else {
  requestAnimationFrame(drawHubCards);
}
