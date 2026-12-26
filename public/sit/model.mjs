export const durations = [1, 3, 10];
export function progress(start, now, minutes) {
  if (!durations.includes(minutes) || !Number.isFinite(start) || !Number.isFinite(now)) throw new RangeError('invalid clock');
  return Math.max(0, Math.min(1, (now - start) / (minutes * 60000)));
}
export function sceneAt(p) {
  if (!Number.isFinite(p)) throw new RangeError('invalid progress');
  p = Math.max(0, Math.min(1, p));
  return { light: 45 + 125 * p, warmth: p * .22, lean: -4 + 8 * p };
}
