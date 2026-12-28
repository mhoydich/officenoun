// High Noon Hum: pure deterministic 1v1 harmonic-unison quick-draw model. CC0.

export const REF_TONES = Object.freeze([220, 246.94, 261.63, 293.66, 329.63]);

export const BOT_DRAW_SKILL = Object.freeze({
  easy: Object.freeze({ minMs: 360, spanMs: 180, feintBite: 0.14 }),
  office: Object.freeze({ minMs: 235, spanMs: 115, feintBite: 0.05 }),
  sharp: Object.freeze({ minMs: 165, spanMs: 75, feintBite: 0.01 }),
});

function hashUnit(n) {
  let x = (n * 1103515245 + 12345) >>> 0;
  x ^= x >>> 13;
  x = Math.imul(x, 1597334677) >>> 0;
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
}

export function buildRoundPlan(seed = 1) {
  const s = Math.max(1, Math.floor(seed));
  const refHz = REF_TONES[Math.floor(hashUnit(s * 17) * REF_TONES.length)];
  const sign = hashUnit(s * 23 + 3) < 0.5 ? 1 : -1;
  const startMag = 26 + hashUnit(s * 31 + 5) * 16; // 26..42 Hz
  const feintRoll = hashUnit(s * 37 + 7);
  const feints = feintRoll < 0.25 ? 0 : feintRoll < 0.78 ? 1 : 2;

  const frames = [{ t: 0, hz: sign * startMag }];
  let cursor = 0;

  for (let i = 0; i < feints; i++) {
    const dipDur = 1.45 + hashUnit(s * 43 + i * 11) * 0.9;
    cursor += dipDur;
    const dipHz = sign * (3.6 + hashUnit(s * 53 + i * 13) * 2.4); // close enough to tempt, clearly beating
    frames.push({ t: Number(cursor.toFixed(3)), hz: Number(dipHz.toFixed(2)), feint: true });

    const pullDur = 0.75 + hashUnit(s * 61 + i * 17) * 0.55;
    cursor += pullDur;
    const pullHz = sign * (15 + hashUnit(s * 67 + i * 19) * 11);
    frames.push({ t: Number(cursor.toFixed(3)), hz: Number(pullHz.toFixed(2)) });
  }

  const finalGlide = 1.85 + hashUnit(s * 73 + 9) * 1.4;
  cursor += finalGlide;
  const lockAtSec = Number(cursor.toFixed(3));
  frames.push({ t: lockAtSec, hz: 0, lock: true });

  return Object.freeze({
    seed: s,
    refHz,
    sign,
    feints,
    lockAtSec,
    frames: Object.freeze(frames.map((f) => Object.freeze(f))),
  });
}

function smoothstep(u) {
  const c = Math.max(0, Math.min(1, u));
  return c * c * (3 - 2 * c);
}

export function sampleTrajectory(plan, elapsedSec) {
  const t = Math.max(0, Number.isFinite(elapsedSec) ? elapsedSec : 0);
  if (t >= plan.lockAtSec) {
    return { detuneHz: 0, beatHz: 0, locked: true, phase: 'locked' };
  }
  const frames = plan.frames;
  for (let i = 0; i < frames.length - 1; i++) {
    const a = frames[i];
    const b = frames[i + 1];
    if (t >= a.t && t <= b.t) {
      const span = Math.max(0.0001, b.t - a.t);
      const frac = Math.max(0, Math.min(1, (t - a.t) / span));
      // Final segment glides down to a crisp 1.8 Hz wobble before snapping dead-still at lockAtSec.
      const targetHz = b.lock ? plan.sign * 1.8 : b.hz;
      const u = b.lock ? frac : smoothstep(frac);
      const detuneHz = a.hz + (targetHz - a.hz) * u;
      return {
        detuneHz,
        beatHz: Math.abs(detuneHz),
        locked: false,
        phase: b.feint ? 'feint' : 'drifting',
      };
    }
  }
  return { detuneHz: 0, beatHz: 0, locked: true, phase: 'locked' };
}

export function planBotAction(plan, difficulty = 'office') {
  const skill = BOT_DRAW_SKILL[difficulty] || BOT_DRAW_SKILL.office;
  const feintFrame = plan.frames.find((f) => f.feint);
  if (feintFrame && hashUnit(plan.seed * 89 + 3) < skill.feintBite) {
    return {
      atSec: Number((feintFrame.t + 0.06).toFixed(3)),
      willFalseStart: true,
    };
  }
  const reactionMs = skill.minMs + hashUnit(plan.seed * 97 + 11) * skill.spanMs;
  return {
    atSec: Number((plan.lockAtSec + reactionMs / 1000).toFixed(3)),
    willFalseStart: false,
  };
}

export function createMatch({
  targetScore = 3,
  mode = '2p',
  difficulty = 'office',
  blindTape = false,
  seed = 1,
} = {}) {
  const safeTarget = Math.max(1, Math.min(7, Math.floor(targetScore)));
  const safeDiff = Object.hasOwn(BOT_DRAW_SKILL, difficulty) ? difficulty : 'office';
  return {
    phase: 'ready', // ready | armed | round_end | over
    mode: mode === '1p' ? '1p' : '2p',
    difficulty: safeDiff,
    blindTape: Boolean(blindTape),
    targetScore: safeTarget,
    scores: { 1: 0, 2: 0 },
    round: 0,
    seed: Math.max(1, Math.floor(seed)),
    plan: null,
    botAction: null,
    bestReactionMs: null,
    lastResult: null,
    winner: null,
  };
}

export function armRound(state) {
  if (state.phase === 'over') return state;
  const round = state.round + 1;
  const plan = buildRoundPlan(state.seed * 13 + round * 7);
  const botAction = state.mode === '1p' ? planBotAction(plan, state.difficulty) : null;
  return {
    ...state,
    phase: 'armed',
    round,
    plan,
    botAction,
    lastResult: null,
  };
}

export function pullKey(state, player, elapsedSec) {
  if (state.phase !== 'armed' || !state.plan) return { state, event: null };
  if (player !== 1 && player !== 2) return { state, event: null };
  const t = Math.max(0, Number.isFinite(elapsedSec) ? elapsedSec : 0);

  if (t < state.plan.lockAtSec) {
    const scorer = player === 1 ? 2 : 1;
    const earlyMs = Math.max(1, Math.round((state.plan.lockAtSec - t) * 1000));
    const scores = { ...state.scores, [scorer]: state.scores[scorer] + 1 };
    const over = scores[scorer] >= state.targetScore;
    const next = {
      ...state,
      scores,
      phase: over ? 'over' : 'round_end',
      winner: over ? scorer : null,
      lastResult: { kind: 'false_start', culprit: player, scorer, earlyMs },
    };
    return { state: next, event: { type: 'false_start', culprit: player, scorer, earlyMs, over } };
  }

  const reactionMs = Math.max(1, Math.round((t - state.plan.lockAtSec) * 1000));
  const scores = { ...state.scores, [player]: state.scores[player] + 1 };
  const over = scores[player] >= state.targetScore;
  const bestReactionMs = state.bestReactionMs === null ? reactionMs : Math.min(state.bestReactionMs, reactionMs);
  const next = {
    ...state,
    scores,
    bestReactionMs,
    phase: over ? 'over' : 'round_end',
    winner: over ? player : null,
    lastResult: { kind: 'draw_win', scorer: player, reactionMs },
  };
  return { state: next, event: { type: 'draw_win', scorer: player, reactionMs, over } };
}
