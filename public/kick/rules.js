/* 2026's standing in the parking lot. one good kick on the last number and it's 2027. everything here is sums, no page */
export const GW = 180, GH = 240, BOARD = { x: 16, y: 62, w: 34, h: 46, gap: 4 }, SPOT = { x: 90, y: 208 }, FLY = .46;
export const sd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
/* the ring that shows where it'll go. it gets a bit quicker every time */
export const pace = (kicks) => Math.max(1.35, 2.35 - .12 * kicks);
export function ring(t, kicks = 0, calm = false) { const T = pace(calm ? 0 : kicks) * (calm ? 1.7 : 1); return { x: 90 + 84 * Math.sin((t / T) * 6.2832), y: 84 + 30 * Math.sin((t / (T * 1.63)) * 6.2832 + 1.1) }; }
/* where that is: a number, or a window, or a car, or under it */
export function land(x, y) {
  if (x < BOARD.x - 1 || x > BOARD.x + 4 * BOARD.w + 3 * BOARD.gap + 1) return { on: "car", side: x < 90 ? 0 : 1 };
  if (y < BOARD.y) return { on: "window", n: Math.min(8, Math.max(0, Math.floor((x - 4) / 19))) + (sd(Math.round(x * 3 + y)) < .5 ? 0 : 9) };
  if (y > BOARD.y + BOARD.h) return { on: "under" };
  for (let i = 0; i < 4; i++) { const a = BOARD.x + i * (BOARD.w + BOARD.gap); if (x >= a - 1 && x <= a + BOARD.w + 1) return { on: "number", i }; } return { on: "post" };
}
export const bump = (year, i) => [...year].map((d, n) => (n === i ? String((Number(d) + 1) % 10) : d)).join("");
export const YEARS = {
  3026: ["3026. the printer’s still offline.", "3026. somebody just replied all.", "3026. that meeting’s nearly finished.", "3026. your password expired a while ago."],
  2126: ["2126. they’ve put your keyboard in a museum.", "2126. there’s still something in the fridge with your name on it.", "2126. somebody’s clearing out your desk.", "2126. everybody’s retired. even the couch."],
  2036: ["2036. you skipped ten performance reviews.", "2036. ten more years of that chair.", "2036. the free trial’s still going.", "2036. that’s ten birthdays you owe somebody."]
};
const nth = (n) => ["a", "another", "a third", "a fourth", "a fifth"][n - 1] || "yet another";
export function say(hit, { kicks, windows }) {
  if (hit.on === "number") { if (hit.i === 3) return "2027."; const l = YEARS[bump("2026", hit.i)]; return l[(kicks * 3 + hit.i) % l.length]; }
  if (hit.on === "window") return windows === 1 ? "that was a window." : windows === 2 ? "that was also a window." : windows === 3 ? "three windows. there’s a draft now." : windows < 18 ? `that’s ${nth(windows)} window. there are ${18 - windows} left.` : "that’s all of them.";
  if (hit.on === "car") return ["that was somebody’s car.", "it’s the car that goes off anyway.", "the car again. still 2026."][kicks % 3]; if (hit.on === "under") return ["it went under. still 2026.", "straight through its legs. still 2026.", "low. the grass is fine. still 2026."][kicks % 3]; return "off the post.";
}
const many = (n, w) => `${n === 1 ? "one" : n} ${w}${n === 1 ? "" : "s"}`;
export function result({ kicks, windows, went }) { const by = [...new Set(went)]; return { head: kicks === 1 ? "one kick. who are you?" : `it took you ${kicks} kicks.`, more: [windows ? `${many(windows, "window")}, which he’s sweeping up now.` : "", by.length ? `you went by way of ${by.length === 1 ? by[0] : `${by.slice(0, -1).join(", ")} and ${by.at(-1)}`}.` : ""].filter(Boolean).join(" ") }; }
export const share = ({ kicks, windows, went }) => { const by = [...new Set(went)]; return `i kicked 2026 into 2027. it took ${many(kicks, "kick")}${windows ? ` and ${many(windows, "window")}` : ""}${by.length ? `, by way of ${by.join(" and ")}` : ""}.`; };
