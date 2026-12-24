/* the programme: which reel is on, by Pacific time. Edit freely; this is only data.

     { at: "06:00", reel: 7 }                      every day from 6 am, until the next line's time
     { at: "18:00", reel: 8, on: "2026-12-24" }    that date only: from 6 pm it takes over for the rest of the day
                                                   (add more lines with the same date to change again that day)

   A reel changes at the end of a six-minute trip, so 06:05 means 06:06. Keep a line at 00:00.

   Deploying: a time that is still ahead changes nothing already on air. The office day starts at 4 am Pacific
   (5 am in summer), so "ahead" means not yet reached since then: at 1 am, an 18:00 line without a date has
   already happened "today". Changing or removing a time that has passed since 4 am, including the slot that is
   on now, can cause one break in the broadcast. So can removing yesterday's dated line before 4 am. */
/* reels taking turns, one six-minute trip each: turns("16:00", 80, [38, 39], "2026-12-24") is eighty trips from 4 pm */
const turns = (from, trips, reels, on) => Array.from({ length: trips }, (_, i) => {
  const m = Number(from.slice(0, 2)) * 60 + Number(from.slice(3)) + i * 6;
  return { at: `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`, reel: reels[i % reels.length], on };
});
const EVERYBODY = [26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37], FIRE = [38, 39], FIRE25 = [42, 43]; /* 42 and 43 have the 25th on the calendar. 40 and 41 are for the papers people send in */

export default [
  { at: "00:00", reel: 9 }, /* the art hour, for any day with nothing planned */
  { at: "04:00", reel: 7, on: "2026-12-23" },
  { at: "04:20", reel: 9, on: "2026-12-23" }, /* art instead, because the show promises a special and the wallet has stopped */
  { at: "06:00", reel: 8, on: "2026-12-23" }, /* the early show */
  { at: "06:18", reel: 10, on: "2026-12-23" }, /* the early show again, saying what happened to the special */
  { at: "07:30", reel: 11, on: "2026-12-23" }, /* and again, because everybody has been served */
  { at: "10:00", reel: 12, on: "2026-12-23" }, /* everybody gets fifteen seconds, the dress rehearsal */
  { at: "10:06", reel: 13, on: "2026-12-23" },
  { at: "10:12", reel: 14, on: "2026-12-23" },
  { at: "10:18", reel: 15, on: "2026-12-23" },
  { at: "10:24", reel: 16, on: "2026-12-23" },
  { at: "10:30", reel: 17, on: "2026-12-23" },
  { at: "10:36", reel: 18, on: "2026-12-23" },
  { at: "10:42", reel: 19, on: "2026-12-23" },
  { at: "10:48", reel: 12, on: "2026-12-23" }, /* everybody gets fifteen seconds, again */
  { at: "10:54", reel: 13, on: "2026-12-23" },
  { at: "11:00", reel: 14, on: "2026-12-23" },
  { at: "11:06", reel: 15, on: "2026-12-23" },
  { at: "11:12", reel: 16, on: "2026-12-23" },
  { at: "11:18", reel: 17, on: "2026-12-23" },
  { at: "11:24", reel: 18, on: "2026-12-23" },
  { at: "11:30", reel: 19, on: "2026-12-23" },
  { at: "11:36", reel: 12, on: "2026-12-23" }, /* everybody gets fifteen seconds, and once more */
  { at: "11:42", reel: 13, on: "2026-12-23" },
  { at: "11:48", reel: 14, on: "2026-12-23" },
  { at: "11:54", reel: 15, on: "2026-12-23" },
  { at: "12:00", reel: 16, on: "2026-12-23" },
  { at: "12:06", reel: 17, on: "2026-12-23" },
  { at: "12:12", reel: 18, on: "2026-12-23" },
  { at: "12:18", reel: 19, on: "2026-12-23" },
  { at: "12:24", reel: 9, on: "2026-12-23" }, /* the art hour, until the afternoon show */
  { at: "13:00", reel: 20, on: "2026-12-23" }, /* the one o'clock commercials: six minutes of nothing else, five times over */
  { at: "13:30", reel: 21, on: "2026-12-23" }, /* the office news: fifteen minutes, round and round. reels 21 to 25 are two of them */
  { at: "13:36", reel: 22, on: "2026-12-23" },
  { at: "13:42", reel: 23, on: "2026-12-23" },
  { at: "13:48", reel: 24, on: "2026-12-23" },
  { at: "13:54", reel: 25, on: "2026-12-23" },
  { at: "14:00", reel: 21, on: "2026-12-23" },
  { at: "14:06", reel: 22, on: "2026-12-23" },
  { at: "14:12", reel: 23, on: "2026-12-23" },
  { at: "14:18", reel: 24, on: "2026-12-23" },
  { at: "14:24", reel: 25, on: "2026-12-23" },
  { at: "14:30", reel: 21, on: "2026-12-23" },
  { at: "14:36", reel: 22, on: "2026-12-23" },
  { at: "14:42", reel: 23, on: "2026-12-23" },
  { at: "14:48", reel: 24, on: "2026-12-23" },
  { at: "14:54", reel: 25, on: "2026-12-23" },
  { at: "15:00", reel: 21, on: "2026-12-23" },
  { at: "15:06", reel: 22, on: "2026-12-23" },
  { at: "15:12", reel: 23, on: "2026-12-23" },
  { at: "15:18", reel: 24, on: "2026-12-23" },
  { at: "15:24", reel: 25, on: "2026-12-23" },
  { at: "15:30", reel: 21, on: "2026-12-23" },
  { at: "15:36", reel: 22, on: "2026-12-23" },
  { at: "15:42", reel: 23, on: "2026-12-23" },
  { at: "15:48", reel: 24, on: "2026-12-23" },
  { at: "15:54", reel: 25, on: "2026-12-23" },
  { at: "16:00", reel: 21, on: "2026-12-23" },
  { at: "16:06", reel: 22, on: "2026-12-23" },
  { at: "16:12", reel: 23, on: "2026-12-23" },
  { at: "16:18", reel: 24, on: "2026-12-23" },
  { at: "16:24", reel: 25, on: "2026-12-23" },
  { at: "16:30", reel: 21, on: "2026-12-23" },
  { at: "16:36", reel: 22, on: "2026-12-23" },
  { at: "16:42", reel: 23, on: "2026-12-23" },
  { at: "16:48", reel: 24, on: "2026-12-23" },
  { at: "16:54", reel: 25, on: "2026-12-23" },
  { at: "17:00", reel: 26, on: "2026-12-23" }, /* everybody gets fifteen seconds, all of them. twelve reels, an hour and twelve minutes */
  { at: "17:06", reel: 27, on: "2026-12-23" },
  { at: "17:12", reel: 28, on: "2026-12-23" },
  { at: "17:18", reel: 29, on: "2026-12-23" },
  { at: "17:24", reel: 30, on: "2026-12-23" },
  { at: "17:30", reel: 31, on: "2026-12-23" },
  { at: "17:36", reel: 32, on: "2026-12-23" },
  { at: "17:42", reel: 33, on: "2026-12-23" },
  { at: "17:48", reel: 34, on: "2026-12-23" },
  { at: "17:54", reel: 35, on: "2026-12-23" },
  { at: "18:00", reel: 36, on: "2026-12-23" },
  { at: "18:06", reel: 37, on: "2026-12-23" },
  { at: "18:12", reel: 9, on: "2026-12-23" }, /* the art hour, while the stage gets swept */
  { at: "19:00", reel: 26, on: "2026-12-23" }, /* everybody, again */
  { at: "19:06", reel: 27, on: "2026-12-23" },
  { at: "19:12", reel: 28, on: "2026-12-23" },
  { at: "19:18", reel: 29, on: "2026-12-23" },
  { at: "19:24", reel: 30, on: "2026-12-23" },
  { at: "19:30", reel: 31, on: "2026-12-23" },
  { at: "19:36", reel: 32, on: "2026-12-23" },
  { at: "19:42", reel: 33, on: "2026-12-23" },
  { at: "19:48", reel: 34, on: "2026-12-23" },
  { at: "19:54", reel: 35, on: "2026-12-23" },
  { at: "20:00", reel: 36, on: "2026-12-23" },
  { at: "20:06", reel: 37, on: "2026-12-23" },
  { at: "20:12", reel: 9, on: "2026-12-23" }, /* the art hour */
  { at: "21:00", reel: 26, on: "2026-12-23" }, /* and once more, for the late crowd */
  { at: "21:06", reel: 27, on: "2026-12-23" },
  { at: "21:12", reel: 28, on: "2026-12-23" },
  { at: "21:18", reel: 29, on: "2026-12-23" },
  { at: "21:24", reel: 30, on: "2026-12-23" },
  { at: "21:30", reel: 31, on: "2026-12-23" },
  { at: "21:36", reel: 32, on: "2026-12-23" },
  { at: "21:42", reel: 33, on: "2026-12-23" },
  { at: "21:48", reel: 34, on: "2026-12-23" },
  { at: "21:54", reel: 35, on: "2026-12-23" },
  { at: "22:00", reel: 36, on: "2026-12-23" },
  { at: "22:06", reel: 37, on: "2026-12-23" },
  { at: "22:12", reel: 9, on: "2026-12-23" }, /* the art hour, through to the morning */
  { at: "23:30", reel: 102, on: "2026-12-23" }, /* the last train home. tokyo: the sun goes down 169 seconds in */
  { at: "23:36", reel: 101, on: "2026-12-23" }, /* the coast */
  { at: "23:42", reel: 103, on: "2026-12-23" }, /* the hills */
  { at: "23:48", reel: 107, on: "2026-12-23" }, /* three minutes for hype kills, then back on the train */
  { at: "23:54", reel: 103, on: "2026-12-23" },
  { at: "00:00", reel: 101, on: "2026-12-24" },
  { at: "00:06", reel: 103, on: "2026-12-24" },
  { at: "00:12", reel: 101, on: "2026-12-24" },
  { at: "00:18", reel: 104, on: "2026-12-24" }, /* seoul: over the river, 26 seconds in */
  { at: "00:24", reel: 103, on: "2026-12-24" },
  { at: "00:30", reel: 101, on: "2026-12-24" },
  { at: "00:36", reel: 107, on: "2026-12-24" },
  { at: "00:42", reel: 101, on: "2026-12-24" },
  { at: "00:48", reel: 103, on: "2026-12-24" },
  { at: "00:54", reel: 105, on: "2026-12-24" }, /* shanghai: 178 seconds in */
  { at: "01:00", reel: 101, on: "2026-12-24" },
  { at: "01:06", reel: 106, on: "2026-12-24" }, /* taipei: 272 seconds in */
  { at: "01:12", reel: 103, on: "2026-12-24" },
  { at: "01:18", reel: 107, on: "2026-12-24" },
  { at: "01:24", reel: 103, on: "2026-12-24" },
  { at: "01:30", reel: 9, on: "2026-12-24" }, /* the art hour, until manila is ready */
  ...turns("05:00", 12, EVERYBODY, "2026-12-24"), /* everybody gets fifteen seconds, at nine in the evening in beijing */
  { at: "06:12", reel: 9, on: "2026-12-24" }, /* the art hour */
  ...turns("10:00", 12, EVERYBODY, "2026-12-24"),
  { at: "11:12", reel: 9, on: "2026-12-24" },
  ...turns("13:00", 12, EVERYBODY, "2026-12-24"),
  { at: "14:12", reel: 9, on: "2026-12-24" },
  ...turns("16:00", 80, FIRE, "2026-12-24"), /* the fire's on, all night */
  ...turns("00:00", 240, FIRE25, "2026-12-25"), /* and all christmas day */
];
