/* twelve returns of our own, so the shelf is never empty.
   Four aren't fussy. Five make a line. Three have tastes. Whole official Nouns, CC0. */
const noun = (head, body, accessory, glasses = "square black") => ({ head, body, accessory, glasses });
const one = (i, key, name, thing, n, points = [], anyone = false) => ({ id: "s_" + key, at: i, name, thing, points, anyone, noun: n, staff: true });

export const STAFF = [
  /* not fussy */
  one(0, "stapler", "the stapler", "a snow globe with no snow", noun("stapler", "red", "tie black on white"), [], true),
  one(1, "toaster", "the toaster", "a book about bread. read it.", noun("toaster", "yellow", "none", "square red"), [], true),
  one(2, "mailbox", "the mailbox", "a card for somebody else", noun("mailbox", "teal", "none", "square blue"), [], true),
  one(3, "fan", "the fan", "a hat that won't stay on", noun("fan", "green", "sweater", "square frog green"), [], true),
  /* the line: each wants the next one's thing. the last wants whatever came in most recently */
  one(4, "printer", "the printer", "a scarf. it's paper.", noun("fax machine", "bluegrey", "none"), ["s_owl"]),
  one(5, "owl", "the owl", "an alarm clock", noun("owl", "rust", "bird side", "square honey"), ["s_calculator"]),
  one(6, "calculator", "the calculator", "a jigsaw, 999 pieces", noun("calculator", "gold", "tie red"), ["s_mug"]),
  one(7, "mug", "the mug", "a second mug", noun("mug", "purple", "pocket pencil", "square teal"), ["s_cactus"]),
  one(8, "cactus", "the cactus", "bath salts", noun("saguaro", "slimegreen", "none", "square guava"), []),
  /* tastes */
  one(9, "laptop", "the laptop", "a calendar for last year", noun("laptop", "computerblue", "id"), ["s_printer"]),
  one(10, "mouse", "the mouse", "one very good glove", noun("mouse", "grayscale 1", "none", "square magenta"), ["s_laptop", "s_owl"]),
  one(11, "gavel", "the gavel", "a whistle, sealed", noun("gavel", "darkbrown", "tie purple on white", "square smoke"), ["s_mouse", "s_calculator"])
];
const LAST = "s_cactus";
/* behind the counter */
export const CLERK = noun("cash register", "rust", "pocket pencil");

/* ours, then the visitors. the last in the line points at every visitor, newest first */
export function everybody(visitors, staff = STAFF) {
  const newest = visitors.slice().sort((a, b) => b.at - a.at || (a.id < b.id ? 1 : -1)).map((v) => v.id);
  return [...staff.map((s) => s.id === LAST ? { ...s, points: newest } : s), ...visitors];
}
