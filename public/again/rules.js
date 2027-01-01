/* everybody gets one. he's strict about it, up to a point */
export const HIM = { body: "green", head: "watch", glasses: "square red" };
export const clean = (s) => String(s || "").replace(/[^\p{L}\p{M}\p{N} .,!?’'&-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 26);
/* what he says if you ask for another. the last one means yes */
export const NO = ["that was your one.", "no.", "we talked about this.", "what was it this time?", "fine. quickly."];
/* how it's going, by how long it's been. seconds, then what he thinks */
export const GOING = [[0, "off you go."], [8, "so far so good."], [60, "a whole minute."], [600, "going well."], [3600, "an hour. look at you."], [6 * 3600, "longest one yet."], [86400, "a whole day."], [3 * 86400, "you’re past the hard bit."], [7 * 86400, "a week. i had a bet on."], [31 * 86400, "nobody does a month."], [100 * 86400, "i’ve stopped counting."]];
export const going = (s) => { let w = ""; for (const [at, line] of GOING) if (s >= at) w = line; return w; };
export const split = (s) => { s = Math.max(0, Math.floor(s)); return [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60]; };
/* when your year began: the restart if you've had one this year, or midnight on january 1 like everybody else's */
export const began = (kept, now) => { const ny = new Date(now.getFullYear(), 0, 1), k = Number(kept); return Number.isFinite(k) && k >= ny.getTime() && k <= now.getTime() ? new Date(k) : ny; };
/* it isn't worth starting a year again when it's only got a day left */
export const early = (d) => d.getMonth() === 11 && d.getDate() === 31;
export const clock = (d) => d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
export const day = (d) => d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
