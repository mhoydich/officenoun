// CC0. A departed room is sealed; its light can never change again.
export function adjacent(level, a, b) {
  return Math.abs(a % level.width - b % level.width) + Math.abs(Math.floor(a / level.width) - Math.floor(b / level.width)) === 1;
}
export function start(level) { return { room: 0, lights: level.lights, sealed: 0, moves: 0 }; }
export function won(level, state) { return state.room === level.wires.length - 1 && state.lights === 0; }
export function act(level, state, room) {
  if (!Number.isInteger(room) || room < 0 || room >= level.wires.length || won(level, state)) return null;
  if (room === state.room) {
    const mask = (1 << room) | (1 << level.wires[room]);
    if (mask & state.sealed) return null;
    return { ...state, lights: state.lights ^ mask, moves: state.moves + 1 };
  }
  if (!adjacent(level, state.room, room) || (state.sealed & (1 << room)) || (state.lights & (1 << state.room))) return null;
  return { ...state, room, sealed: state.sealed | (1 << state.room), moves: state.moves + 1 };
}
export function solve(level, initial = start(level)) {
  const queue = [{ state: initial, path: [] }], seen = new Set();
  for (let i = 0; i < queue.length; i++) {
    const { state, path } = queue[i];
    if (won(level, state)) return path;
    const key = `${state.room}/${state.lights}/${state.sealed}`;
    if (seen.has(key)) continue;
    seen.add(key);
    for (let room = 0; room < level.wires.length; room++) {
      const next = act(level, state, room);
      if (next) queue.push({ state: next, path: [...path, room] });
    }
  }
  return null;
}
