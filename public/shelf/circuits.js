// Every walk begins with Socks (A). An entire trip in reverse is the same loop.
export function loopKey(walk) {
  const other = walk[0] + [...walk.slice(1)].reverse().join("");
  return walk < other ? walk : other;
}

export function circuits(links) {
  const size = Object.keys(links).length, closed = [];
  function visit(walk) {
    const next = links[walk.at(-1)];
    if (walk.length === size) {
      if (next.includes("A")) closed.push(walk);
      return;
    }
    for (const card of next) if (!walk.includes(card)) visit(walk + card);
  }
  visit("A");
  return closed;
}

// Find the smallest backtrack to a new loop. Once the set is complete
// any route will do. Both directions are candidates.
export function nextStop(walk, paths, found) {
  const unseen = paths.filter(p => !found.has(loopKey(p)));
  const candidates = unseen.length ? unseen : paths;
  for (let keep = walk.length; keep; keep--) {
    const prefix = walk.slice(0,keep);
    const route = candidates.find(p => p.startsWith(prefix));
    if (route) return {undo:walk.length-keep, next:route[keep]};
  }
  return null;
}
