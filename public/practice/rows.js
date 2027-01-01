/* who's signing in on the first morning back, and what the front desk says about it.
   monday january 4, 2027. the last time anybody was in was thursday december 31, 2026 */
export const DESK = { body: "gold", head: "bell", glasses: "square blue" };
export const ROWS = [
  { id: "mug", name: "the mug", note: "", date: "jan 4, 20", want: "27", noun: { body: "red", head: "mug", glasses: "square blue" }, says: "morning.", after: "In he goes. Nine more." },
  { id: "owl", name: "the owl", note: "", date: "jan 4, 20", want: "27", noun: { body: "teal", head: "owl", glasses: "square red" }, says: "i’ve been up since friday.", after: "Go and lie down." },
  { id: "calendar", name: "the calendar", note: "", date: "jan 4, 20", want: "27", noun: { body: "bluegrey", head: "calendar", glasses: "square yellow saturated" }, says: "i only found out on friday.", after: "It was on your front." },
  { id: "stapler", name: "the stapler", note: "last in", date: "dec 31, 20", want: "26", noun: { body: "darkpink", head: "stapler", glasses: "square teal" }, says: "i was last in on thursday.", after: "That’s the only 2026 I’m taking.", hint: "Thursday was still 2026." },
  { id: "watch", name: "the watch", note: "", date: "jan 4, 20", want: "27", noun: { body: "green", head: "watch", glasses: "square red" }, says: "i’m early. put that down too.", after: "Nobody’s impressed." },
  { id: "milk", name: "the milk", note: "best before", date: "jan 9, 20", want: "27", noun: { body: "orange", head: "milk", glasses: "square blue" }, says: "i can’t stay long.", after: "Straight to the fridge, please." },
  { id: "couch", name: "the couch", note: "here until", date: "jan 4, 20", want: "28", noun: { body: "purple", head: "couch", glasses: "square yellow saturated" }, says: "put me down for a year.", after: "That’s him sorted until 2028.", hint: "A year from today’s 2028." },
  { id: "basement", name: "the man downstairs", note: "went down", date: "dec 31, 19", want: "99", noun: { body: "bege crt", head: "crt bsod", glasses: "square red" }, says: "is it over?", after: "It’s over. It was fine.", hint: "He went down there for Y2K. It was 1999." },
  { id: "egg", name: "the egg", note: "first day", date: "jan 4, 20", want: "27", noun: { body: "computerblue", head: "egg", glasses: "square red" }, says: "it’s my first day.", after: "Second floor. Mind the stairs." },
  { id: "you", name: "you", note: "", date: "jan 4, 20", want: "27", noun: null, says: "", after: "" },
];
const LAST = ["That one’s finished.", "It was a good one. It’s over.", "That was Thursday.", "Everybody does that."], LOST = ["I can’t read that. Could you?", "Is that a seven or a one?", "You write like a doctor. Again?"];
/* what the desk says to it. tries is how many he's had wrong on this line already, all is how many on the whole sheet */
export function judge(row, got, tries = 0, all = 0) {
  if (!/^\d\d$/.test(got)) return { ok: false, lost: true, say: LOST[all % LOST.length] };
  if (got === row.want) return { ok: true, say: row.after };
  const cen = row.date.slice(-2), full = cen + got; if (tries >= 1 && row.hint) return { ok: false, say: row.hint };
  if (row.id === "stapler" && got === "27") return { ok: false, say: "He hasn’t been in yet this year. That’s why he’s signing." };
  if (row.id === "couch") return { ok: false, say: got === "27" ? "He’d like longer than that." : `${full}? He said a year.` };
  if (row.id === "basement") return { ok: false, say: +got > 90 ? "Close. It was the big one." : `${full}? He’s not that old.` };
  if (got === "26") return { ok: false, say: LAST[all % LAST.length] };
  return { ok: false, say: +got > 27 ? `${full}? Nobody’s that early.` : `${full}? We’ve been past that one.` };
}
/* the mug's always first and you're always last. second time round, everybody else has swapped places */
export const mixed = (rnd = Math.random) => { const m = ROWS.slice(1, -1); for (let a = m.length - 1; a > 0; a--) { const b = Math.floor(rnd() * (a + 1)); [m[a], m[b]] = [m[b], m[a]]; } return [ROWS[0], ...m, ROWS[ROWS.length - 1]]; };
export const times = (n) => n === 1 ? "once" : n === 2 ? "twice" : `${["no", "", "", "three", "four", "five", "six", "seven", "eight", "nine"][n] || n} times`;
/* wrong is every wrong answer on the sheet, like ["26", "26", "27"] */
export function verdict(wrong) { const n = wrong.length, old = wrong.filter((w) => w === "26").length; return { title: old ? `i wrote 2026 ${times(old)}` : n ? `i got it wrong ${times(n)}` : "i got 2027 right every time", say: !n ? "None wrong. You’ve done this before." : n === 1 ? "One wrong. Most people take until February." : n < 4 ? `${n === 2 ? "Two" : "Three"} wrong. It wears off.` : `${n < 10 ? ["Four", "Five", "Six", "Seven", "Eight", "Nine"][n - 4] : n} wrong. The calendar had to be told too.` }; }
