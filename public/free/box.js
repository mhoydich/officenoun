/* what's in the box, and when. some things only make sense today, so they go by your own clock. some haven't gone in yet */
export const LINES = ["i work here.", "still no.", "i’ve got a meeting.", "you’d need a truck.", "try the lamp.", "i’m on my break."];
/* until: your own clock. from: the same moment for everybody */
export const BOX = [
  { id: "laundry", until: [2027, 0, 2] },
  { id: "wall" }, { id: "board" },
  { id: "desk" }, { id: "ad" }, { id: "bio" }, { id: "minute" }, { id: "off" }, { id: "first" }, { id: "sign" }, { id: "out" }, { id: "year" }, { id: "hold" },
  { id: "ten" }, { id: "tab" }, { id: "you" }, { id: "credits" }, { id: "cake" }, { id: "heart" }, { id: "morning" }, { id: "peek" },
  { id: "dinner" }, { id: "paper" }, { id: "nouns" }, { id: "mug", from: Date.UTC(2027, 0, 3, 16, 5) }, { id: "squiggle", from: Date.UTC(2027, 0, 7, 16, 5) },
  { id: "books" }, { id: "what" }, { id: "beach" }, { id: "straight" }, { id: "carpet" }, { id: "line" }, { id: "space" },
];
export const inside = (now = new Date()) => BOX.filter((b) => (!b.until || now < new Date(...b.until)) && (!b.from || now >= b.from)).map((b) => b.id);
