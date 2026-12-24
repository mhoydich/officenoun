/* the holiday window: two days, by el segundo's clock. a reel is six minutes and only changes between two of them.
   the undated lines are any other day, so the window's never dark. */
const mins = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3)), clock = (m) => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
/* from one time to another, taking turns */
const run = (from, to, reels, on) => Array.from({ length: (mins(to) - mins(from)) / 6 }, (_, i) => ({ at: clock(mins(from) + i * 6), reel: reels[i % reels.length], on }));
const DAY = ["dayA", "dayB"], LATE = ["dayAl", "dayBl"], EVE = ["eveA", "eveB"], CAROLS = ["carolA", "carolB"];
const sundown = (on) => [...run("14:30", "16:00", LATE, on), ...run("16:00", "16:42", ["gold"], on), { at: "16:42", reel: "set1", on }, { at: "16:48", reel: "set2", on }, ...run("16:54", "17:12", ["dusk"], on), { at: "17:12", reel: "cows", on }, ...run("17:18", "20:00", EVE, on), ...run("20:00", "21:00", CAROLS, on)];
export const END = Date.UTC(2026, 11, 26, 8) / 1000; /* midnight at the end of friday, when the lights are off and the stream stops by itself */
export default [
  { at: "00:00", reel: "nightA" }, { at: "05:54", reel: "dawn" }, { at: "06:54", reel: "sunup" }, { at: "07:00", reel: "morn" }, { at: "10:00", reel: "dayA" }, { at: "12:00", reel: "dayB" }, { at: "16:00", reel: "gold" }, { at: "16:42", reel: "set1" }, { at: "16:48", reel: "set2" }, { at: "16:54", reel: "dusk" }, { at: "17:18", reel: "eveA" },
  { at: "00:00", reel: "dayA", on: "2026-12-24" }, ...run("08:00", "14:30", DAY, "2026-12-24"), ...sundown("2026-12-24"), ...run("21:00", "23:48", EVE, "2026-12-24"), { at: "23:48", reel: "sleigh", on: "2026-12-24" }, { at: "23:54", reel: "eveB", on: "2026-12-24" },
  { at: "00:00", reel: "midnight", on: "2026-12-25" }, { at: "00:06", reel: "nightA", on: "2026-12-25" }, { at: "05:54", reel: "dawn", on: "2026-12-25" }, { at: "06:54", reel: "sunup", on: "2026-12-25" }, ...run("07:00", "08:30", ["morn"], "2026-12-25"), { at: "08:30", reel: "box", on: "2026-12-25" }, ...run("08:36", "10:00", ["morn"], "2026-12-25"),
  ...run("10:00", "12:00", DAY, "2026-12-25"), { at: "12:00", reel: "water", on: "2026-12-25" }, ...run("12:06", "14:30", DAY, "2026-12-25"), ...sundown("2026-12-25"), ...run("21:00", "23:54", EVE, "2026-12-25"), { at: "23:54", reel: "off", on: "2026-12-25" },
];
