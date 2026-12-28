import {
  bindSoundToggle,
  ensureAudio,
  playKeyClack,
  playScore,
  playSonarTick,
  playStrike,
  playWhiff,
} from '../audio.js';
import { drawNounOn, nounCanvas, renderPips } from '../nouns.js';
import {
  ZONE_WIDTH,
  SWEET_START,
  SWEET_END,
  createMatch,
  inStrikeZone,
  serve,
  step,
  strike,
} from './model.js';

const P1_DAY = 14;
const P2_DAY = 27;

const arenaEl = document.getElementById('arena');
const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const statusMsg = document.getElementById('status-msg');
const statusMeta = document.getElementById('status-meta');
const p1Pips = document.getElementById('p1-pips');
const p2Pips = document.getElementById('p2-pips');
const p1Pad = document.getElementById('p1-pad');
const p2Pad = document.getElementById('p2-pad');
const p2Name = document.getElementById('p2-name');
const serveBtn = document.getElementById('serve-btn');
const resetBtn = document.getElementById('reset-btn');
const mode2pBtn = document.getElementById('mode-2p');
const mode1pBtn = document.getElementById('mode-1p');
const diffGroup = document.getElementById('diff-group');
const blackoutBtn = document.getElementById('blackout-btn');
const tabletopBtn = document.getElementById('tabletop-btn');

document.getElementById('p1-avatar').appendChild(nounCanvas(P1_DAY, 'noun-mini', false));
document.getElementById('p2-avatar').appendChild(nounCanvas(P2_DAY, 'noun-mini', true));
bindSoundToggle(document.getElementById('sound-btn'));

let state = createMatch({ mode: '2p', targetScore: 5 });
let lastTs = 0;
let pulseRipples = [];
let padFlashes = { 1: null, 2: null };

function setFlash(player, kind) {
  const pad = player === 1 ? p1Pad : p2Pad;
  pad.classList.remove('flash-ok', 'flash-bad');
  if (padFlashes[player]) clearTimeout(padFlashes[player]);
  pad.classList.add(kind === 'ok' ? 'flash-ok' : 'flash-bad');
  padFlashes[player] = setTimeout(() => pad.classList.remove('flash-ok', 'flash-bad'), 180);
}

function updateUI() {
  renderPips(p1Pips, state.scores[1], state.targetScore);
  renderPips(p2Pips, state.scores[2], state.targetScore);
  p2Name.textContent = state.mode === '1p' ? `desk bot (${state.difficulty})` : 'player 2';
  p2Pad.disabled = state.mode === '1p' || state.phase !== 'rally';
  p1Pad.disabled = state.phase !== 'rally';
  mode2pBtn.setAttribute('aria-pressed', String(state.mode === '2p'));
  mode1pBtn.setAttribute('aria-pressed', String(state.mode === '1p'));
  diffGroup.hidden = state.mode !== '1p';
  blackoutBtn.setAttribute('aria-pressed', String(state.blackout));
  blackoutBtn.textContent = state.blackout ? 'eyes closed: on' : 'eyes closed: off';

  if (state.phase === 'ready') {
    serveBtn.textContent = 'serve pulse';
    serveBtn.disabled = false;
    statusMsg.textContent = 'press serve, then listen for the pulse sweeping into your ear.';
  } else if (state.phase === 'over') {
    serveBtn.textContent = 'play again';
    serveBtn.disabled = false;
    const champ = state.winner === 1 ? 'player 1' : (state.mode === '1p' ? 'desk bot' : 'player 2');
    statusMsg.textContent = `${champ} wins ${state.scores[1]}–${state.scores[2]} (best rally ${state.bestRally}).`;
  } else if (state.phase === 'point') {
    serveBtn.disabled = true;
    const who = state.lastPoint?.scorer === 1 ? 'player 1' : (state.mode === '1p' ? 'desk bot' : 'player 2');
    statusMsg.textContent = `point ${who}! rally ${state.lastPoint?.rally ?? 0}. next serve…`;
  } else {
    serveBtn.disabled = true;
    const dir = state.vx < 0 ? '→ player 1' : (state.mode === '1p' ? '→ desk bot' : '→ player 2');
    statusMsg.textContent = state.blackout ? `curtain down · rally ${state.rally}` : `in flight ${dir} · ${state.timbre}`;
  }
  statusMeta.textContent = `rally ${state.rally} · best ${state.bestRally}`;
}

function handleEvents(events) {
  for (const ev of events) {
    if (ev.type === 'tick') {
      playSonarTick(ev);
      pulseRipples.push({ x: ev.x, r: 6, alpha: ev.inZone ? 0.95 : 0.6, color: ev.inZone ? '#ffb81f' : '#5ee0b8' });
    } else if (ev.type === 'strike') {
      playStrike(ev);
      setFlash(ev.player, 'ok');
      pulseRipples.push({ x: ev.player === 1 ? 0.08 : 0.92, r: 10, alpha: 1, color: ev.quality === 'perfect' ? '#ffb81f' : '#5ee0b8' });
      statusMsg.textContent = ev.quality === 'perfect'
        ? `sweet spot! player ${ev.player} smashes (${ev.timbre})`
        : `returned by player ${ev.player} (rally ${ev.rally})`;
    } else if (ev.type === 'whiff') {
      playWhiff(ev.pan);
      setFlash(ev.player, 'bad');
    } else if (ev.type === 'score') {
      playScore(ev.scorer, ev.over);
    } else if (ev.type === 'serve') {
      playKeyClack(ev.server === 1 ? -0.5 : 0.5);
    }
  }
  if (events.length) updateUI();
}

function triggerStrike(player) {
  ensureAudio();
  if (state.mode === '1p' && player === 2) return;
  if (state.phase === 'ready') {
    state = serve(state);
    playKeyClack(0);
    updateUI();
    return;
  }
  const res = strike(state, player);
  state = res.state;
  handleEvents(res.events);
}

function resetMatch(overrides = {}) {
  state = createMatch({
    mode: state.mode,
    difficulty: state.difficulty,
    blackout: state.blackout,
    targetScore: state.targetScore,
    ...overrides,
  });
  pulseRipples = [];
  updateUI();
}

function bindPad(button, player) {
  button.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    button.classList.add('pressed');
    triggerStrike(player);
  });
  const clearPress = () => button.classList.remove('pressed');
  button.addEventListener('pointerup', clearPress);
  button.addEventListener('pointercancel', clearPress);
  button.addEventListener('pointerleave', clearPress);
}

bindPad(p1Pad, 1);
bindPad(p2Pad, 2);

serveBtn.addEventListener('click', () => {
  ensureAudio();
  if (state.phase === 'over') {
    resetMatch();
  }
  state = serve(state);
  playKeyClack(0);
  updateUI();
});

resetBtn.addEventListener('click', () => {
  ensureAudio();
  playKeyClack(0);
  resetMatch();
});

mode2pBtn.addEventListener('click', () => resetMatch({ mode: '2p' }));
mode1pBtn.addEventListener('click', () => resetMatch({ mode: '1p' }));

diffGroup.querySelectorAll('button[data-diff]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const difficulty = btn.dataset.diff;
    diffGroup.querySelectorAll('button[data-diff]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b === btn));
    });
    resetMatch({ difficulty });
  });
});

blackoutBtn.addEventListener('click', () => {
  state = { ...state, blackout: !state.blackout };
  updateUI();
});

tabletopBtn.addEventListener('click', () => {
  const on = arenaEl.classList.toggle('tabletop');
  tabletopBtn.setAttribute('aria-pressed', String(on));
  tabletopBtn.textContent = on ? 'face-to-face: on' : 'face-to-face: off';
});

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === 'a' || k === 'z') {
    e.preventDefault();
    triggerStrike(1);
  } else if (k === 'l' || k === '/' || k === 'enter') {
    e.preventDefault();
    triggerStrike(2);
  } else if (k === ' ' && (state.phase === 'ready' || state.phase === 'over')) {
    e.preventDefault();
    serveBtn.click();
  }
});

function drawStage(ts) {
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = '#0d1222';
  ctx.fillRect(0, 0, w, h);

  const railLeft = 78;
  const railRight = w - 78;
  const railW = railRight - railLeft;
  const midY = h / 2;

  // Acoustic wooden soundboard ticks
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 20; i++) {
    const gx = railLeft + (railW * i) / 20;
    ctx.beginPath();
    ctx.moveTo(gx, 24);
    ctx.lineTo(gx, h - 24);
    ctx.stroke();
  }

  // Strike zones
  const zW = railW * ZONE_WIDTH;
  ctx.fillStyle = inStrikeZone(state, 1) ? 'rgba(94,224,184,0.28)' : 'rgba(94,224,184,0.10)';
  ctx.fillRect(railLeft, 22, zW, h - 44);
  ctx.fillStyle = inStrikeZone(state, 2) ? 'rgba(255,184,31,0.28)' : 'rgba(255,184,31,0.10)';
  ctx.fillRect(railRight - zW, 22, zW, h - 44);

  // Sweet spots
  ctx.fillStyle = 'rgba(94,224,184,0.34)';
  ctx.fillRect(railLeft + railW * SWEET_START, 22, railW * (SWEET_END - SWEET_START), h - 44);
  ctx.fillStyle = 'rgba(255,184,31,0.34)';
  ctx.fillRect(railRight - railW * SWEET_END, 22, railW * (SWEET_END - SWEET_START), h - 44);

  // Center acoustic wire
  ctx.strokeStyle = '#33426b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(railLeft, midY);
  ctx.lineTo(railRight, midY);
  ctx.stroke();

  // Ear cones & whole Nouns at opposite ends
  drawNounOn(ctx, P1_DAY, 14, midY - 28, 56, false);
  drawNounOn(ctx, P2_DAY, w - 70, midY - 28, 56, true);

  // Blackout velvet curtain during active rally when Eyes Closed is on
  const curtainClosed = state.blackout && state.phase === 'rally';
  if (curtainClosed) {
    ctx.fillStyle = '#090d19';
    ctx.fillRect(railLeft, 18, railW, h - 36);
    ctx.strokeStyle = '#c78e1e';
    ctx.lineWidth = 2;
    ctx.strokeRect(railLeft + 1, 19, railW - 2, h - 38);
    ctx.fillStyle = '#ffb81f';
    ctx.font = '600 14px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('CURTAIN DOWN · PLAY BY EAR', w / 2, midY - 4);
    ctx.fillStyle = '#9aa6c8';
    ctx.font = '500 11px ui-monospace, Menlo, monospace';
    ctx.fillText('STEREO PAN + RISING PITCH = DISTANCE', w / 2, midY + 16);
  } else {
    // Ripples from recent sonar ticks
    for (let i = pulseRipples.length - 1; i >= 0; i--) {
      const rp = pulseRipples[i];
      rp.r += 1.9;
      rp.alpha -= 0.032;
      if (rp.alpha <= 0) {
        pulseRipples.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = rp.color;
      ctx.globalAlpha = Math.max(0, rp.alpha);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(railLeft + rp.x * railW, midY, rp.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Phosphor wave ribbon + pulse bead
    const px = railLeft + state.x * railW;
    const amp = state.phase === 'rally' ? 12 + Math.min(20, state.rally * 2) : 4;
    ctx.strokeStyle = state.timbre === 'glass' ? '#9dc4ff' : state.timbre === 'bell' ? '#ffb81f' : '#5ee0b8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const u = i / 80;
      const sx = railLeft + u * railW;
      const dist = Math.abs(u - state.x);
      const env = Math.exp(-dist * dist * 42);
      const wave = Math.sin(u * 38 + ts * 0.015) * amp * env;
      if (i === 0) ctx.moveTo(sx, midY + wave);
      else ctx.lineTo(sx, midY + wave);
    }
    ctx.stroke();

    ctx.fillStyle = '#fbf7ee';
    ctx.beginPath();
    ctx.arc(px, midY, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = state.vx < 0 ? '#5ee0b8' : '#ffb81f';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // Labels
  ctx.fillStyle = '#5ee0b8';
  ctx.font = '600 11px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'left';
  ctx.fillText('P1 ZONE (L EAR)', railLeft + 6, 16);
  ctx.fillStyle = '#ffb81f';
  ctx.textAlign = 'right';
  ctx.fillText('P2 ZONE (R EAR)', railRight - 6, 16);
}

function frame(ts) {
  const dt = lastTs ? (ts - lastTs) / 1000 : 0;
  lastTs = ts;
  const res = step(state, dt);
  state = res.state;
  if (res.events.length) handleEvents(res.events);
  drawStage(ts);
  requestAnimationFrame(frame);
}

updateUI();
requestAnimationFrame(frame);
