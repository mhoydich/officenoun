/* the window's timetable as plain data, so a page can work out what's on without asking the server anything.
   node scripts/window-times.mjs   -> public/live/window-times.json : [second it starts, reel], one line per change */
import { writeFileSync } from "node:fs";
import reels from "../live-lib/window/reels.js";
import schedule, { END } from "../live-lib/window/schedule.js";
import { onTrip, when } from "../live-lib/programme.js";
import { START } from "../live-lib/channel.js";
/* where else it is showing */
const places = [{ name: "youtube", url: "https://www.youtube.com/watch?v=g7NsB_7Cvxw" }];
const from = Math.floor((when("2026-12-24", "08:00") - START) / 360), to = (END - START) / 360, out = []; let last;
for (let t = from; t < to; t++) { const v = onTrip(t, schedule, reels).reel.v; out.push([START + t * 360, v]); last = v; }
writeFileSync(new URL("../public/live/window-times.json", import.meta.url), JSON.stringify({ T: 360, seg: 30, n: 12, end: END, places, reels: out }) + "\n");
const say = (s) => new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", weekday: "short", hour: "numeric", minute: "2-digit" }).format(s * 1000);
console.log(out.length, "trips"); for (let i = 0; i < out.length; i++) if (!i || out[i][1] !== out[i - 1][1] && !(out[i - 2] && out[i][1] === out[i - 2][1])) console.log(say(out[i][0]), out[i][1]);
