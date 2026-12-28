import {
  RESONATORS,
  bindSoundToggle,
  ensureAudio,
  playKeyClack,
  playResonator,
  playScore,
  playWhiff,
} from '../audio.js';
import { drawNounOn, nounCanvas, renderPips } from '../nouns.js';
import {
  MAX_PHRASE,
  OPENING_LENGTH,
  beginEcho,
  createMatch,
  makeBotOpening,
  planBotTurn,
  startRound,
  tapResonator,
} from './model.js';

const P1_DAY = 19;
const P2_DAY = 33;
const TONE_COLORS = ['#ffb81f', '#ef4b30', '#5ee0b8', '#7fb2ff'];

const arenaEl = document.getElementById('arena');
const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const statusMsg = document.getElementById('status-msg');
const statusMeta = document.getElementById('status-meta');
const p1Pips = document.getElementById('p1-pips');
const p2Pips = document.getElementById('p2-pips');
const p2Name = document.getElementById('p2-name');
const startBtn = document.getElementById('start-btn');
const replayBtn = document.getElementById('replay-btn');
const resetBtn = document.getElementById('reset-btn');
const mode2pBtn = document.getElementById('mode-2p');
const mode1pBtn = document.getElementById('mode-1p');
const diffGroup = document.getElementById('diff-group');
const audioOnlyBtn = document.getElementById('audio-only-btn');
const tabletopBtn = document.getElementById('tabletop-btn');

const p1Pads = [...document.querySelectorAll('#p1-pads .tone-pad')];
const p2Pads = [...document.querySelectorAll('#p2-pads .tone-pad')];

document.getElementById('p1-avatar').appendChild(nounCanvas(P1_DAY, 'noun-mini', false));
document.getElementById('p2-avatar').appendChild(nounCanvas(P2_DAY, 'noun-mini', true));
bindSoundToggle(document.getElementById('sound-btn'));

let state = createMatch({ mode: '2p', targetScore: 3 });
let timers = [];
let playbackIdx = -1;

function clearTimers() {
  for (const t of timers) clearTimeout(t);
  timers = [];
}

function schedule(fn, ms) {
  const id = setTimeout(fn, ms);
  timers.push(id);
  return id;
}

function flashPad(player, tone, duration = 210) {
  const list = player === 1 ? p1Pads : p2Pads;
  const pad = list[tone];
  if (!pad) return;
  pad.classList.add('lit');
  schedule(() => pad.classList.remove('lit'), duration);
}

function labelFor(player) {
  if (player === 1) return 'player 1';
  return state.mode === '1p' ? 'desk bot' : 'player 2';
}

function updateUI() {
  renderPips(p1Pips, state.scores[1], state.targetScore);
  renderPips(p2Pips, state.scores[2], state.targetScore);
  p2Name.textContent = state.mode === '1p' ? `desk bot (${state.difficulty})` : 'player 2';
  mode2pBtn.setAttribute('aria-pressed', String(state.mode === '2p'));
  mode1pBtn.setAttribute('aria-pressed', String(state.mode === '1p'));
  diffGroup.hidden = state.mode !== '1p';
  audioOnlyBtn.setAttribute('aria-pressed', String(state.audioOnly));
  audioOnlyBtn.textContent = state.audioOnly ? 'no light hints: on' : 'no light hints: off';

  const p1CanTap =
    (state.phase === 'compose' && state.challenger === 1) ||
    ((state.phase === 'echo' || state.phase === 'raise') && state.defender === 1);
  const p2CanTap =
    state.mode === '2p' &&
    ((state.phase === 'compose' && state.challenger === 2) ||
      ((state.phase === 'echo' || state.phase === 'raise') && state.defender === 2));

  p1Pads.forEach((b) => {
    b.disabled = !p1CanTap;
    b.classList.toggle('inactive', !p1CanTap);
  });
  p2Pads.forEach((b) => {
    b.disabled = !p2CanTap;
    b.classList.toggle('inactive', !p2CanTap);
  });

  replayBtn.disabled = state.phase !== 'echo';
  if (state.phase === 'ready') {
    startBtn.textContent = 'start duel';
    startBtn.disabled = false;
    statusMsg.textContent = 'tap start duel: compose a 3-note chime riff, then echo and raise +1.';
  } else if (state.phase === 'compose') {
    startBtn.disabled = true;
    const left = OPENING_LENGTH - state.phrase.length;
    statusMsg.textContent = `${labelFor(state.challenger)}: tap ${left} more resonator${left === 1 ? '' : 's'} to serve.`;
  } else if (state.phase === 'playback') {
    startBtn.disabled = true;
    statusMsg.textContent = `listen closely · ${labelFor(state.challenger)}'s ${state.phrase.length}-note phrase…`;
  } else if (state.phase === 'echo') {
    startBtn.disabled = true;
    statusMsg.textContent = `${labelFor(state.defender)}: echo all ${state.phrase.length} chimes in rhythm (${state.attempt.length}/${state.phrase.length}).`;
  } else if (state.phase === 'raise') {
    startBtn.disabled = true;
    statusMsg.textContent = `${labelFor(state.defender)} nailed it! tap +1 resonator to raise to ${state.phrase.length + 1}.`;
  } else if (state.phase === 'round_end') {
    startBtn.textContent = 'next round';
    startBtn.disabled = false;
    const r = state.lastResult;
    if (r?.reason === 'miss') {
      const exp = RESONATORS[r.expectedTone]?.name ?? 'bell';
      statusMsg.textContent = `wrong chime (needed ${exp}) — point to ${labelFor(r.scorer)}!`;
    } else if (r?.reason === 'max_chain') {
      statusMsg.textContent = `${labelFor(r.scorer)} survived all ${MAX_PHRASE} chimes (${r.summary.grade}) — point!`;
    }
  } else if (state.phase === 'over') {
    startBtn.textContent = 'play again';
    startBtn.disabled = false;
    statusMsg.textContent = `${labelFor(state.winner)} wins the match ${state.scores[1]}–${state.scores[2]} (longest chain ${state.bestChain}).`;
  }
  statusMeta.textContent = `chain ${state.phrase.length}/${MAX_PHRASE} · best ${state.bestChain}`;
  drawStage();
}

function playPhraseBack(andThenBeginEcho = true) {
  clearTimers();
  playbackIdx = -1;
  const pan = state.challenger === 1 ? -0.45 : 0.45;
  let offset = 360;
  state.phrase.forEach((step, idx) => {
    if (idx > 0) offset += step.gapMs;
    schedule(() => {
      playbackIdx = idx;
      playResonator(step.tone, { pan, gain: 0.42 });
      if (!state.audioOnly) {
        flashPad(state.challenger, step.tone, 220);
      }
      drawStage();
    }, offset);
  });
  schedule(() => {
    playbackIdx = -1;
    if (andThenBeginEcho && state.phase === 'playback') {
      state = beginEcho(state);
      updateUI();
      maybeRunBot();
    } else {
      drawStage();
    }
  }, offset + 420);
}

function maybeRunBot() {
  if (state.mode !== '1p') return;
  if (state.phase === 'compose' && state.challenger === 2) {
    const riff = makeBotOpening(state.round * 7 + state.scores[1] + state.scores[2] + 1);
    let offset = 450;
    let simNow = 1000;
    riff.forEach((step, i) => {
      if (i > 0) offset += step.gapMs;
      simNow += step.gapMs;
      const tapTime = simNow;
      schedule(() => {
        playResonator(step.tone, { pan: 0.55, gain: 0.36 });
        if (!state.audioOnly) flashPad(2, step.tone, 180);
        const res = tapResonator(state, 2, step.tone, tapTime);
        state = res.state;
        updateUI();
        if (state.phase === 'playback') {
          playPhraseBack(true);
        }
      }, offset);
    });
  } else if (state.phase === 'echo' && state.defender === 2) {
    const plan = planBotTurn(state);
    let offset = 480;
    let simNow = 2000;
    let aborted = false;
    plan.taps.forEach((step, i) => {
      if (i > 0) offset += step.gapMs;
      simNow += step.gapMs;
      const tapTime = simNow;
      schedule(() => {
        if (aborted || state.phase !== 'echo') return;
        const res = tapResonator(state, 2, step.tone, tapTime);
        state = res.state;
        if (res.event?.type === 'miss') {
          aborted = true;
          playWhiff(0.55);
          playScore(res.event.scorer, res.event.over);
          updateUI();
          return;
        }
        playResonator(step.tone, { pan: 0.55, gain: 0.36 });
        if (!state.audioOnly) flashPad(2, step.tone, 180);
        updateUI();
        if (res.event?.type === 'max_clear') {
          playScore(res.event.scorer, res.event.over);
          return;
        }
        if (state.phase === 'raise' && state.defender === 2) {
          schedule(() => {
            if (state.phase !== 'raise') return;
            playResonator(plan.raise.tone, { pan: 0.55, gain: 0.4 });
            if (!state.audioOnly) flashPad(2, plan.raise.tone, 200);
            const r2 = tapResonator(state, 2, plan.raise.tone, tapTime + plan.raise.gapMs);
            state = r2.state;
            updateUI();
            if (state.phase === 'playback') playPhraseBack(true);
          }, plan.raise.gapMs + 160);
        }
      }, offset);
    });
  }
}

function handleTap(player, tone) {
  ensureAudio();
  if (state.mode === '1p' && player === 2) return;
  const now = performance.now();
  const res = tapResonator(state, player, tone, now);
  if (!res.event) return;
  state = res.state;
  const pan = player === 1 ? -0.55 : 0.55;

  if (res.event.type === 'miss') {
    playWhiff(pan);
    playScore(res.event.scorer, res.event.over);
    updateUI();
    return;
  }

  playResonator(tone, { pan, gain: 0.4 });
  flashPad(player, tone, 190);
  if (res.event.type === 'max_clear') {
    playScore(res.event.scorer, res.event.over);
    updateUI();
    return;
  }

  updateUI();
  if (state.phase === 'playback') {
    playPhraseBack(true);
  }
}

function resetMatch(overrides = {}) {
  clearTimers();
  playbackIdx = -1;
  state = createMatch({
    mode: state.mode,
    difficulty: state.difficulty,
    audioOnly: state.audioOnly,
    targetScore: state.targetScore,
    ...overrides,
  });
  updateUI();
}

function bindPads(list, player) {
  list.forEach((btn, idx) => {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (btn.disabled) return;
      handleTap(player, idx);
    });
  });
}

bindPads(p1Pads, 1);
bindPads(p2Pads, 2);

startBtn.addEventListener('click', () => {
  ensureAudio();
  playKeyClack(0);
  if (state.phase === 'over') {
    resetMatch();
  }
  state = startRound(state);
  updateUI();
  maybeRunBot();
});

replayBtn.addEventListener('click', () => {
  ensureAudio();
  if (state.phase !== 'echo') return;
  playPhraseBack(false);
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

audioOnlyBtn.addEventListener('click', () => {
  state = { ...state, audioOnly: !state.audioOnly };
  updateUI();
});

tabletopBtn.addEventListener('click', () => {
  const on = arenaEl.classList.toggle('tabletop');
  tabletopBtn.setAttribute('aria-pressed', String(on));
  tabletopBtn.textContent = on ? 'face-to-face: on' : 'face-to-face: off';
});

const P1_KEYS = ['a', 's', 'd', 'f'];
const P2_KEYS = ['j', 'k', 'l', ';'];

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  const i1 = P1_KEYS.indexOf(k);
  if (i1 !== -1) {
    e.preventDefault();
    handleTap(1, i1);
    return;
  }
  const i2 = P2_KEYS.indexOf(k);
  if (i2 !== -1) {
    e.preventDefault();
    handleTap(2, i2);
    return;
  }
  if (k === ' ' && !startBtn.disabled) {
    e.preventDefault();
    startBtn.click();
  }
});

function drawStage() {
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = '#0d1222';
  ctx.fillRect(0, 0, w, h);

  // Desk switchboard baseline
  const left = 84;
  const right = w - 84;
  const span = right - left;

  drawNounOn(ctx, P1_DAY, 14, h / 2 - 28, 56, false);
  drawNounOn(ctx, P2_DAY, w - 70, h / 2 - 28, 56, true);

  // Two intercom strips: top = phrase, bottom = live echo
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(left, 46);
  ctx.lineTo(right, 46);
  ctx.moveTo(left, 98);
  ctx.lineTo(right, 98);
  ctx.stroke();

  ctx.fillStyle = '#8f9bc0';
  ctx.font = '600 10px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'left';
  ctx.fillText('CALL', left, 22);
  ctx.fillText('ECHO', left, 130);

  const count = Math.max(OPENING_LENGTH, state.phrase.length);
  const stepX = count > 1 ? span / (count - 1) : 0;

  for (let i = 0; i < state.phrase.length; i++) {
    const cx = count === 1 ? left + span / 2 : left + i * stepX;
    const hideColor = state.audioOnly && (state.phase === 'playback' || (state.phase === 'echo' && i >= state.attempt.length));
    const isPlaying = i === playbackIdx;
    ctx.fillStyle = hideColor ? '#44527a' : TONE_COLORS[state.phrase[i].tone];
    ctx.beginPath();
    ctx.arc(cx, 46, isPlaying ? 13 : 9, 0, Math.PI * 2);
    ctx.fill();
    if (!hideColor) {
      ctx.fillStyle = '#0d1222';
      ctx.font = '700 10px ui-monospace, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(RESONATORS[state.phrase[i].tone].note[0], cx, 50);
    }
  }

  for (let i = 0; i < state.attempt.length; i++) {
    const cx = count === 1 ? left + span / 2 : left + i * stepX;
    const att = state.attempt[i];
    ctx.fillStyle = att.grade === 'miss' ? '#ef4b30' : att.grade === 'exact' ? '#5ee0b8' : '#ffb81f';
    ctx.beginPath();
    ctx.arc(cx, 98, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0d1222';
    ctx.font = '700 10px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(att.grade === 'miss' ? '×' : RESONATORS[att.tone].note[0], cx, 102);
  }
}

updateUI();
