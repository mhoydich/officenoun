// CC0. Time advances in floor-distance units plus one unit to open the doors.
export const SHIFTS = [
  [{from:0,to:2,patience:15},{from:0,to:3,patience:17},{from:2,to:0,patience:19},{from:3,to:1,patience:22}],
  [{from:0,to:4,patience:19},{from:1,to:3,patience:17},{from:1,to:4,patience:21},{from:2,to:0,patience:17},{from:3,to:0,patience:22},{from:4,to:2,patience:24}],
  [{from:0,to:4,patience:17},{from:0,to:3,patience:16},{from:1,to:4,patience:15},{from:1,to:2,patience:12},{from:2,to:0,patience:17},{from:3,to:1,patience:21},{from:4,to:0,patience:24},{from:4,to:2,patience:22}]
];
export function start(shift = 0, score = 0) {
  return { shift, floor: 0, time: 0, score, delivered: 0, missed: 0, people: SHIFTS[shift].map((p, id) => ({...p, id, day: 31 + shift * 10 + id, left: p.patience, status: 'waiting'})) };
}
export function done(s) { return s.people.every(p => p.status === 'home' || p.status === 'stairs'); }
export function travel(s, floor) {
  if (!Number.isInteger(floor) || floor < 0 || floor > 4 || done(s)) return s;
  const cost = Math.abs(s.floor - floor) + 1;
  let score = s.score, delivered = s.delivered, missed = s.missed;
  const people = s.people.map(p => {
    if (p.status === 'home' || p.status === 'stairs') return {...p};
    const q = {...p, left: Math.max(0, p.left - cost)};
    // Arriving exactly at zero is just in time.
    if (p.status === 'riding' && p.to === floor && p.left >= cost) {
      q.status = 'home'; score += 100 + q.left * 5; delivered++;
    } else if (p.left < cost) { q.status = 'stairs'; missed++; }
    return q;
  });
  let seats = 4 - people.filter(p => p.status === 'riding').length;
  for (const p of people.filter(p => p.status === 'waiting' && p.from === floor).sort((a,b) => a.left - b.left || a.id - b.id)) {
    if (seats-- > 0) p.status = 'riding';
  }
  return {...s, floor, time:s.time + cost, score, delivered, missed, people};
}
