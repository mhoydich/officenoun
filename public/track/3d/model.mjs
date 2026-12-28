// CC0. Presentation only: the flat track owns the clock and all race positions.
export function mix(a, b, t) {
  return '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
}
export function pixels(pose, horse) {
  const palette = { b: horse.body, d: horse.dark, s: mix(horse.body, horse.dark, .5), m: mix(horse.body, horse.dark, .35), h: '#241c1a', e: '#14141a' };
  return pose.map.split('\n').slice(1).flatMap((row, y) => [...row].flatMap((key, x) => palette[key] ? [{ x: (x - 28) * .065, y: (33 - y) * .065, color: horse.markings?.(pose, x, y, key) ?? palette[key] }] : []));
}
export function course(distance, lane) {
  // One lap is exactly RACE.LAP (400 lengths), with the post five lengths past the gate.
  const angle = (distance - 5) / 400 * Math.PI * 2;
  const rx = 22 + lane * .73, rz = 11 + lane * .73;
  return { x: Math.sin(angle) * rx, z: Math.cos(angle) * rz, yaw: Math.atan2(Math.sin(angle) * rz, Math.cos(angle) * rx) };
}
export function poseIndex(kind, gait, maps) {
  return Math.floor(((gait % 1 + 1) % 1) * maps[kind].length);
}
export function snapshot(track, ms, numbers) {
  const s = track.at(ms, numbers);
  return { ...s, horses: s.horses.map(h => ({ ...h, point: course(h.s ?? 0, h.i) })) };
}
export function pacific(ms) {
  return new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', weekday: 'short', hour: 'numeric', minute: '2-digit', second: '2-digit', timeZoneName: 'short' }).format(ms);
}
