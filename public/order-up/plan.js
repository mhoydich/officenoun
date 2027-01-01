/* what goes in, how long it takes, and what time that makes it. nothing here knows about the page */
export const THINGS = [
  ["wash", "a load of laundry", 48, true, "purple", "washingmachine", "square yellow saturated"],
  ["cake", "a cake", 35, false, "teal", "cake", "square black"],
  ["nap", "a nap", 20, false, "blue sky", "pillow", "square red", "have"],
  ["pizza", "a frozen pizza", 15, true, "green", "pizza", "square black"],
  ["pasta", "pasta", 12, false, "red", "macaroni", "square blue"],
  ["shower", "a shower", 10, false, "gold", "shower", "square blue", "have"],
  ["egg", "a soft egg", 7, true, "orange", "egg", "square blue"],
  ["tea", "a pot of tea", 4, false, "red", "mug", "square blue", "make"],
  ["corn", "popcorn", 3, true, "foggrey", "microwave", "square red"],
  ["toast", "toast", 2, true, "red", "toaster", "square blue"],
].map(([id, name, minutes, on, body, head, glasses, verb = "put in"]) => ({ id, name, minutes, on, body, head, glasses, verb }));
/* whoever's looking after something we didn't think of */
export const SPARE = [["green", "pie"], ["orange", "chicken"], ["teal", "potato"], ["purple", "garlic"], ["gold", "noodles"], ["red", "steak"]];
export const MIN = 1, MAX = 720, fit = (n) => Math.min(MAX, Math.max(MIN, Math.round(n) || MIN));
/* the next time the clock says that. for the first minute it's still the one that just went */
export const next = (now, hm) => { const [h, m] = hm.split(":").map(Number), d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0, 0); if (now - d >= 60000) d.setDate(d.getDate() + 1); const y = new Date(d); y.setDate(y.getDate() - 1); return now - y < 60000 && now >= y ? y : d; };
/* soonest first. if two start together, the slow one's on top */
export const plan = (things, ready) => things.filter((t) => t.on).map((t) => ({ ...t, start: new Date(ready - t.minutes * 60000) })).sort((a, b) => a.start - b.start);
export const clock = (d) => `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}`;
export const many = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
/* how long from now, the way you'd say it */
export const gap = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60), h = Math.floor(m / 60); return h ? `${many(h, "hour")}${m % 60 ? ` ${many(m % 60, "minute")}` : ""}` : m >= 2 ? many(m, "minute") : many(s, "second"); };
/* where one thing's got to */
export const state = (t, now, ready) => (now >= ready ? "ready" : now >= t.start ? "in" : "wait");
export const list = (rows, ready) => [`Ready at ${clock(ready)}:`, ...rows.map((r) => `${clock(r.start)} ${r.name}`), "officenoun.xyz/order-up"].join("\n");
