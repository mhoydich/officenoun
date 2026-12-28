import { mix } from "./editions.js";

export const squares = n => Array.from({length:n*n}, (_,i) => i);
export function neighbors(i,side) {
  return [i >= side ? i-side : -1, i%side < side-1 ? i+1 : -1,
    i < side*(side-1) ? i+side : -1, i%side ? i-1 : -1];
}

export function memoryPath(count, random) {
  function extend(route) {
    if (route.length === count) return route;
    for (const next of mix(neighbors(route.at(-1),4),random)) {
      if (next < 0 || route.includes(next)) continue;
      const result = extend([...route,next]);
      if (result) return result;
    }
  }
  return extend([Math.floor(random()*16)]);
}

export function printTiles(random) {
  const order = squares(3);
  const tiles = mix(order,random);
  // Always displace every piece without repeatedly re-rolling the board.
  for (const i of order) if (tiles[i] === i) {
    const j = (i+1) % order.length;
    [tiles[i],tiles[j]] = [tiles[j],tiles[i]];
  }
  return tiles;
}

export function oneSwap(tiles) {
  const i = tiles.findIndex((value,index) => value !== index);
  return i < 0 ? null : [i,tiles.indexOf(i)];
}

export function connectedPaint(board) {
  const side = Math.sqrt(board.length);
  const patch = new Set([0]);
  for (const i of patch) for (const next of neighbors(i,side)) {
    if (next !== -1 && board[next] === board[0]) patch.add(next);
  }
  return patch;
}

export function paintRegion(board, ink) {
  const patch = connectedPaint(board);
  return board.map((value,i) => patch.has(i) ? ink : value);
}

export function paintTip(board) {
  const options = [...new Set(board)].filter(color => color !== board[0]);
  return options.map(color => ({color, size:connectedPaint(paintRegion(board,color)).size}))
    .sort((a,b) => b.size - a.size)[0]?.color;
}

export function paintDeal(random) {
  const board = squares(6).map(() => Math.floor(random()*4));
  // All four inks, with one of each in the corners of the sheet.
  mix([0,1,2,3],random).forEach((ink,i) => { board[[0,5,30,35][i]] = ink; });
  let par = 0, sample = board;
  while (connectedPaint(sample).size < board.length) {
    sample = paintRegion(sample,paintTip(sample));
    par++;
  }
  return { board, par };
}

// A slide collects the letter as it passes. The slot catches a loaded
// courier immediately. Unloaded couriers glide past it.
export const slideNames = ["Up","Right","Down","Left"];
export function slideMail(room, state, dir) {
  let { at, loaded } = state;
  if (loaded && at === room.slot) return state;
  for (;;) {
    const next = neighbors(at,6)[dir];
    if (!(next >= 0) || room.walls.includes(next)) break;
    at = next;
    if (at === room.letter) loaded = true;
    if (loaded && at === room.slot) break;
  }
  return {at,loaded};
}

export function mailRoute(room, state = {at:room.start,loaded:false}) {
  const queue = [{state,path:[]}];
  const key = step => step.at + (step.loaded ? 36 : 0);
  const seen = new Set([key(state)]);
  for (const {state:current,path} of queue) {
    if (current.loaded && current.at === room.slot) return path;
    for (const dir of [0,1,2,3]) {
      const next = slideMail(room,current,dir);
      if (seen.has(key(next))) continue;
      seen.add(key(next));
      queue.push({state:next, path:[...path,dir]});
    }
  }
  return null;
}

export function mailRoom(random) {
  for (let attempt = 0; attempt < 80; attempt++) {
    const [start,letter,slot,...rest] = mix(squares(6),random);
    const room = {start,letter,slot,walls:rest.slice(0,8)};
    const path = mailRoute(room);
    if (path && path.length >= 4 && path.length <= 9) return room;
  }
  return {start:0,letter:17,slot:24,walls:[2,9,19,21,25,27,29,34]};
}

// Four-bit masks, clockwise from north. The socket enters the top left
// from the west. The reading lamp sits east of the third row.
export function turnWire(mask) { return ((mask << 1) & 15) | (mask >> 3); }

export function poweredTiles(tiles) {
  const live = new Set();
  if (tiles[0] & 8) live.add(0);
  for (const i of live) {
    neighbors(i,4).forEach((next,d) => {
      if (next >= 0 && (tiles[i] & (1<<d)) && (tiles[next] & (1<<((d+2)%4)))) live.add(next);
    });
  }
  return live;
}

export function lampLit(tiles) {
  return !!(tiles[11] & 2) && poweredTiles(tiles).size === 16;
}

export function lampDeal(random) {
  function lay(path) {
    const at = path.at(-1);
    if (at === 11) return path.length === 16 ? path : null;
    for (const next of mix(neighbors(at,4),random)) {
      if (next < 0 || path.includes(next)) continue;
      const connection = lay([...path,next]);
      if (connection) return connection;
    }
  }
  const route = lay([0]);
  const solution = squares(4).map(i => {
    const step = route.indexOf(i), near = neighbors(i,4);
    const from = i === 0 ? 3 : near.indexOf(route[step-1]);
    const to = i === 11 ? 1 : near.indexOf(route[step+1]);
    return (1 << from) | (1 << to);
  });
  const tiles = solution.map(mask => {
    for (let n = Math.floor(random()*4); n > 0; n--) mask = turnWire(mask);
    return mask;
  });
  if (lampLit(tiles)) tiles[0] = turnWire(tiles[0]);
  return {solution,tiles};
}

// Projectile from and to the same height. The wind term is drift during
// flight. Positions are percentages of the printed landscape.
export function letterArc(angle, force, wind, t = 1) {
  const rad = angle * Math.PI/180;
  const vertical = force * Math.sin(rad);
  return {
    x:6 + (force * Math.cos(rad) * 2/100 + wind/70) * vertical * t,
    height:2 * vertical * vertical/100 * t * (1-t)
  };
}

export function ponds(random) {
  return [9,7,5].map((radius,i) => ({
    x:32 + i*17 + Math.floor(random()*16), radius,
    wind: i ? (random() < .5 ? -1 : 1) * (3 + Math.floor(random()*7)) : 0
  }));
}

export function pondTip(pond) {
  let closest = 40;
  const error = force => Math.abs(letterArc(45,force,pond.wind).x - pond.x);
  for (let force = 41; force <= 100; force++) if (error(force) < error(closest)) closest = force;
  return closest;
}

export function trayPosition(elapsed, speed, width, offset) {
  const cycle = ((elapsed / speed) + offset) % 2;
  return (1 - Math.abs(1-cycle)) * (100-width);
}

export function landFile(stack, left) {
  const start = Math.max(stack.left,left);
  const end = Math.min(stack.left,left) + stack.width;
  if (end-start < 1) return null;
  if (Math.abs(stack.left-left) <= 1.5) return { ...stack };
  return {left:start, width:end-start};
}
