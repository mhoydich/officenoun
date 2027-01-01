/* the way out. it's the signing desk's ladder, and there's a picture on every rung. rung seven has seven copies, all the way up to twenty-five.
   the words are the signing desk's too, off the pictures themselves */
export const RUNGS = [
  ["One first light", "One sun, coming up over the sea. In Japan people get up early on January 1 to watch it. There’s only one first sunrise, so there’s only one of this."],
  ["Two glasses", "Two glasses, still touching. Somebody just said something nice."],
  ["Three strokes", "Three strokes of the brush make the number three in Chinese and Japanese. The middle one is always the shortest."],
  ["Four seasons", "Spring, summer, fall, winter. All four are still ahead of you."],
  ["Five balloons", "Five balloons, the morning after. They’ve still got some air in them."],
  ["Six candles", "Six candles in the dark. That’s enough to read by."],
  ["Seven herbs", "Seven plants laid on paper and left in the sun. In Japan people eat seven spring herbs in rice porridge on January 7, to give their stomachs a rest after the holidays."],
  ["Eight rings", "Eight rings on red. Seven are gold. The other one is happy being silver."],
  ["Nine doors", "Nine doors. One of them is already open."],
  ["Ten seconds", "Ten trails of light, one for each second you counted out loud."],
  ["Eleven crows", "Eleven crows on a bare branch, painted on gold. They were up before you."],
  ["Twelve grapes", "Twelve grapes, laid out like a clock. In Spain you eat one on each stroke of midnight, and you have about three seconds for each. It’s harder than it sounds, so chew, and cut them up for small children."],
  ["Thirteen moons", "Twelve moons around a full one. A new moon is at the top, and it fills up as you go round."],
  ["Fourteen folds", "One sheet of paper folded into fourteen panels. It stands up by itself now."],
  ["Fifteen stones", "Fifteen stones in raked sand, in five groups. Somebody rakes it again every morning."],
  ["Sixteen windows", "Sixteen windows late at night. Two cats are up. Somebody’s in the red one. Two people have gone to bed."],
  ["Seventeen syllables", "Five, seven, five. It’s a haiku with the words taken out, so you can put your own in. The last syllable is red."],
  ["Eighteen hills", "Eighteen rows of hills, and the sun just clear of the last one. You only have to do the nearest."],
  ["Nineteen fireworks", "Nineteen fireworks over a harbor. The water gets to see them too."],
  ["Twenty fish", "Twenty fish going round in a green pond. One is gold all over and doesn’t make a thing of it."],
  ["Twenty-one lines", "Twenty-one lines. None of them moved. Look away and check."],
  ["Twenty-two houses", "Twenty-two houses in the snow, with some lights on. Everybody got home."],
  ["Twenty-three drops", "Twenty-three drops of paint, let fall one at a time into the same tray and then combed. You can’t get any of them back out."],
  ["Twenty-four hours", "Twenty-four dabs of watercolor, one for the sky at each hour of a day. Midnight is at the top."],
  ["Twenty-five pieces", "Twenty-four scraps, one cut from each of the other pictures on the ladder, and a red one that’s new. It’s what you find on the floor in the morning."]
].map(([name, say], i) => ({ n: i + 1, name, say }));
export const TOP = RUNGS.length, rungLink = (n) => `https://objkt.com/tokens/KT1JmXsLWnLFWc2quAL3ju5wPup8yZxMMem5/${194 + n}`;
/* how many there are. the first one went to somebody the day it was made */
export const many = (n) => (n === 1 ? "Somebody’s got it." : n === 2 ? "There are only two of these." : `There are only ${n} of these.`);
export const rungOf = (h) => { const m = /^#rung-(\d{1,2})$/.exec(String(h || "")), n = m ? Number(m[1]) : 0; return n >= 1 && n <= TOP ? n : 0; };
