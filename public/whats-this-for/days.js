/* a new one every day. two of us are right about half each, and the couch gets one more in the middle of the month.
   on the last one nobody knows, not even the museum */
import { SAME } from "./rules.js";
const A = "#ffb81f", C = "#ff8f7a", B = "#8fb4ff", M = "#79d3bd", P = "#ff9fb0";
const D = [
  ["witch", "Witch ball", "owl", "it keeps witches out of the house.", "it’s the big one from the gumball machine.", "It’s a glass ball. People hung them in the window so that nothing bad would come in.", "it’d roll.", "Paul Ward", "1935 to 1942", A],
  ["oven", "Oven scraper", "pencil", "it gets the ashes out of a bread oven.", "it’s a comb for a dinosaur.", "You lit a fire right inside the oven and raked it all out. Then the bread went in.", "briefly.", "Maurice Van Felix", "about 1940", C],
  ["nut", "Nutcracker", "owl", "it cracks nuts.", "it’s two birds, mid-argument.", "It’s one bird, twice. The nut goes in his mouth and you push down on his tail.", "he’d say something.", "Frank McEntee", "about 1937", B],
  ["axe", "Axe holder", "owl", "it holds an axe on the side of a wagon.", "it’s a goose with a secret.", "It went on a Conestoga wagon, which is the big one with the cloth roof.", "on the axe?", "John Petrucci", "about 1939", P],
  ["grape", "Grape crusher", "pencil", "you hit the grapes with it.", "it’s a salt shaker that works out.", "You stood over a tub of grapes and went up and down.", "splash.", "Clarence Secor", "1939", M],
  ["log", "Log marker", "pencil", "it puts your name on a log.", "it’s a hammer that’s seen something.", "Everybody’s logs went down the same river, so you hit yours with this first.", "there’s a point on it.", "Frank Volem", "1939", A],
  ["rooster", "Counterbalance rooster", "owl", "it keeps a windmill balanced.", "he’s on his break.", "A windmill’s wheel is heavy and it’s all on one side. He sat on the other.", "he got there first.", "Lloyd Charles Lemcke", "1938", B],
  ["hoop", "Hoop", "pencil", "it goes under a dress and holds it out.", "it’s a cage for a ghost.", "It’s the frame for a very big skirt. There was somebody in the middle of it.", "people tried.", "Mae Szilvasy", "1935 to 1942", C],
  ["lottery", "Lottery wheel", "pencil", "they drew the winning ticket out of it.", "it’s a hamster’s first apartment.", "All the tickets went in, somebody turned it, and somebody put a hand in.", "i’d go round.", "Al Curry", "about 1938", A],
  ["firemark", "Fire mark", "owl", "it says the house is insured.", "it’s a very small, very serious door.", "The insurance company put it on the front of your house, so that everybody knew.", "i’d need a ladder.", "Herman Bader", "about 1937", P],
  ["calash", "Calash", "owl", "it’s a bonnet that folds down.", "it’s a sleeping bag for a lettuce.", "Hair used to be very tall, so it had hoops in it, like the roof of a carriage.", "on her head?", "Edward L. Loper", "about 1936", A],
  ["miner", "Miner’s candle holder", "owl", "it holds your candle in a mine.", "it’s a bow and arrow, for indoors.", "You stuck the point in the wall, or hung it up by the hook.", "pointy.", "Walter L. Webster", "about 1939", M],
  ["ballot", "Ballot box", "pencil", "you vote in it, and everybody can see in.", "it’s the goldfish’s office.", "It’s glass so that anybody could check nobody had filled it up beforehand.", "it’s taken.", "Rose Campbell-Gerke", "about 1939", B],
  ["rush", "Rush holder", "owl", "it holds a burning reed. that was the lamp.", "it’s a coat stand for a grasshopper.", "You soaked a reed in fat, pinched it in the top, and lit the end.", "it’d tip.", "John Petrucci", "about 1939", C],
  ["jagger", "Pastry jagger", "pencil", "it cuts a wiggly edge on a pie.", "it’s a unicycle for a pea.", "You rolled it round the edge of the pastry.", "it’d get away.", "Adelaide Dyball", "about 1937", A],
  ["match", "Match safe", "pencil", "it’s for your matches.", "it’s a phone.", "Some of the early ones would light in your pocket, so you kept them in a tin.", "you’d crack it.", "Thomas Holloway", "about 1936", P],
  ["bench", "Shoemaker’s bench", "couch", "it’s a desk that fell over.", "it’s a board game nobody won.", "He sat at the low end, and everything he needed was at the other.", "that’s two.", "Albert Ryder", "about 1937", M],
  ["rain", "Conductor head", "pencil", "it’s where the rain gets on the drainpipe.", "it’s a trophy for coming down.", "It was up by the roof. Everything the gutters caught went through it.", "if it’s dry.", "Stanley Mazur", "about 1937", C],
  ["skewers", "Skewers and holder", "owl", "it’s where the skewers live.", "it’s a wind chime, for a bad mood.", "It hung up by the fire, and you took one when you needed it.", "absolutely not.", "Bernard Krieger and Mildred Ford", "about 1939", A],
  ["yoke", "Oxen yoke", "owl", "it’s so two oxen pull the same way.", "it’s a coat hanger for twins.", "There’s an ox each side with a loop under his neck, and the plow’s on the ring.", "between two cows?", "Henry Waldeck", "about 1938", B],
  ["wafer", "Wafer iron", "pencil", "it makes one very thin wafer.", "it’s for clapping from far away.", "The batter went between the round ends, and then it all went in the fire.", "it’d shut.", "Paul Ward", "about 1936", P],
  ["pattens", "Pattens", "owl", "they go on over your shoes, for the mud.", "it’s a flip-flop for a robot.", "You strapped them on over your good shoes and walked an inch above the road.", "those are shoes.", "Edward L. Loper", "about 1936", C],
  ["sand", "Sand shaker", "pencil", "it dries the ink on a letter.", "it’s an egg cup. the egg’s left.", "You shook fine sand over the wet ink, and then you tipped it off.", "i’m bigger than that.", "Renee A. Monfalcone", "about 1941", B],
  ["coal", "Hot coal carrier", "pencil", "you borrow fire from next door in it.", "it’s a mailbox, for bad news.", "If yours went out, you went round with this and came back quickly.", "not after.", "Douglas Cox", "about 1938", A],
  ["trammel", "Trammel", "owl", "it moves the pot nearer the fire.", "it’s a zipper for a barn.", "It hung in the chimney with a pot on the end. You moved it a notch at a time.", "i’d slide off.", "Mary Hansen", "about 1939", M],
  ["bouquet", "Bouquet holder", "owl", "it holds your flowers while you dance.", "it’s an ice cream that’s been to college.", "There’s a ring on a chain. You put it on your finger and let go of the flowers.", "i don’t dance.", "Samuel O. Klein", "1935 to 1942", P],
  ["jack", "Clock jack", "pencil", "it turns the dinner round on its own.", "it’s a robot and his umbrella.", "You wound it up like a clock, and it turned the meat in front of the fire.", "he’d wind me up.", "Joseph Cannella", "about 1941", C],
  ["peeler", "Apple peeler", "pencil", "it peels an apple.", "it’s two forks, about to duel.", "Geo. S. Dauberman made it in 1862, and he wrote that on it.", "i’d be next.", "H. Langden Brown and Milton Bevier", "about 1940", B],
  ["pins", "Clothes pin", "owl", "it holds the washing up.", "it’s a very patient man.", "It’s one piece of wood with a slot in it. They still work.", "he can stay.", "Harley Kempter", "about 1939", M],
  ["unknown", "Unknown object", "", "it’s a birdhouse for a judge.", "it’s a trophy with a drawer.", "That’s what the museum calls it. Nobody wrote down what it was, so you’re right.", "it’s a seat.", "somebody who didn’t sign it", "1935 to 1942", A],
];
/* where nobody's right, or the couch is, the first line's the owl's and the second's the pencil's */
export const DAYS = D.map(([id, name, right, a, b, what, after, artist, year, color]) => ({ id, name, right, lines: right === "owl" || right === "pencil" ? { [right]: a, [right === "owl" ? "pencil" : "owl"]: b, couch: SAME } : { owl: a, pencil: b, couch: SAME }, what, after, artist, year, color }));
/* they start on january 2. after the last one they come round again */
const START = [2027, 0, 2], MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const count = (d) => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(...START)) / 864e5);
export const dayOf = (now = new Date()) => count(now);
export const thingOn = (n) => (Number.isInteger(n) && n >= 0 ? DAYS[n % DAYS.length] : null);
export const dateOf = (n) => { const d = new Date(Date.UTC(START[0], START[1], START[2] + n)); return `${MONTH[d.getUTCMonth()]} ${d.getUTCDate()}`; };
export const toHash = (n) => `#${dateOf(n).toLowerCase().replace(" ", "-")}`;
/* #january-5, or #today. never one that hasn't come out yet */
export const fromHash = (hash, today) => { const h = String(hash || "").replace(/^#/, "").toLowerCase(); if (h === "today") return today >= 0 ? today : null; for (let n = today; n >= 0 && n > today - 366; n--) if (toHash(n) === `#${h}`) return n; return null; };
/* a calendar file that asks you again tomorrow, at the time it is now, and every day after that till the last new one */
export function reminder(now = new Date()) {
  const n = dayOf(now), left = DAYS.length - 1 - n; if (n < 0 || left < 1) return null; const z = (x) => String(x).padStart(2, "0"), t = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, now.getHours(), now.getMinutes()), at = (d) => `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}T${z(d.getHours())}${z(d.getMinutes())}00`, stamp = now.toISOString().replace(/[-:]|\.\d+/g, "");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Office Noun//whats-this-for//EN", "BEGIN:VEVENT", `UID:whats-this-for-${stamp}@officenoun.xyz`, `DTSTAMP:${stamp}`, `DTSTART:${at(t)}`, `DTEND:${at(new Date(+t + 3e5))}`, `RRULE:FREQ=DAILY;COUNT=${left}`, "SUMMARY:What’s this for?", "DESCRIPTION:https://officenoun.xyz/whats-this-for/again/#today", "URL:https://officenoun.xyz/whats-this-for/again/#today", "TRANSP:TRANSPARENT", "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:What’s this for?", "TRIGGER:PT0S", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
}
