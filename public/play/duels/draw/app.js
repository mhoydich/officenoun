import {
  bindSoundToggle,
  createBeatDrone,
  ensureAudio,
  playKeyClack,
  playScore,
  playTapeGroan,
  playUnisonBloom,
} from '../audio.js';
import { drawNounOn, nounCanvas, renderPips } from '../nouns.js';
import { armRound, createMatch, pullKey, sampleTrajectory } from './model.js';

const P1_DAY = 8;
const P2_DAY = 41;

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
const armBtn = document.getElementById('arm-btn');
const resetBtn = document.getElementById('reset-btn');
const mode2pBtn = document.getElementById('mode-2p');
const mode1pBtn = document.getElementById('mode-1p');
const diffGroup = document.getElementById('diff-group');
const blindBtn = document.getElementById('blind-btn');
const tabletopBtn = document.getElementById('tabletop-btn');

document.getElementById('p1-avatar').appendChild(nounCanvas(P1_DAY, 'noun-mini', false));
document.getElementById('p2-avatar').appendChild(nounCanvas(P2_DAY, 'noun-mini', true));
bindSoundToggle(document.getElementById('sound-btn'));

const drone = createBeatDrone();
let state = createMatch({ mode: '2p', targetScore: 3, seed: Math.floor(Date.now() % 997) + 1 });
let roundStartMs = 0;
let bloomPlayed = false;
let padFlashes = { 1: null, 2: null };
let reelAngle = 0;

function labelFor(player) {
  if (player === 1) return 'player 1';
  return state.mode === '1p' ? 'desk bot' : 'player 2';
}

function setFlash(player, kind) {
  const pad = player === 1 ? p1Pad : p2Pad;
  pad.classList.remove('flash-ok', 'flash-bad');
  if (padFlashes[player]) clearTimeout(padFlashes[player]);
  pad.classList.add(kind === 'ok' ? 'flash-ok' : 'flash-bad');
  padFlashes[player] = setTimeout(() => pad.classList.remove('flash-ok', 'flash-bad'), 320);
}

function updateUI() {
  renderPips(p1Pips, state.scores[1], state.targetScore);
  renderPips(p2Pips, state.scores[2], state.targetScore);
  p2Name.textContent = state.mode === '1p' ? `desk bot (${state.difficulty})` : 'player 2';
  mode2pBtn.setAttribute('aria-pressed', String(state.mode === '2p'));
  mode1pBtn.setAttribute('aria-pressed', String(state.mode === '1p'));
  diffGroup.hidden = state.mode !== '1p';
  blindBtn.setAttribute('aria-pressed', String(state.blindTape));
  blindBtn.textContent = state.blindTape ? 'blind tape: on' : 'blind tape: off';

  p1Pad.disabled = state.phase !== 'armed';
  p2Pad.disabled = state.mode === '1p' || state.phase !== 'armed';

  if (state.phase === 'ready') {
    armBtn.textContent = 'roll tape';
    armBtn.disabled = false;
    statusMsg.textContent = 'press roll tape. wait until the wobbling hum snaps dead-still into unison.';
  } else if (state.phase === 'armed') {
    armBtn.disabled = true;
    statusMsg.textContent = state.blindTape
      ? 'tape rolling (hood closed) · listen for the wobble to stop…'
      : 'tape rolling · beware feints! strike only on unison lock.';
  } else if (state.phase === 'round_end') {
    armBtn.textContent = 'next round';
    armBtn.disabled = false;
    const r = state.lastResult;
    if (r?.kind === 'false_start') {
      statusMsg.textContent = `false start by ${labelFor(r.culprit)} (${r.earlyMs} ms early)! point to ${labelFor(r.scorer)}.`;
    } else if (r?.kind === 'draw_win') {
      statusMsg.textContent = `${labelFor(r.scorer)} drew in ${r.reactionMs} ms!`;
    }
  } else if (state.phase === 'over') {
    armBtn.textContent = 'play again';
    armBtn.disabled = false;
    statusMsg.textContent = `${labelFor(state.winner)} wins ${state.scores[1]}–${state.scores[2]}!`;
  }

  const best = state.bestReactionMs === null ? '—' : `${state.bestReactionMs} ms`;
  statusMeta.textContent = `round ${state.round} · fastest draw ${best}`;
}

function handlePull(player) {
  if (state.phase !== 'armed') return;
  if (state.mode === '1p' && player === 2) return;
  ensureAudio();
  const elapsedSec = (performance.now() - roundStartMs) / 1000;
  resolvePull(player, elapsedSec);
}

function resolvePull(player, elapsedSec) {
  const res = pullKey(state, player, elapsedSec);
  if (!res.event) return;
  state = res.state;
  drone.stop();

  const pan = player === 1 ? -0.65 : 0.65;
  if (res.event.type === 'false_start') {
    playTapeGroan(pan);
    setFlash(player, 'bad');
    playScore(res.event.scorer, res.event.over);
  } else if (res.event.type === 'draw_win') {
    playKeyClack(pan);
    setFlash(player, 'ok');
    playScore(res.event.scorer, res.event.over);
  }
  updateUI();
}

function beginRound() {
  ensureAudio();
  if (state.phase === 'over') {
    resetMatch();
  }
  state = armRound(state);
  roundStartMs = performance.now();
  bloomPlayed = false;
  const sample = sampleTrajectory(state.plan, 0);
  drone.start(state.plan.refHz, sample.detuneHz);
  updateUI();
}

function resetMatch(overrides = {}) {
  drone.stop();
  bloomPlayed = false;
  state = createMatch({
    mode: state.mode,
    difficulty: state.difficulty,
    blindTape: state.blindTape,
    targetScore: state.targetScore,
    seed: state.seed + 19,
    ...overrides,
  });
  updateUI();
}

function bindPad(button, player) {
  button.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (button.disabled) return;
    button.classList.add('pressed');
    handlePull(player);
  });
  const off = () => button.classList.remove('pressed');
  button.addEventListener('pointerup', off);
  button.addEventListener('pointercancel', off);
  button.addEventListener('pointerleave', off);
}

bindPad(p1Pad, 1);
bindPad(p2Pad, 2);

armBtn.addEventListener('click', () => beginRound());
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

blindBtn.addEventListener('click', () => {
  state = { ...state, blindTape: !state.blindTape };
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
    handlePull(1);
  } else if (k === 'l' || k === '/' || k === 'enter') {
    e.preventDefault();
    handlePull(2);
  } else if (k === ' ' && !armBtn.disabled) {
    e.preventDefault();
    beginRound();
  }
});

function drawReel(cx, cy, r, angle) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.strokeStyle = '#c78e1e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 5, Math.sin(a) * 5);
    ctx.lineTo(Math.cos(a) * (r - 4), Math.sin(a) * (r - 4));
    ctx.stroke();
  }
  ctx.fillStyle = '#fbf7ee';
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function frame(ts) {
  let sample = { detuneHz: 0, beatHz: 0, locked: false, phase: 'idle' };

  if (state.phase === 'armed' && state.plan) {
    const elapsedSec = (performance.now() - roundStartMs) / 1000;
    sample = sampleTrajectory(state.plan, elapsedSec);
    drone.update(state.plan.refHz, sample.detuneHz, sample.locked);
    reelAngle += 0.045;

    if (sample.locked && !bloomPlayed) {
      bloomPlayed = true;
      playUnisonBloom(state.plan.refHz);
      if (!state.blindTape) {
        statusMsg.textContent = 'UNISON LOCKED — DRAW NOW!';
      }
    }

    if (state.mode === '1p' && state.botAction && elapsedSec >= state.botAction.atSec) {
      resolvePull(2, elapsedSec);
    }
  }

  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = '#0d1222';
  ctx.fillRect(0, 0, w, h);

  drawNounOn(ctx, P1_DAY, 14, h / 2 - 28, 56, false);
  drawNounOn(ctx, P2_DAY, w - 70, h / 2 - 28, 56, true);

  // Vintage twin tape reels
  drawReel(132, h / 2, 28, reelAngle);
  drawReel(w - 132, h / 2, 28, reelAngle * 1.08);

  const dialLeft = 188;
  const dialRight = w - 188;
  const dialW = dialRight - dialLeft;
  const midY = h / 2;

  if (state.blindTape && state.phase === 'armed') {
    ctx.fillStyle = '#141b31';
    ctx.fillRect(dialLeft, 24, dialW, h - 48);
    ctx.strokeStyle = '#c78e1e';
    ctx.lineWidth = 2;
    ctx.strokeRect(dialLeft + 1, 25, dialW - 2, h - 50);
    ctx.fillStyle = '#ffb81f';
    ctx.font = '600 13px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('BLIND TAPE HOOD CLOSED', w / 2, midY - 4);
    ctx.fillStyle = '#9aa6c8';
    ctx.font = '500 11px ui-monospace, Menlo, monospace';
    ctx.fillText('WAIT FOR BEAT WOBBLE TO STOP + BLOOM', w / 2, midY + 16);
  } else {
    // Center dial frame
    ctx.fillStyle = sample.locked && state.phase === 'armed' ? 'rgba(255,184,31,0.16)' : '#12182b';
    ctx.fillRect(dialLeft, 24, dialW, h - 48);
    ctx.strokeStyle = sample.locked && state.phase === 'armed' ? '#ffb81f' : '#33426b';
    ctx.lineWidth = 2;
    ctx.strokeRect(dialLeft, 24, dialW, h - 48);

    // Live interference waveform: sum of reference + detuned wave
    ctx.strokeStyle = sample.locked && state.phase === 'armed' ? '#ffb81f' : '#5ee0b8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    const tSec = ts / 1000;
    const beat = state.phase === 'armed' ? sample.beatHz : 0;
    for (let i = 0; i <= 120; i++) {
      const u = i / 120;
      const sx = dialLeft + 10 + u * (dialW - 20);
      const carrier = Math.sin(u * 26 + tSec * 12);
      const wobble = state.phase === 'armed'
        ? Math.cos(Math.PI * beat * (tSec + u * 0.25))
        : 0.25;
      const sy = midY + carrier * wobble * 28;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // Unison needle
    const norm = Math.max(-1, Math.min(1, sample.detuneHz / 40));
    const nx = dialLeft + dialW / 2 + norm * (dialW * 0.42);
    ctx.strokeStyle = '#ef4b30';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(nx, 28);
    ctx.lineTo(nx, h - 28);
    ctx.stroke();

    ctx.fillStyle = '#fbf7ee';
    ctx.font = '600 11px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
    const readout = state.phase === 'armed'
      ? (sample.locked ? '0.00 Hz · UNISON LOCK!' : `${sample.beatHz.toFixed(1)} Hz beat`)
      : 'TAPE STANDBY';
    ctx.fillText(readout, w / 2, h - 10);
  }

  requestAnimationFrame(frame);
}

window.addEventListener('pagehide', () => drone.stop());
updateUI();
requestAnimationFrame(frame);
