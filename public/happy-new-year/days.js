/* can you still say it? every day of 2027, as ruled on by a front desk.
   tone: y it's fine, x it's a new year's day somewhere, n no, m it's complicated */
const DAY = 864e5, W = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"], M = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"], LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const num = (y, m, d) => Date.UTC(y, m - 1, d) / DAY, today = (t = new Date()) => num(t.getFullYear(), t.getMonth() + 1, t.getDate());
export const FIRST = num(2026, 12, 31), LAST = num(2028, 1, 1);
const when = (n) => { const t = new Date(n * DAY); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), w: t.getUTCDay() }; }, key = (n) => { const { y, m, d } = when(n); return `${y === 2027 ? "" : `${y}-`}${m}-${d}`; };
/* the other ones. all dates are for 2027 */
export const OTHERS = [
  ["1-1", "January 1", "nearly everybody"], ["1-12", "Yennayer", "Algeria, and the Amazigh people of North Africa"], ["1-13", "Hen Galan", "one valley in Wales"], ["1-14", "Old New Year", "anybody still on the old calendar"], ["2-6", "Lunar New Year", "China, Vietnam and a lot of other places"], ["2-7", "Seollal", "Korea"], ["3-20", "Nowruz", "Iran and its neighbors, the moment spring starts"], ["4-6", "the tax year", "British accountants"], ["4-13", "Songkran", "Thailand"], ["4-14", "the solar new year", "Nepal, Bangladesh, Sri Lanka and Cambodia"], ["6-6", "the Islamic new year", "about now, when the moon’s been seen"], ["6-25", "Matariki", "New Zealand"], ["7-1", "the financial year", "Australian accountants"], ["9-12", "Enkutatash", "Ethiopia and Eritrea"], ["10-2", "Rosh Hashanah", "from sundown the night before"], ["10-30", "Bestu Varas", "Gujarat"], ["2028-1-1", "2028", "here we go again"],
].map(([on, name, who]) => { const p = on.split("-").map(Number); return { n: p.length > 2 ? num(...p) : num(2027, ...p), name, who }; });
const SAID = {
  "2026-12-31": ["m", "not yet", "Hold it in until midnight. Then everybody, all at once."],
  "1-1": ["y", "yes", "Say it to everybody. Say it to the trash can."],
  "1-2": ["y", "yes", "Say it to anybody you meet. The gym’s full of people you’ve never met."],
  "1-3": ["y", "yes", "Rest your voice. You’ll need it tomorrow."],
  "1-4": ["y", "yes", "All day. It’s the first morning back, and everybody’s got one for you."],
  "1-5": ["y", "yes", "There’s always somebody who was off yesterday."],
  "1-6": ["y", "yes", "The tree’s going out. This can stay."],
  "1-7": ["y", "yes, just", "It’s been a week. Some of the experts get off here."],
  "1-8": ["m", "first time\nonly", "Only if you haven’t seen them since last year."],
  "1-9": ["y", "yes", "It’s Saturday. Nobody’s checking."],
  "1-10": ["y", "yes", "To your mother. You should have called on the first."],
  "1-11": ["m", "quietly", "Say it as if you’ve only just remembered."],
  "1-12": ["x", "yes!", "It’s Yennayer, new year’s day for the Amazigh people of North Africa. It’s a day off in Algeria, and the year’s 2977."],
  "1-13": ["x", "yes!", "One valley in Wales kept the old New Year’s Day when the calendar changed. It’s today, and the children go door to door singing for candy."],
  "1-14": ["x", "yes!", "It’s January 1 on the old calendar. There are families in Eastern Europe who have it twice."],
  "1-15": ["n", "no", "That was your last one. Thank you, everybody."],
  "1-16": ["n", "no", "It’s not new any more. It’s got crumbs in it."],
  "1-17": ["n", "no", "“How’s your January?” is allowed."],
  "1-18": ["n", "no", "It’s Martin Luther King Jr. Day. A lot of people here are off."],
  "1-19": ["m", "by email", "Only if it starts with “sorry it’s taken me so long”."],
  "1-20": ["n", "no", "Try “good morning”. It never goes out of date."],
  "1-21": ["n", "no", "You’ve stopped writing 2026. That’s how you know."],
  "1-22": ["n", "no", "“Have a good weekend” opens at noon."],
  "1-23": ["n", "no", "It’s in the box with the lights."],
  "1-24": ["n", "no", "The gym’s gone quiet. So can you."],
  "1-25": ["n", "no", "It’s Burns Night. Say that, if you’ve got a Scot."],
  "1-26": ["n", "no", "Not unless they’ve been at sea."],
  "1-27": ["n", "no", "It’s Wednesday. That’s plenty."],
  "1-28": ["n", "no", "There’s still a card in your bag. Send it anyway."],
  "1-29": ["n", "no", "Somebody will, though. Say it back."],
  "1-30": ["n", "no", "Only to somebody who’s just woken up."],
  "1-31": ["n", "no", "That’s January done. You got through it."],
  "2-1": ["n", "no", "It’s February."],
  "2-2": ["n", "no", "It’s Groundhog Day. You’ve been saying it every morning."],
  "2-3": ["n", "no", "Three more sleeps."],
  "2-4": ["n", "no", "Two."],
  "2-5": ["m", "nearly", "It’s tomorrow in China and Vietnam, and the day after in Korea."],
  "2-6": ["x", "yes!", "Lunar New Year, and it’s the year of the goat. The new moon gets to Beijing at four minutes to midnight, so it only just makes it."],
  "2-7": ["x", "yes!", "It’s Seollal. It’s the same moon, but Korea’s clocks are an hour ahead, so it gets there after midnight and their new year’s a day later."],
  "2-14": ["n", "no", "Say something else today."],
  "3-17": ["n", "no", "Wrong one. Wear green."],
  "3-20": ["x", "yes!", "It’s Nowruz, the Persian new year. It starts the moment spring does: 1:24 in the afternoon, Pacific time."],
  "3-21": ["x", "yes!", "Still Nowruz. Spring got to Tehran just before midnight, so today’s the first day of their year."],
  "3-25": ["m", "276 years\nlate", "March 25 was New Year’s Day in England until they moved it. The last one was in 1751."],
  "4-1": ["y", "yes", "April fool.", "no"],
  "4-6": ["x", "yes!", "To a British accountant. Their tax year starts today. It’s the old New Year’s Day, plus the days that went missing when they changed the calendar."],
  "4-13": ["x", "yes!", "It’s Songkran, in Thailand. People will throw water at you. They mean well."],
  "4-14": ["x", "yes!", "It’s new year’s day in Nepal, Bangladesh, Sri Lanka and Cambodia, all at once."],
  "6-6": ["m", "about now", "The Islamic year 1449 starts around today, once the moon’s been seen. A lot of people keep it quiet."],
  "6-25": ["x", "yes!", "It’s Matariki, the Māori new year. It starts when a little group of stars comes back up, and New Zealand gets the day off."],
  "7-1": ["x", "yes!", "To an Australian accountant. Their year starts today."],
  "7-2": ["m", "halfway", "Around lunchtime you stop being late and start being early."],
  "9-12": ["x", "yes!", "It’s Enkutatash, in Ethiopia. The year that starts there today is 2020. Give it another chance."],
  "10-1": ["m", "at sundown", "Rosh Hashanah starts tonight. What you say is “shana tova”."],
  "10-2": ["x", "yes!", "It’s Rosh Hashanah. “Shana tova.” There’ll be apples and honey."],
  "10-3": ["x", "yes!", "It’s still Rosh Hashanah until tonight. “Shana tova.”"],
  "10-30": ["x", "yes!", "It’s new year’s day in Gujarat, just after Diwali. It’s when you open a new set of account books."],
  "12-24": ["m", "too early", "Say the other one."],
  "12-25": ["m", "too early", "One at a time."],
  "12-27": ["m", "nearly", "“Have a good new year” is fine from here."], "12-28": ["m", "nearly", "“Have a good new year” is fine. It’s the small print."], "12-29": ["m", "nearly", "Two more sleeps."], "12-30": ["m", "nearly", "Warm up."],
  "12-31": ["m", "not yet", "Hold it in until midnight."],
  "2028-1-1": ["y", "yes", "Here we go again. Thank you for coming back."],
};
const LATE = ["It was lovely. It’s over.", "It’s WEEKDAY. That’s plenty.", "Everybody’s had one.", "You could ask them how they are.", "No, but it’s nice that you asked.", "It’s MONTH.", "Not unless they’ve been at sea.", "It’s got a scratch on it now, this year.", "They’d think something had happened.", "Put it back in the drawer.", "Say “good morning”. It never goes out of date."], EARLY = ["Nobody’s finished with this one yet.", "That’s LEFT days early. We admire it.", "Keep it somewhere dry.", "It’s WEEKDAY. That’s plenty.", "The year’s still got bits left in it. Use them.", "You’ll only have to say it again.", "It’s MONTH.", "Write it on your hand.", "Say “good morning”. It never goes out of date.", "Not yet. You look nice, though.", "We haven’t even found the glasses."];
const MID = num(2027, 7, 2);
export function ask(n) {
  const at = when(n), strip = `${W[at.w]} ${M[at.m - 1]} ${at.d}`, full = `${LONG[at.w]}, ${MONTH[at.m - 1]} ${at.d}`, next = OTHERS.find((o) => o.n > n) || null;
  if (n < FIRST || n > LAST) return { n, strip, full, tone: "m", word: "ask\nsomebody", say: "This sign’s only for 2027. Somebody should make a new one.", next: null };
  const s = SAID[key(n)], early = n > MID, list = early ? EARLY : LATE, line = (list[(n * 7) % list.length]).replace("WEEKDAY", LONG[at.w]).replace("MONTH", MONTH[at.m - 1]).replace("LEFT", num(2028, 1, 1) - n);
  const [tone, word, say, then] = s || [early ? "m" : "n", early ? "too early" : "no", line]; return { n, strip, full, tone, word, say, then, next: next && { ...next, days: next.n - n } };
}
/* you've already said it to them */ export const TWICE = { tone: "n", word: "then no", say: "Once each. It’s the only rule everybody agrees on." };
export const coming = (a) => { const o = a.next; if (!o) return ""; if (o.days === 1) return a.tone === "x" ? `Tomorrow it’s ${o.name}.` : `The next one’s tomorrow: ${o.name}.`; if (a.tone === "y") { const w = when(o.n); return `There’s another one on ${MONTH[w.m - 1]} ${w.d}.`; } return `${a.tone === "x" ? "After this it’s" : "The next one’s"} ${o.name}, in ${o.days} days.`; };
/* who's come to the desk to ask */
const N = (body, head, glasses) => ({ body, head, glasses: `square ${glasses}` });
export const BELL = N("gold", "bell", "blue"), GUESTS = { "2026-12-31": N("redpinkish", "snowglobe", "blue"), "1-1": N("darkpink", "cake", "teal"), "1-2": N("orange", "weight", "blue"), "1-3": N("red", "pillow", "blue"), "1-4": N("red", "mug", "blue"), "1-5": N("teal", "owl", "red"), "1-6": N("redpinkish", "fir", "yellow saturated"), "1-7": N("green", "watch", "red"), "1-8": N("darkpink", "stapler", "teal"), "1-9": N("blue sky", "dog", "red"), "1-10": N("purple", "cordlessphone", "yellow saturated"), "1-11": N("bluegrey", "ghost b", "red"), "1-12": N("computerblue", "sunset", "yellow saturated"), "1-13": N("green", "mountain snowcap", "red"), "1-14": N("red", "snowman", "blue"), "1-15": N("bluegrey", "gavel", "yellow saturated"), "1-19": N("computerblue", "mailbox", "red"), "1-24": N("orange", "weight", "blue"), "1-25": N("green", "bagpipe", "yellow saturated"), "2-6": N("red", "goat", "yellow saturated"), "2-7": N("computerblue", "moon", "red"), "3-20": N("teal", "goldfish", "blue"), "3-21": N("teal", "goldfish", "blue"), "3-25": N("purple", "crown", "blue"), "4-1": N("purple", "banana", "red"), "4-6": N("grayscale 8", "calculator", "red"), "4-13": N("yellow", "shower", "blue"), "4-14": N("orange", "flower", "blue"), "6-6": N("computerblue", "moon", "yellow saturated"), "6-25": N("bluegrey", "star sparkles", "red"), "7-1": N("gold", "cash register", "red"), "7-2": N("green", "watermelon", "blue"), "9-12": N("yellow", "flower", "red"), "10-1": N("blue sky", "pie", "honey"), "10-2": N("blue sky", "pie", "honey"), "10-3": N("blue sky", "pie", "honey"), "10-30": N("magenta", "dictionary", "yellow saturated"), "12-31": N("redpinkish", "snowglobe", "blue"), "2028-1-1": N("darkpink", "cake", "teal") };
const STAFF = [N("computerblue", "egg", "red"), N("purple", "couch", "yellow saturated"), N("orange", "milk", "blue"), N("foggrey", "microwave", "red"), N("orange", "pencil tip", "blue"), N("bluegrey", "calendar", "yellow saturated"), N("gold", "rabbit", "red"), N("green", "coffeebean", "blue"), N("blue sky", "toaster", "red"), N("teal", "laptop", "yellow saturated"), N("red", "sandwich", "blue"), N("slimegreen", "cone", "blue"), N("magenta", "outlet", "blue")];
export const guest = (n) => GUESTS[key(n)] || STAFF[(n * 5) % STAFF.length]; export const nouns = () => [BELL, ...Object.values(GUESTS), ...STAFF];
