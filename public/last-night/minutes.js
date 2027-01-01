/* what the pencil wrote down. each one is [what happened, whose job it is now]. a third word means it's only for the morning of january 1 */
export const PENCIL = { body: "blue sky", head: "pencil tip", glasses: "square red" };
export const OUT = [
  ["You said “we should do this more often” eleven times.", "You, to do this more often."],
  ["You agreed to go camping. Nobody can remember who suggested it.", "You, to own a tent."],
  ["A motion to go home was proposed at 10:50, 11:30 and 1:15. It was carried at 2.", ""],
  ["You told the dog he was your best friend. There were no objections.", "You, to call your other best friend."],
  ["You showed nine people the same video.", "Nobody. They’ve all seen it now."],
  ["You left in somebody’s coat. Somebody left in yours.", "Both of you."],
  ["You started a group chat, and you gave it a name.", "You, to change the name."],
  ["You said you’d run a half marathon.", "You, to find out how long one is."],
  ["The old song came on. You knew the first line. So did everybody.", "Everybody, to learn the second line.", "ny"],
  ["You explained a board game for twenty-five minutes. It wasn’t played.", "You, to bring it next time anyway."],
  ["You told a neighbor you’ve always liked their fence.", "You, to keep this up."],
  ["You and one other person agreed that you’re basically the same person.", "You, to find out their name."],
  ["You danced. It was seconded.", ""],
  ["You were in the kitchen from 9:40 until the end.", "Nobody. That’s where it was."],
  ["You said goodbye to everybody, and then you stayed for an hour.", "You, to say it again."],
  ["You took forty photos. In thirty-nine of them somebody’s blinking.", "You, to send the other one."],
  ["You made a resolution out loud, in front of witnesses.", "The witnesses.", "ny"],
  ["You asked whose house it was.", "You, to thank them."],
  ["You counted down from ten, a bit ahead of everybody else.", "Nobody. Somebody has to go first.", "ny"],
  ["You said it was the best dip you’d ever had, and you asked for the recipe.", "You, to make it once."],
  ["You told somebody they’d be really good at their own job.", "Them."],
  ["You said you’d learn Italian. You said this in Italian, more or less.", "You. Prego."],
];
export const IN = [
  ["You said you’d just rest your eyes. This was at 9:20.", "Nobody. Well rested."],
  ["Midnight took place. You weren’t present, and it went ahead anyway.", "", "ny"],
  ["You said you’d watch one more. You watched four.", "You, to act surprised when they catch up."],
  ["Something went off outside. You said “is that fireworks?” It was.", "", "ny"],
  ["Snacks for guests were discussed. There weren’t any guests. There aren’t any snacks.", "You, to buy snacks."],
  ["You texted nine people and got eleven answers.", "You, to work out who the other two are."],
  ["You looked up whether the store’s open today.", "The store."],
  ["You put on the good socks. This was noted.", ""],
  ["The couch moved that nobody get up. Carried.", "The couch."],
  ["You stood at the window for a minute. It was a good minute.", ""],
  ["You ate the nice cheese standing up, with the light off.", "Nobody. That’s what it’s for."],
  ["You decided this is the year. You didn’t say what for.", "You, to let us know.", "ny"],
  ["You were in bed by 10:40. There was a round of applause.", ""],
  ["You wrote a list. The first thing on it was “make a list”.", "Done. Well done."],
  ["You read the same page four times. It’s a good page.", "You, to read the next one."],
  ["You said you’d go to bed after this one. “This one” wasn’t defined.", "You, to define it."],
];
const THERE = { out: ["You, and about forty others.", "You, some people from somebody’s work, and a dog.", "You. Everybody else has asked not to be named.", "You, and whoever that was by the speaker."], in: ["You. The couch.", "You, a blanket and the TV.", "You. It was quorate.", "You, and the good lamp."] }, SORRY = { out: ["Your coat.", "The person whose idea it was.", "The ice. It was nearly here.", "Your other shoe."], in: ["Everybody you were going to call.", "Your shoes.", "The party.", "Nobody. They know where you are."] }, OTHER = { out: ["Somebody said “anyway”, and nobody left.", "There’s a slice of something in your bag. It’s been filed.", "There was singing. The minutes don’t say who.", "None. It was late."], in: ["None. It was lovely.", "The leftovers were approved.", "Somebody should turn the lamp off.", "It was agreed that this counts as plans."] }, NEXT = { out: ["Same people. Bring the coat.", "To be arranged in the group chat, for the rest of the year.", "You said Thursday. You’ll have forgotten.", "When somebody finds the shoe."], in: ["Tonight. Same couch.", "Tonight, if nobody calls.", "As soon as possible.", "9:20, for the resting of eyes."] };
const rnd = (seed) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/* the night it was: before six in the evening, last night was yesterday. after that it's tonight, and you're early */
export const nightOf = (d) => { const n = new Date(d); if (n.getHours() < 18) n.setDate(n.getDate() - 1); return n; };
export const isEve = (n) => n.getMonth() === 11 && n.getDate() === 31;
export const SEEDS = 9000;
export function minutes(mode, seed, eve = false) {
  const r = rnd(seed), pick = (a) => a[Math.floor(r() * a.length)], from = (mode === "in" ? IN : OUT).filter((i) => eve || !i[2]), bag = from.slice(), items = []; if (eve) { const ny = bag.filter((i) => i[2]), one = pick(ny); items.push(one); bag.splice(bag.indexOf(one), 1); }
  while (items.length < 5) items.push(bag.splice(Math.floor(r() * bag.length), 1)[0]); if (eve) { const at = 1 + Math.floor(r() * 4), one = items.shift(); items.splice(at, 0, one); }
  return { there: pick(THERE[mode]), sorry: pick(SORRY[mode]), items: items.map(([what, who]) => ({ what, who })), other: pick(OTHER[mode]), next: pick(NEXT[mode]) };
}
/* #out-1234-ny. the night's in the link too, so they read the same minutes you did */
export const read = (hash) => { const m = /^#(out|in)-(\d{1,4})(-ny)?$/.exec(String(hash || "")); return m && +m[2] < SEEDS ? { mode: m[1], seed: +m[2], eve: !!m[3] } : null; };
export const hashOf = ({ mode, seed, eve }) => `#${mode}-${seed}${eve ? "-ny" : ""}`;
