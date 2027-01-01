/* what's in the box, and when. some things only make sense tonight, so they go by your own clock. some haven't gone in yet */
export const LINES = ["i work here.", "still no.", "i’ve got a meeting.", "you’d need a truck.", "try the lamp.", "i’m on my break."];
/* until: your own clock. from: the same moment for everybody */
const TONIGHT = [2027, 0, 1, 3];
export const BOX = [
  { id: "excuse", until: TONIGHT }, { id: "grapes", until: TONIGHT }, { id: "bingo", until: TONIGHT }, { id: "auld", until: TONIGHT }, { id: "minutes", until: [2027, 0, 1, 0, 15] },
  { id: "credits" }, { id: "ten" }, { id: "peek" }, { id: "space" }, { id: "nouns" }, { id: "paper" },
  { id: "mug", from: Date.UTC(2027, 0, 3, 16, 5) }, { id: "squiggle", from: Date.UTC(2027, 0, 7, 16, 5) },
];
export const inside = (now = new Date()) => BOX.filter((b) => (!b.until || now < new Date(...b.until)) && (!b.from || now >= b.from)).map((b) => b.id);
