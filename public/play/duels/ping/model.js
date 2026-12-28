// Radar Ping: pure deterministic 1v1 stereo acoustic pong model. CC0.

export const ZONE_WIDTH = 0.22;
export const SWEET_START = 0.03;
export const SWEET_END = 0.11;
export const WHIFF_COOLDOWN = 0.36;
export const BASE_SPEED = 0.42;
export const MAX_SPEED = 1.48;

export const BOT_PROFILES = Object.freeze({
  easy: Object.freeze({ target: 0.84, jitter: 0.09, missChance: 0.22 }),
  office: Object.freeze({ target: 0.90, jitter: 0.055, missChance: 0.10 }),
  sharp: Object.freeze({ target: 0.935, jitter: 0.028, missChance: 0.03 }),
});

export function createMatch({
  targetScore = 5,
  mode = '2p',
  difficulty = 'office',
  blackout = false,
  server = 1,
} = {}) {
  const safeTarget = Math.max(1, Math.min(11, Math.floor(targetScore)));
  const safeDiff = Object.hasOwn(BOT_PROFILES, difficulty) ? difficulty : 'office';
  return {
    phase: 'ready', // ready | rally | point | over
    mode: mode === '1p' ? '1p' : '2p',
    difficulty: safeDiff,
    blackout: Boolean(blackout),
    targetScore: safeTarget,
    scores: { 1: 0, 2: 0 },
    server: server === 2 ? 2 : 1,
    x: 0.5,
    vx: 0,
    rally: 0,
    bestRally: 0,
    timbre: 'wood', // wood | bell | glass
    cooldown: { 1: 0, 2: 0 },
    tickTimer: 0,
    pointPause: 0,
    lastPoint: null,
    winner: null,
    botPlanX: null,
    serveCount: 0,
  };
}

function hashUnit(n) {
  let x = (n * 1103515245 + 12345) >>> 0;
  x ^= x >>> 13;
  x = Math.imul(x, 1597334677) >>> 0;
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
}

export function planBotStrike(state) {
  const profile = BOT_PROFILES[state.difficulty] || BOT_PROFILES.office;
  const seed = state.serveCount * 97 + state.rally * 31 + state.scores[1] * 7 + state.scores[2] * 13 + 1;
  if (hashUnit(seed) < profile.missChance) {
    return 1.08; // intentional late swing / miss
  }
  const spread = (hashUnit(seed + 5) * 2 - 1) * profile.jitter;
  return Math.max(1 - ZONE_WIDTH + 0.02, Math.min(0.985, profile.target + spread));
}

export function serve(state) {
  if (state.phase === 'over') return state;
  const dir = state.server === 1 ? 1 : -1;
  const next = {
    ...state,
    phase: 'rally',
    x: state.server === 1 ? 0.14 : 0.86,
    vx: dir * BASE_SPEED,
    rally: 0,
    timbre: 'wood',
    cooldown: { 1: 0, 2: 0 },
    tickTimer: 0,
    pointPause: 0,
    lastPoint: null,
    serveCount: state.serveCount + 1,
    botPlanX: null,
  };
  if (next.mode === '1p' && next.vx > 0) {
    next.botPlanX = planBotStrike(next);
  }
  return next;
}

export function proximityFor(state) {
  const distToTarget = state.vx < 0 ? state.x : 1 - state.x;
  return Math.max(0, Math.min(1, 1 - distToTarget));
}

export function inStrikeZone(state, player) {
  if (state.phase !== 'rally') return false;
  if (player === 1) return state.vx < 0 && state.x >= 0 && state.x <= ZONE_WIDTH;
  if (player === 2) return state.vx > 0 && state.x <= 1 && state.x >= 1 - ZONE_WIDTH;
  return false;
}

export function isSweetSpot(state, player) {
  if (!inStrikeZone(state, player)) return false;
  const edgeDist = player === 1 ? state.x : 1 - state.x;
  return edgeDist >= SWEET_START && edgeDist <= SWEET_END;
}

export function tickInterval(state) {
  const prox = proximityFor(state);
  return 0.25 - prox * 0.185; // 250ms at far side down to 65ms at strike wall
}

export function timbreForRally(rally, perfect) {
  if (rally >= 6 || (rally >= 4 && perfect)) return 'glass';
  if (rally >= 2 || perfect) return 'bell';
  return 'wood';
}

export function strike(state, player) {
  if (state.phase !== 'rally') return { state, events: [] };
  if (player !== 1 && player !== 2) return { state, events: [] };
  if (state.cooldown[player] > 0) {
    return { state, events: [{ type: 'cooldown', player }] };
  }

  const pan = player === 1 ? -0.85 : 0.85;
  if (!inStrikeZone(state, player)) {
    const next = {
      ...state,
      cooldown: { ...state.cooldown, [player]: WHIFF_COOLDOWN },
    };
    return { state: next, events: [{ type: 'whiff', player, pan }] };
  }

  const perfect = isSweetSpot(state, player);
  const speedBoost = perfect ? 1.16 : 1.07;
  const speed = Math.min(MAX_SPEED, Math.abs(state.vx) * speedBoost);
  const nextVx = player === 1 ? speed : -speed;
  const rally = state.rally + 1;
  const timbre = timbreForRally(rally, perfect);
  const next = {
    ...state,
    vx: nextVx,
    rally,
    bestRally: Math.max(state.bestRally, rally),
    timbre,
    tickTimer: 0.04,
    cooldown: { ...state.cooldown, [player]: 0.08 },
    botPlanX: null,
  };
  if (next.mode === '1p' && next.vx > 0) {
    next.botPlanX = planBotStrike(next);
  }
  return {
    state: next,
    events: [{ type: 'strike', player, quality: perfect ? 'perfect' : 'good', timbre, pan, rally }],
  };
}

export function step(state, dt) {
  if (!Number.isFinite(dt) || dt <= 0) return { state, events: [] };
  const clampedDt = Math.min(0.05, dt);
  const events = [];

  if (state.phase === 'point') {
    const left = state.pointPause - clampedDt;
    if (left <= 0) {
      const served = serve(state);
      return { state: served, events: [{ type: 'serve', server: served.server }] };
    }
    return { state: { ...state, pointPause: left }, events };
  }

  if (state.phase !== 'rally') return { state, events };

  let next = {
    ...state,
    cooldown: {
      1: Math.max(0, state.cooldown[1] - clampedDt),
      2: Math.max(0, state.cooldown[2] - clampedDt),
    },
    x: state.x + state.vx * clampedDt,
    tickTimer: state.tickTimer - clampedDt,
  };

  if (next.mode === '1p' && next.vx > 0 && next.botPlanX !== null && next.x >= next.botPlanX && next.x <= 1) {
    const res = strike(next, 2);
    next = res.state;
    events.push(...res.events);
  }

  if (next.x < 0 || next.x > 1) {
    const scorer = next.x < 0 ? 2 : 1;
    const scores = { ...next.scores, [scorer]: next.scores[scorer] + 1 };
    const over = scores[scorer] >= next.targetScore;
    const updated = {
      ...next,
      x: next.x < 0 ? 0 : 1,
      vx: 0,
      scores,
      phase: over ? 'over' : 'point',
      server: scorer === 1 ? 2 : 1,
      pointPause: over ? 0 : 1.35,
      lastPoint: { scorer, rally: next.rally },
      winner: over ? scorer : null,
      botPlanX: null,
    };
    events.push({ type: 'score', scorer, rally: next.rally, over });
    return { state: updated, events };
  }

  if (next.tickTimer <= 0) {
    const pan = next.x * 1.9 - 0.95;
    const approaching = next.vx < 0 ? 1 : 2;
    const inZone = inStrikeZone(next, approaching);
    events.push({
      type: 'tick',
      pan,
      proximity: proximityFor(next),
      timbre: next.timbre,
      inZone,
      x: next.x,
    });
    next.tickTimer = tickInterval(next);
  }

  return { state: next, events };
}
