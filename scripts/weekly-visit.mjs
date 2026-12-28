// One invitation after the desk list. The builder already knows today's date in El Segundo.
const outings = [
  ["play a round at Micro Club", "https://pointcast.xyz/micro-club/"],
  ["pull a thread and read its message on PointCast", "https://pointcast.xyz/loom/cloth/"],
  ["weave a tune at Tone Bloom", "https://tonebloom.xyz/bloom/warp-and-weft"],
];
const monday = Date.UTC(2026, 11, 28);
export function visit(dateIso) {
  const week = Math.floor((Date.parse(dateIso + "T00:00:00Z") - monday) / (7 * 86400000));
  const [label, url] = outings[(week % outings.length + outings.length) % outings.length];
  return { label, url };
}
