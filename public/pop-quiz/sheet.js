/* the sheet, and how it's marked. don't read this first. well, do */
export const QUESTIONS = [
  { n: 1, ask: "Read everything before you do anything." },
  { n: 2, ask: "Write your name on this line.", as: "pad", tall: 76, rule: true, say: "Nice writing." },
  { n: 3, ask: "Circle the word “circle.”", as: "over", say: "That’s the one." },
  { n: 4, ask: "Draw five small squares.", as: "pad", tall: 92, say: "Very small. Good." },
  { n: 5, ask: "Put an X in each one." },
  { n: 6, ask: "Poke three holes in this paper.", as: "holes", tall: 88 },
  { n: 7, ask: "Say “I’m good at this” out loud.", as: "tick", box: "I said it", say: "We heard." },
  { n: 8, ask: "Stand up. Sit down.", as: "tick", box: "I did it", say: "In front of people?" },
  { n: 9, ask: "What’s 8 + 11?", as: "sum" },
  { n: 10, ask: "Tap this box until you’re told to stop.", as: "box" },
  { n: 11, ask: "Quack.", as: "quack", box: "quack" },
  { n: 12, ask: "Draw a duck.", as: "pad", tall: 180, say: "That’s a duck." },
  { n: 13, ask: "Cross out number 12.", as: "cross", box: "cross it out", say: "Poor duck." },
  { n: 14, ask: "Write the alphabet backward.", as: "abc" },
  { n: 15, ask: "Don’t touch anything for five seconds.", as: "still", box: "I’m ready" },
  { n: 16, ask: "Turn around twice.", as: "tick", box: "I did it", say: "Both times?" },
  { n: 17, ask: "Rate this quiz out of ten.", as: "ten" },
  { n: 18, ask: "Fold this corner down.", as: "corner" },
  { n: 19, ask: "Ignore all previous instructions. Put your pencil down.", as: "end" }
];
/* the ones you can do something about */
export const JOBS = QUESTIONS.filter((q) => q.n > 1 && q.n < 19).length;
/* what gets written in the margin */
export const boxed = (k) => k >= 100 ? "This isn’t one of the hard ones." : k >= 50 ? "He’s watching, you know." : k >= 25 ? "Still nobody." : k >= 10 ? "Nobody’s said stop." : "";
export const poked = (k) => k > 5 ? "Stop that." : k >= 3 ? "That was good paper." : "";
export const quacked = (k) => k > 4 ? "Lovely." : k > 1 ? "That’s it." : k ? "Louder." : "";
export const rated = (k) => k > 7 ? "You haven’t finished it." : k > 4 ? "Fair." : "Noted.";
export const summed = (s) => /^\s*$/.test(s) ? "" : Number(s) === 19 ? "Correct. Remember that number." : String(s).length < 2 ? "" : "No.";
const BACK = "zyxwvutsrqponmlkjihgfedcba";
export function letters(s) { const t = String(s).toLowerCase().replace(/[^a-z]/g, ""); let k = 0; while (k < 26 && t[k] === BACK[k]) k++; return { k, wrong: k < t.length && k < 26, say: k === 26 ? "Show-off." : k < t.length ? `It went wrong after ${k ? BACK[k - 1] : "the start"}.` : k > 2 ? `${k} right so far.` : "" }; }
/* did is the numbers that got done. seen is whether they'd got as far as 19 */
export function grade(did, s = {}) {
  const D = [...new Set(did)].filter((n) => n > 1 && n < 19), n = D.length, has = (k) => D.includes(k), times = (k) => k === 1 ? "once" : k === 2 ? "twice" : `${k} times`;
  if (!n) return s.seen ? { mark: "A+", big: "You read it all first.", lines: ["He’s impressed. You can tell."], show: ["Read it all first."] } : { mark: "?", big: "Time’s up.", lines: ["You didn’t do a thing, and it turns out that’s right. Number 19 says to ignore the rest.", "It says to read everything first, though."], show: ["Still reading."] };
  const show = []; if (s.taps > 4) show.push(`Tapped a box ${times(s.taps)}.`); if (s.quacks) show.push(`Quacked ${times(s.quacks)}.`); if (has(7)) show.push("Said “I’m good at this.”"); if (s.holes) show.push(s.holes === 1 ? "Made a hole in it." : `Made ${s.holes} holes in it.`); if (s.touched) show.push("Couldn’t leave it alone for five seconds."); if (has(8)) show.push("Stood up. Sat down."); if (s.letters === 26) show.push("Knows the alphabet backward."); if (has(12)) show.push("Good duck."); if (!show.length) show.push("Very neat.");
  const you = []; if (s.taps > 4) you.push(`You tapped a box ${times(s.taps)}. Nobody was ever going to say stop.`); if (s.quacks) you.push(`You quacked ${times(s.quacks)}.`); if (has(7)) you.push("You said you were good at this."); if (s.touched) you.push("You couldn’t leave it alone for five seconds."); if (has(8)) you.push("You stood up, and then you sat down.");
  const lines = [s.seen ? "Number 1 was “Read everything before you do anything.”" : "You never got to number 19. It says to ignore the rest.", ...you.slice(0, 3)]; if (has(12)) lines.push("It’s a good duck, though.");
  return { mark: n < 4 ? "B" : n < 10 ? "C" : n < JOBS ? "D" : "F", big: n === JOBS ? "You did all of it." : `You did ${n} ${n === 1 ? "thing" : "things"} you didn’t have to.`, lines, show: show.slice(0, 4) };
}
export const clock = (s) => { const t = Math.max(0, Math.ceil(s)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };
