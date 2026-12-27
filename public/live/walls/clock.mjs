// The gallery channel's clock. Nothing in here touches the page: which picture's up, what's being said about it,
// who's on guard, and when somebody's picture comes round again. It's the same for everybody, because it all comes off the time.
export const EACH = 48, START = Date.UTC(2026, 11, 27, 20);
const DAY = 864e5, LA = "America/Los_Angeles";

/** Which one is up, and how far into its forty-eight seconds. */
export function slot(ms, n) {
  const s = (ms - START) / 1000, all = n * EACH, t = ((s % all) + all) % all, i = Math.floor(t / EACH);
  return { i, t: t - i * EACH, left: EACH - (t - i * EACH) };
}

/** The next time picture i comes up. If it's up now, that's now. */
export function turn(i, ms, n) {
  const at = slot(ms, n);
  return at.i === i ? ms - at.t * 1000 : ms - at.t * 1000 + ((i - at.i + n) % n) * EACH * 1000;
}

/** First what it is, with what the artist wrote. Then other things they've made. Then where they started, and who here has whose. */
export function part(t, folk, more = []) {
  const then = folk.some((p) => p.first || p.last || p.has?.length || p.got?.length), on = ["label", ...(more.length > 1 ? ["more"] : []), ...(then ? ["then"] : [])];
  const from = { 1: [0], 2: [0, 22], 3: [0, 17, 32] }[on.length];
  return on[from.findLastIndex((s) => t >= s)];
}

const hour = (ms) => +new Intl.DateTimeFormat("en-US", { timeZone: LA, hour: "numeric", hourCycle: "h23" }).format(ms);
export const GUARDS = [["owl", "an owl"], ["coffeebean", "a coffee bean"], ["wallsafe", "a safe"], ["wall", "a brick wall"], ["capybara", "a capybara"], ["moon", "the moon"]];
/** Six of them, four hours each, by the clock in El Segundo. */
export const guard = (ms) => GUARDS[Math.floor(hour(ms) / 4)];
export const night = (ms) => hour(ms) >= 18 || hour(ms) < 7;

export const today = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: LA, year: "numeric", month: "2-digit", day: "2-digit" }).format(ms);
/** "today", "yesterday", "on Friday", "on November 11" */
export function when(at, ms) {
  const days = Math.round((Date.parse(today(ms)) - Date.parse(at)) / DAY), d = new Date(`${at}T12:00:00Z`);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  const f = (o) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...o }).format(d);
  return days < 7 ? `on ${f({ weekday: "long" })}` : `on ${f({ month: "long", day: "numeric" })}`;
}
export const month = (at) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", year: "numeric" }).format(new Date(`${at}T12:00:00Z`));

const and = (list) => list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`;
/** Who on these walls has whose work at home. Said plainly, and only what's true both ways when we say both. */
export function neighbours(folk, i) {
  const me = folk[i];
  if (!me?.name) return "";
  const named = (list) => list.filter((j) => j !== i && folk[j]?.name);
  const has = named(me.has ?? []), got = named(folk.map((p, j) => (p.has ?? []).includes(i) ? j : -1).filter((j) => j >= 0));
  const both = has.filter((j) => got.includes(j)), only = got.filter((j) => !both.includes(j)), mine = has.filter((j) => !both.includes(j));
  const some = (list, k) => { const n = list.slice(0, k).map((j) => folk[j].name), more = list.length - n.length; return and(more > 0 ? [...n, more === 1 ? "one other person here" : `${more} others here`] : n); };
  const out = [];
  if (both.length === 1) out.push(`${me.name} and ${folk[both[0]].name} each have one of the other’s.`);
  if (both.length > 1) out.push(`${me.name} has one by ${some(both, 2)}, and they each have one by ${me.name}.`);
  if (only.length) out.push(`${some(only, 2)} ${only.length > 1 ? "have" : "has"} one${both.length ? " too" : ` by ${me.name}`}.`);
  else if (!both.length && mine.length) out.push(`${me.name} has one by ${some(mine, 2)}.`);
  return out.slice(0, 2).join(" ");
}
