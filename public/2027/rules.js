/* 2027, so far: the sums. pure, no DOM. every hour comes from world.json; `world` is that file */
export const MINUTE = 60000, HOUR = 3600000, DAY = 86400000;

/* where the world's got to at time t. a midnight has happened on its own second */
export function now(t, world) {
  const zones = world.zones;
  let n = 0;
  while (n < zones.length && Date.parse(zones[n].at) <= t) n++;
  const last = n ? zones[n - 1] : null;
  return { happened: n, last, next: zones[n] || null, share: last ? last.sofar : 0, everybody: n === zones.length, nobody: n === 0 };
}

/* the big word. "a few" under a tenth of a percent; never "100%" while somebody's still waiting */
export function big(state) {
  const s = state.share;
  if (state.nobody) return { word: "nobody" };
  if (state.everybody) return { word: "everybody" };
  if (s < 0.1) return { word: "afew" };
  return { percent: s < 1 ? Math.round(s * 10) / 10 : s < 99 ? Math.round(s) : Math.min(99.9, Math.floor(s * 10) / 10) };
}

const UNITS = [["day", DAY], ["hour", HOUR], ["minute", MINUTE], ["second", 1000]];
const SAY = {
  en: { one: (u) => `1 ${u}`, many: (n, u) => `${n} ${u}s`, and: ", " },
  zh: { one: (u) => ZH[u].replace("{n}", 1), many: (n, u) => ZH[u].replace("{n}", n), and: "" }
};
const ZH = { day: "{n}天", hour: "{n}小时", minute: "{n}分钟", second: "{n}秒" };
/* one unit, rounded down, never nought. two when asked: "7 days, 3 hours" */
export function howLong(ms, lang = "en", two = false) {
  const say = SAY[lang] || SAY.en, left = Math.max(1000, Math.floor(ms) || 0);
  const word = (n, u) => n === 1 ? say.one(u) : say.many(n, u);
  const i = UNITS.findIndex(([, size]) => left >= size), [unit, size] = UNITS[i], n = Math.floor(left / size);
  if (!two || i === UNITS.length - 1) return word(n, unit);
  const [next, small] = UNITS[i + 1], m = Math.floor(left % size / small);
  return m ? word(n, unit) + say.and + word(m, next) : word(n, unit);
}

/* the square for a browser's time zone. `offset`, in hours, is for names nobody's heard of */
export function spotOf(zoneName, offset, world) {
  const spot = (name) => Object.prototype.hasOwnProperty.call(world.spots, name) ? world.spots[name] : null;
  const named = String(zoneName || ""), old = Object.prototype.hasOwnProperty.call(world.old, named) ? world.old[named] : "";
  let found = spot(named) || spot(old);
  if (!found) {
    const near = Number.isFinite(offset) ? offset : 0;
    /* the first place in that offset's midnight, or in the nearest one there is */
    const zone = world.zones.reduce((a, z) => Math.abs(z.offset - near) < Math.abs(a.offset - near) ? z : a);
    const here = Object.values(world.spots).filter((s) => s[2] === zone.offset);
    found = here.find((s) => zone.places.includes(s[3])) || here[0];
  }
  const [column, row, off, town] = found;
  return { column, row, offset: off, town };
}

/* the moment a place with this offset gets to 2027, by the file */
export const midnight = (offset, world) => { const z = world.zones.find((x) => x.offset === offset); return z ? Date.parse(z.at) : Date.UTC(2027, 0, 1) - offset * HOUR; };

/* which zone a letter in world.rows means: A is the first midnight, a is the 27th */
export const zoneOf = (letter) => letter === "." ? -1 : letter <= "Z" ? letter.charCodeAt(0) - 65 : letter.charCodeAt(0) - 97 + 26;

/* a zone's squares, in the order they light up: east to west. past the date line counts as further east */
export function sweep(world, index) {
  const cells = [], far = world.zones[index].offset >= 12;
  world.rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (zoneOf(row[x]) === index) cells.push([x, y]); });
  const east = ([x]) => far && x < 40 ? x + world.cols : x;
  return cells.sort((a, b) => east(b) - east(a) || a[1] - b[1]);
}
