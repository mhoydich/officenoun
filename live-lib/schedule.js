/* the programme: which reel is on, by Pacific time. Edit freely; this is only data.

     { at: "06:00", reel: 7 }                      every day from 6 am, until the next line's time
     { at: "18:00", reel: 8, on: "2026-12-24" }    that date only: from 6 pm it takes over for the rest of the day
                                                   (add more lines with the same date to change again that day)

   A reel changes at the end of a six-minute trip, so 06:05 means 06:06. Keep a line at 00:00.

   Deploying: a time that is still ahead changes nothing already on air. The office day starts at 4 am Pacific
   (5 am in summer), so "ahead" means not yet reached since then: at 1 am, an 18:00 line without a date has
   already happened "today". Changing or removing a time that has passed since 4 am, including the slot that is
   on now, can cause one break in the broadcast. So can removing yesterday's dated line before 4 am. */
export default [
  { at: "00:00", reel: 9 }, /* the art hour, for any day with nothing planned */
  { at: "04:00", reel: 7, on: "2026-12-23" },
  { at: "04:20", reel: 9, on: "2026-12-23" }, /* art instead, because the show promises a special and the wallet has stopped */
  { at: "06:00", reel: 8, on: "2026-12-23" }, /* the early show */
  { at: "06:18", reel: 10, on: "2026-12-23" }, /* the early show again, saying what happened to the special */
  { at: "07:30", reel: 11, on: "2026-12-23" }, /* and again, because everybody has been served */
  { at: "00:00", reel: 9, on: "2026-12-24" }, /* was the boxed lunch show. put 7 back once the wallet is sending again */
];
