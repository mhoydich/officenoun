/* the programme: which reel is on, by Pacific time. Edit freely; this is only data.

     { at: "06:00", reel: 7 }                      every day from 6 am, until the next line's time
     { at: "06:00", reel: 7, from: "2026-12-31" }  every day starting on that date, unless a dated show takes over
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
/* new year's eve, every midnight there is, as it gets there: kiritimati at 2 am here to pago pago at 3 am on the first. each place's
   six minutes start on its own midnight and count down to the next place, so they go out once and only then. 44 is the six minutes
   before a midnight. the three places on a quarter hour bring their own last three minutes. in between it's the usual day */
const EVE = "2026-12-31", FIRST = "2027-01-01", MIDNIGHTS = { [EVE]: ["02:00", "02:12", "03:00", "04:00", "05:00", "05:30", "06:00", "06:30", "07:00", "07:12", "08:00", "09:00", "09:30", "10:00", "10:12", "10:30", "11:00", "11:30",
  "12:00", "12:30", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "19:30", "20:00", "21:00", "22:00", "23:00"], [FIRST]: ["00:00", "01:00", "01:30", "02:00", "03:00"] };
const midnights = (on, first) => {
  const at = Object.fromEntries(MIDNIGHTS[on].map((t, i) => [t, first + i])), ready = (l) => /(00|30)$/.test(l.at) && at[l.at] !== undefined;
  const day = turns("00:00", 240, [0], on).map((l, i) => ({ ...l, reel: at[l.at] ?? (i >= 60 && i < 200 ? [124, 125, 127, 126][i % 4] : 9) }));
  return day.map((l, i) => ({ ...l, reel: at[l.at] === undefined && (day[i + 1] ? ready(day[i + 1]) : on === EVE) ? 44 : l.reel }));
};
const EVERYBODY = [26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37], FIRE = [38, 39], FIRE25 = [42, 43]; /* 42 and 43 have the 25th on the calendar. 40 and 41 are for the papers people send in */

const programme = [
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
  { at: "01:30", reel: 108, on: "2026-12-24" }, /* manila: 197 seconds in */
  { at: "01:36", reel: 120, on: "2026-12-24" },
  { at: "01:42", reel: 109, on: "2026-12-24" }, /* hong kong: 224 seconds in */
  { at: "01:48", reel: 101, on: "2026-12-24" },
  { at: "01:54", reel: 120, on: "2026-12-24" },
  { at: "02:00", reel: 107, on: "2026-12-24" },
  { at: "02:06", reel: 103, on: "2026-12-24" },
  { at: "02:12", reel: 120, on: "2026-12-24" },
  { at: "02:18", reel: 110, on: "2026-12-24" }, /* hanoi: 213 seconds in */
  { at: "02:24", reel: 120, on: "2026-12-24" },
  { at: "02:30", reel: 103, on: "2026-12-24" },
  { at: "02:36", reel: 107, on: "2026-12-24" },
  { at: "02:42", reel: 120, on: "2026-12-24" },
  { at: "02:48", reel: 103, on: "2026-12-24" },
  { at: "02:54", reel: 111, on: "2026-12-24" }, /* bangkok: 166 seconds in */
  { at: "03:00", reel: 120, on: "2026-12-24" },
  { at: "03:06", reel: 101, on: "2026-12-24" },
  { at: "03:12", reel: 107, on: "2026-12-24" },
  { at: "03:18", reel: 120, on: "2026-12-24" },
  { at: "03:24", reel: 112, on: "2026-12-24" }, /* kolkata: 265 seconds in */
  { at: "03:30", reel: 121, on: "2026-12-24" }, /* the night shift: everybody who has a desk */
  { at: "03:36", reel: 121, on: "2026-12-24" },
  { at: "03:42", reel: 9, on: "2026-12-24" }, /* the art hour, while the train is out over the bay */
  { at: "04:24", reel: 121, on: "2026-12-24" },
  { at: "04:30", reel: 103, on: "2026-12-24" },
  { at: "04:36", reel: 113, on: "2026-12-24" }, /* mumbai: 75 seconds in */
  { at: "04:42", reel: 121, on: "2026-12-24" },
  { at: "04:48", reel: 107, on: "2026-12-24" },
  { at: "04:54", reel: 122, on: "2026-12-24" }, /* one ball, by antigravity, round and round */
  ...turns("05:00", 12, EVERYBODY, "2026-12-24"), /* everybody gets fifteen seconds, at nine in the evening in beijing */
  { at: "06:12", reel: 9, on: "2026-12-24" }, /* the art hour */
  { at: "06:24", reel: 121, on: "2026-12-24" },
  { at: "06:30", reel: 103, on: "2026-12-24" },
  { at: "06:36", reel: 114, on: "2026-12-24" }, /* istanbul: 247 seconds in */
  { at: "06:42", reel: 122, on: "2026-12-24" },
  { at: "06:48", reel: 107, on: "2026-12-24" }, /* new york is having coffee */
  { at: "06:54", reel: 103, on: "2026-12-24" },
  { at: "07:00", reel: 121, on: "2026-12-24" },
  { at: "07:06", reel: 115, on: "2026-12-24" }, /* athens: 256 seconds in */
  { at: "07:12", reel: 121, on: "2026-12-24" },
  { at: "07:18", reel: 107, on: "2026-12-24" },
  { at: "07:24", reel: 9, on: "2026-12-24" }, /* the art hour */
  { at: "07:42", reel: 101, on: "2026-12-24" },
  { at: "07:48", reel: 121, on: "2026-12-24" },
  { at: "07:54", reel: 116, on: "2026-12-24" }, /* paris: 207 seconds in */
  { at: "08:00", reel: 101, on: "2026-12-24" },
  { at: "08:06", reel: 121, on: "2026-12-24" },
  { at: "08:12", reel: 9, on: "2026-12-24" }, /* the art hour */
  { at: "09:06", reel: 122, on: "2026-12-24" },
  { at: "09:12", reel: 121, on: "2026-12-24" },
  { at: "09:18", reel: 117, on: "2026-12-24" }, /* lisbon: 96 seconds in */
  { at: "09:24", reel: 121, on: "2026-12-24" },
  { at: "09:30", reel: 9, on: "2026-12-24" }, /* the art hour */
  ...turns("10:00", 12, EVERYBODY, "2026-12-24"),
  { at: "11:12", reel: 9, on: "2026-12-24" },
  ...turns("13:00", 4, EVERYBODY, "2026-12-24"),
  { at: "13:24", reel: 101, on: "2026-12-24" },
  { at: "13:30", reel: 118, on: "2026-12-24" }, /* new york: 180 seconds in, in the rain */
  { at: "13:36", reel: 121, on: "2026-12-24" },
  { at: "13:42", reel: 107, on: "2026-12-24" },
  ...turns("13:48", 8, EVERYBODY.slice(4), "2026-12-24"),
  { at: "14:36", reel: 9, on: "2026-12-24" },
  ...turns("16:00", 8, FIRE, "2026-12-24"),
  { at: "16:48", reel: 119, on: "2026-12-24" }, /* home: the sun goes in 110 seconds later, and they walk to the fire */
  ...turns("16:54", 71, FIRE, "2026-12-24"), /* the fire's on, all night */
  ...turns("00:00", 240, FIRE25, "2026-12-25"), /* and all christmas day */
  { at: "00:36", reel: 123, on: "2026-12-27" }, /* everything we've made: the coins, the places, the tools. office noun first. all day */
  { at: "01:06", reel: 124, on: "2026-12-27" }, /* the same show, with the price and the trades written on as they happen */
  ...turns("01:36", 224, [124, 125], "2026-12-27"), /* and the street with five doors, every other trip */
  /* monday to wednesday: everything we've made by day, the art hour by night. the coin and other people's pictures never share an hour */
  ...["2026-12-28", "2026-12-29", "2026-12-30"].flatMap((on) => [...turns("06:00", 140, [124, 125], on).map((l) => (on === "2026-12-29" && l.at >= "12:00" && l.at < "12:30" ? { ...l, reel: 126 } : l)), { at: "20:00", reel: 9, on }]),
  /* one night at the office: tonight's work, all of it ours and no coin on it. twice around midnight, then five times at tuesday noon */
  { at: "23:54", reel: 126, on: "2026-12-28" }, { at: "00:06", reel: 9, on: "2026-12-29" },
  ...midnights(EVE, 45), ...midnights(FIRST, 77),
  /* new year's day, from the couch: the thirty films made on new year's eve, in two halves of six minutes, with the office watching.
     nothing but those and the roll call until two, then turn about with the usual day. the same for the weekend */
  ...turns("06:00", 80, [128, 129, 127], FIRST), ...turns("14:00", 60, [124, 128, 125, 129], FIRST),
  ...["2027-01-02", "2027-01-03"].flatMap((on) => [...turns("06:00", 140, [124, 130, 125, 131], on), { at: "20:00", reel: 9, on }]),
  /* keep those hours when no special is booked. a dated line can still take over for the day.
     from new year's eve the roll call (127) takes every third trip: all 130 of the year's Nouns, and nothing about the coin */
  ...[...turns("06:00", 140, [124, 125, 127]), { at: "20:00", reel: 9 }].map((slot) => ({ ...slot, from: "2026-12-31" })),
];

/* weekdays from nine to eleven it's the morning show, from january 4, 2027. its days off are in live-lib/open/hours.js. false puts the usual day back */
programme.open = true;
export default programme;
