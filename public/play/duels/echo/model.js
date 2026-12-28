// Echo Duel: pure deterministic 1v1 call-and-response pitch & rhythm battle. CC0.

export const RESONATOR_COUNT = 4;
export const OPENING_LENGTH = 3;
export const MAX_PHRASE = 8;
export const MIN_GAP_MS = 140;
export const MAX_GAP_MS = 950;
export const EXACT_WINDOW_MS = 175;
export const CLOSE_WINDOW_MS = 340;

export const BOT_ECHO_SKILL = Object.freeze({
  easy: Object.freeze({ baseError: 0.14, perNote: 0.08, jitterMs: 130 }),
  office: Object.freeze({ baseError: 0.06, perNote: 0.055, jitterMs: 75 }),
  sharp: Object.freeze({ baseError: 0.02, perNote: 0.032, jitterMs: 38 }),
});

function hashUnit(n) {
  let x = (n * 1103515245 + 12345) >>> 0;
  x ^= x >>> 13;
  x = Math.imul(x, 1597334677) >>> 0;
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
}

export function clampGap(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return 320;
  return Math.round(Math.max(MIN_GAP_MS, Math.min(MAX_GAP_MS, ms)));
}

export function createMatch({
  targetScore = 3,
  mode = '2p',
  difficulty = 'office',
  audioOnly = false,
  starter = 1,
} = {}) {
  const safeTarget = Math.max(1, Math.min(7, Math.floor(targetScore)));
  const safeDiff = Object.hasOwn(BOT_ECHO_SKILL, difficulty) ? difficulty : 'office';
  const first = starter === 2 ? 2 : 1;
  return {
    phase: 'ready', // ready | compose | playback | echo | raise | round_end | over
    mode: mode === '1p' ? '1p' : '2p',
    difficulty: safeDiff,
    audioOnly: Boolean(audioOnly),
    targetScore: safeTarget,
    scores: { 1: 0, 2: 0 },
    round: 0,
    challenger: first,
    defender: first === 1 ? 2 : 1,
    phrase: [], // [{ tone: 0..3, gapMs: number }]
    attempt: [], // [{ tone, gapMs, errorMs, grade }]
    lastTapAt: null,
    bestChain: 0,
    lastResult: null,
    winner: null,
  };
}

export function startRound(state, starter) {
  if (state.phase === 'over') return state;
  const who = starter === 1 || starter === 2 ? starter : state.challenger;
  return {
    ...state,
    phase: 'compose',
    round: state.round + 1,
    challenger: who,
    defender: who === 1 ? 2 : 1,
    phrase: [],
    attempt: [],
    lastTapAt: null,
    lastResult: null,
  };
}

export function beginEcho(state) {
  if (state.phase !== 'playback') return state;
  return {
    ...state,
    phase: 'echo',
    attempt: [],
    lastTapAt: null,
  };
}

export function gradeTiming(expectedGapMs, actualGapMs) {
  const errorMs = Math.round(Math.abs(actualGapMs - expectedGapMs));
  if (errorMs <= EXACT_WINDOW_MS) return { errorMs, grade: 'exact' };
  if (errorMs <= CLOSE_WINDOW_MS) return { errorMs, grade: 'close' };
  return { errorMs, grade: 'steady' };
}

export function evaluateEcho(phrase, attempt) {
  if (!Array.isArray(phrase) || !Array.isArray(attempt) || phrase.length === 0) {
    return { ok: false, exactCount: 0, meanErrorMs: 0, grade: 'miss' };
  }
  if (attempt.length !== phrase.length) {
    return { ok: false, exactCount: 0, meanErrorMs: 0, grade: 'miss' };
  }
  let exactCount = 0;
  let totalErr = 0;
  let rhythmSteps = 0;
  for (let i = 0; i < phrase.length; i++) {
    if (attempt[i].tone !== phrase[i].tone) {
      return { ok: false, exactCount, meanErrorMs: 0, grade: 'miss' };
    }
    if (i > 0) {
      const g = gradeTiming(phrase[i].gapMs, attempt[i].gapMs);
      totalErr += g.errorMs;
      rhythmSteps += 1;
      if (g.grade === 'exact') exactCount += 1;
    }
  }
  const meanErrorMs = rhythmSteps ? Math.round(totalErr / rhythmSteps) : 0;
  const grade = meanErrorMs <= EXACT_WINDOW_MS ? 'exact' : meanErrorMs <= CLOSE_WINDOW_MS ? 'close' : 'steady';
  return { ok: true, exactCount, meanErrorMs, grade };
}

export function tapResonator(state, player, tone, nowMs) {
  if (tone < 0 || tone >= RESONATOR_COUNT || !Number.isInteger(tone)) {
    return { state, event: null };
  }
  const safeNow = Number.isFinite(nowMs) ? nowMs : 0;

  if (state.phase === 'compose') {
    if (player !== state.challenger) return { state, event: null };
    const gapMs = state.phrase.length === 0 ? 0 : clampGap(safeNow - (state.lastTapAt ?? safeNow));
    const phrase = [...state.phrase, { tone, gapMs }];
    const done = phrase.length >= OPENING_LENGTH;
    const next = {
      ...state,
      phrase,
      lastTapAt: safeNow,
      bestChain: Math.max(state.bestChain, phrase.length),
      phase: done ? 'playback' : 'compose',
    };
    return { state: next, event: { type: done ? 'phrase_ready' : 'compose_tap', player, tone, count: phrase.length } };
  }

  if (state.phase === 'echo') {
    if (player !== state.defender) return { state, event: null };
    const idx = state.attempt.length;
    const expected = state.phrase[idx];
    if (!expected) return { state, event: null };
    const gapMs = idx === 0 ? 0 : clampGap(safeNow - (state.lastTapAt ?? safeNow));

    if (tone !== expected.tone) {
      const scorer = state.challenger;
      const scores = { ...state.scores, [scorer]: state.scores[scorer] + 1 };
      const over = scores[scorer] >= state.targetScore;
      const next = {
        ...state,
        scores,
        phase: over ? 'over' : 'round_end',
        winner: over ? scorer : null,
        challenger: scorer === 1 ? 2 : 1,
        defender: scorer,
        attempt: [...state.attempt, { tone, gapMs, errorMs: 0, grade: 'miss' }],
        lastResult: { scorer, reason: 'miss', expectedTone: expected.tone, actualTone: tone, chain: state.phrase.length },
      };
      return { state: next, event: { type: 'miss', player, expectedTone: expected.tone, actualTone: tone, scorer, over } };
    }

    const timing = idx === 0 ? { errorMs: 0, grade: 'exact' } : gradeTiming(expected.gapMs, gapMs);
    const attempt = [...state.attempt, { tone, gapMs, ...timing }];
    const finished = attempt.length >= state.phrase.length;

    if (!finished) {
      return {
        state: { ...state, attempt, lastTapAt: safeNow },
        event: { type: 'echo_hit', player, tone, index: idx, grade: timing.grade, errorMs: timing.errorMs },
      };
    }

    const summary = evaluateEcho(state.phrase, attempt);
    if (state.phrase.length >= MAX_PHRASE) {
      const scorer = state.defender;
      const scores = { ...state.scores, [scorer]: state.scores[scorer] + 1 };
      const over = scores[scorer] >= state.targetScore;
      const next = {
        ...state,
        attempt,
        scores,
        bestChain: Math.max(state.bestChain, state.phrase.length),
        phase: over ? 'over' : 'round_end',
        winner: over ? scorer : null,
        challenger: scorer === 1 ? 2 : 1,
        defender: scorer,
        lastResult: { scorer, reason: 'max_chain', summary, chain: state.phrase.length },
      };
      return { state: next, event: { type: 'max_clear', player, scorer, summary, over } };
    }

    const next = {
      ...state,
      attempt,
      lastTapAt: safeNow,
      phase: 'raise',
    };
    return { state: next, event: { type: 'echo_complete', player, summary } };
  }

  if (state.phase === 'raise') {
    if (player !== state.defender) return { state, event: null };
    const gapMs = clampGap(safeNow - (state.lastTapAt ?? safeNow));
    const phrase = [...state.phrase, { tone, gapMs }];
    const nextChallenger = state.defender;
    const nextDefender = state.challenger;
    const next = {
      ...state,
      phrase,
      attempt: [],
      challenger: nextChallenger,
      defender: nextDefender,
      lastTapAt: null,
      bestChain: Math.max(state.bestChain, phrase.length),
      phase: 'playback',
    };
    return { state: next, event: { type: 'raised', player, tone, length: phrase.length } };
  }

  return { state, event: null };
}

export function makeBotOpening(seed = 1) {
  const gaps = [0, 260, 340];
  const out = [];
  for (let i = 0; i < OPENING_LENGTH; i++) {
    const tone = Math.floor(hashUnit(seed * 41 + i * 17 + 3) * RESONATOR_COUNT);
    const gapMs = i === 0 ? 0 : clampGap(gaps[i] + (hashUnit(seed * 19 + i) - 0.5) * 140);
    out.push({ tone, gapMs });
  }
  return out;
}

export function planBotTurn(state) {
  const skill = BOT_ECHO_SKILL[state.difficulty] || BOT_ECHO_SKILL.office;
  const seed = state.round * 131 + state.phrase.length * 29 + state.scores[1] * 7 + state.scores[2] * 11 + 5;
  const failChance = Math.min(0.85, skill.baseError + Math.max(0, state.phrase.length - 3) * skill.perNote);
  const willFail = hashUnit(seed) < failChance;
  const failIndex = willFail ? Math.floor(hashUnit(seed + 9) * state.phrase.length) : -1;

  const taps = state.phrase.map((step, i) => {
    const jitter = i === 0 ? 0 : Math.round((hashUnit(seed + i * 13) * 2 - 1) * skill.jitterMs);
    const gapMs = i === 0 ? 0 : clampGap(step.gapMs + jitter);
    const tone = i === failIndex ? (step.tone + 1 + Math.floor(hashUnit(seed + 77) * 3)) % RESONATOR_COUNT : step.tone;
    return { tone, gapMs };
  });

  const raiseTone = Math.floor(hashUnit(seed + 101) * RESONATOR_COUNT);
  const raiseGapMs = clampGap(260 + Math.round(hashUnit(seed + 109) * 260));
  return { taps, willFail, raise: { tone: raiseTone, gapMs: raiseGapMs } };
}
