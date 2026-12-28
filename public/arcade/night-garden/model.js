import {random} from '../records.js';

export const COUNT = 30;
export const DIRECTIONS = ['up', 'right', 'down', 'left'];
export const sizeAt = level => level <= 5 ? 3 : level <= 14 ? 4 : level <= 24 ? 5 : 6;
export const rotate = mask => (mask << 1 & 15) | (mask >> 3);
export const leaf = mask => (mask & (mask - 1)) === 0;
const bit = direction => 1 << direction;

export function neighbor(index, direction, size) {
  const dx = [0,1,0,-1][direction];
  const dy = [-1,0,1,0][direction];
  const x = index % size + dx, y = Math.floor(index / size) + dy;
  return x >= 0 && y >= 0 && x < size && y < size ? y * size + x : -1;
}

export function turnsTo(from, to) {
  for (let n = 0; n < 4; n++) {
    if (from === to) return n;
    from = rotate(from);
  }
  return Infinity;
}

export function reach(tiles, root, size) {
  const wet = new Set([root]);
  for (const index of wet) {
    for (let d = 0; d < 4; d++) {
      const other = neighbor(index, d, size);
      if ((tiles[index] & bit(d)) && (tiles[other] & bit((d + 2) % 4))) wet.add(other);
    }
  }
  return wet;
}

export function movable(board, i) {
  const mask = board.solution[i];
  return Number.isInteger(i) && i >= 0 && i < board.solution.length &&
    i !== board.root && !leaf(mask) && mask !== 15;
}

// Join separate components until every tile belongs to one spanning tree.
// A tree has exactly n-1 connections, so lighting all tiles also rules out loose ends.
function grow(size, rng) {
  const forest = Array.from({length:size * size}, (_, i) => i);
  const masks = forest.map(() => 0);
  const edges = [];
  for (const i of forest) {
    for (const d of [1, 2]) {
      const j = neighbor(i, d, size);
      if (j >= 0) edges.push([i, d, j]);
    }
  }
  for (let left = edges.length; left > 0; left--) {
    const k = Math.floor(rng() * left);
    const [i, d, j] = edges[k];
    edges[k] = edges[left - 1];
    if (forest[i] === forest[j]) continue;
    masks[i] |= bit(d);
    masks[j] |= bit((d + 2) % 4);
    const remove = forest[j];
    for (let t = 0; t < forest.length; t++) if (forest[t] === remove) forest[t] = forest[i];
  }
  return masks;
}

// Prove uniqueness before using the tree for hints or a minimum-turn target.
// Row order fixes the top and left inlets. Stop at the second solution.
export function solutions(board) {
  const {solution, size, root} = board;
  const tiles = [];
  let count = 0;
  function search(i) {
    if (i === solution.length) {
      if (reach(tiles, root, size).size === tiles.length) count++;
      return;
    }
    let m = solution[i];
    const above = !!(tiles[i - size] & 4);
    const left = i % size !== 0 && !!(tiles[i - 1] & 2);
    do {
      if (!!(m & 1) === above && !!(m & 8) === left &&
          !(i % size === size - 1 && (m & 2)) && !(i >= solution.length - size && (m & 4))) {
        tiles[i] = m;
        search(i + 1);
      }
      m = rotate(m);
    } while (count < 2 && movable(board, i) && m !== solution[i]);
  }
  search(0);
  return count;
}

export function garden(day, level = 0) {
  const size = level ? sizeAt(level) : 4;
  const rng = random(level ? 8939 + 313 * level : +day + 4147);
  const goal = level ? Math.min(.9, .22 + level * .027) : .72;
  for (let attempt = 0; attempt < 32; attempt++) {
    const solution = grow(size, rng);
    const centers = solution.map((_, i) => i).filter(i => !leaf(solution[i]) &&
      i % size > 0 && i % size < size - 1 && i >= size && i < size * (size - 1));
    const root = centers[Math.floor(rng() * centers.length)] ?? solution.findIndex(m => !leaf(m));
    const board = {size, solution, root};
    if (solutions(board) !== 1) continue;
    const choices = solution.map((_, i) => i).filter(i => movable(board, i));
    const initial = solution.slice();
    const count = Math.min(choices.length, Math.max(2, Math.round(choices.length * goal)));
    let target = 0;
    for (let j = 0; j < count; j++) {
      const [i] = choices.splice(Math.floor(rng() * choices.length), 1);
      const remaining = level && level <= 3 ? 1 : 1 + Math.floor(3 * rng());
      for (let t = 0; t < 4 - remaining; t++) initial[i] = rotate(initial[i]);
      if (initial[i] === solution[i]) initial[i] = rotate(initial[i]);
      target += turnsTo(initial[i], solution[i]);
    }
    if (target) return {...board, initial, target};
  }
  // A snake with both ends pinned is always solvable, even for an unlucky seed.
  const solution = Array(size * size).fill(0);
  let last = 0;
  for (let n = 1; n < solution.length; n++) {
    const row = Math.floor(n / size);
    const i = row * size + (row % 2 ? size - 1 - n % size : n % size);
    const d = i === last + size ? 2 : i === last + 1 ? 1 : 3;
    solution[last] |= bit(d);
    solution[i] |= bit((d + 2) % 4);
    last = i;
  }
  const initial = solution.slice();
  initial[1] = rotate(initial[1]);
  initial[2] = rotate(initial[2]);
  return {size, solution, root:size, initial, target:1 + turnsTo(initial[2], solution[2])};
}

export function hint(board, tiles) {
  const {root, size, solution} = board;
  // Walk the intended path outward and show the first broken stem.
  const seen = new Set([root]);
  for (const i of seen) {
    if (tiles[i] !== solution[i]) return i;
    for (let d = 0; d < 4; d++) {
      if (solution[i] & bit(d)) seen.add(neighbor(i, d, size));
    }
  }
  return -1;
}
