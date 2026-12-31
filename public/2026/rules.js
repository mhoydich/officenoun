// 2026 closes at midnight, wherever you are. They're keeping it open till quarter past.
export const CLOSE = 15, MOST = 80;
export function mode(d) {
  const y = d.getFullYear(), late = y === 2027 && d.getMonth() === 0 && d.getDate() === 1 && d.getHours() === 0 && d.getMinutes() < CLOSE;
  return y < 2027 ? "open" : late ? "still" : "shut";
}
export const clock = (d) => `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")} ${d.getHours() < 12 ? "am" : "pm"}`;
export function words(d) {
  const m = mode(d);
  if (m === "open") return { title: "2026 is open till 12:15", say: `It was going to close at midnight. We’re keeping it open another fifteen minutes, for anybody who needs a bit longer. It goes by your own clock, and it’s ${clock(d)} where you are.` };
  if (m === "still") { const left = CLOSE - d.getMinutes(); return { title: "Still open", say: `It’s ${clock(d)}. There’s no rush. ${left > 1 ? `He’ll lock up in ${left} minutes` : "He’s got the keys out"}, and not before.` }; }
  return { title: "That’s everybody", say: "2026 closed at 12:15. Thanks for coming. Goodnight." };
}
// how many people are looking in right now, counting you. it's a real count or it isn't there
export const crowd = (n) => (!Number.isInteger(n) || n < 1 ? "" : n === 1 ? "You’ve got the place to yourself." : n === 2 ? "There’s one other person in here." : `There are ${n - 1} other people in here.`);
export const thing = (raw) => [...String(raw || "").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim()].slice(0, MOST).join("").trim();
