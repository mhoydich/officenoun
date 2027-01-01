/* eleven real things, and what three of us think they're for. two of us take turns being right. the couch says the same thing every time */
const B = [
  ["scraper", "Foot scraper", "pencil", "it gets the mud off your boots.", "two snails, having a meeting.", "It stood by the front door. You still see them outside old houses.", "once.", "Francis Law Durand", "about 1936", "#ffb81f"],
  ["cherry", "Cherry pitter", "owl", "it takes the stones out of cherries.", "it’s alive.", "The cherries went in the top, and you turned the handle.", "it’d move.", "Herman Schulze", "1941", "#ff8f7a"],
  ["tilter", "Kettle tilter", "owl", "it pours the kettle, so you don’t lift it.", "it’s half a horse.", "It hung over the fire with a kettle on it. You pulled the handle down. It’s also called a lazy back.", "side-saddle.", "Jacob Lipkin", "about 1939", "#8fb4ff"],
  ["fluting", "Fluting iron", "pencil", "it puts the wiggles in a collar.", "it’s an iron for crocodiles.", "You rocked the top part over the cloth, and it came out in ruffles.", "quickly.", "Regina Henderer", "about 1938", "#79d3bd"],
  ["toaster", "Toaster", "pencil", "it makes toast.", "it’s a fence, for an egg.", "The bread stands up in the rack, and you hold it at the fire. Then you do the other side.", "not straight away.", "Frank McEntee", "about 1940", "#ff9fb0"],
  ["warmer", "Foot warmer", "owl", "hot water goes in, and your feet go on.", "it’s a tent. somebody’s home.", "It went in with you, in a cold bed or a cold carriage.", "it’d be warm.", "Gordon Saltar", "1935 to 1942", "#ffb81f"],
  ["rattle", "Watchman’s rattle", "pencil", "you swing it and the whole street gets up.", "it’s for one big pancake.", "When the night watchman saw a fire, he swung this till people came. Whistles were later.", "if nobody swings it.", "Leonard Battee", "about 1941", "#8fb4ff"],
  ["bonnet", "Bonnet mold", "owl", "you make a bonnet on it.", "it’s bread. it’s been there a while.", "The Shakers shaped their bonnets over blocks like this one.", "i’ve sat on worse.", "Francis Bruner", "1935 to 1942", "#79d3bd"],
  ["snuffer", "Candle snuffer", "pencil", "it trims a candle, and keeps the bit it cut off.", "it’s scissors with a lunch box.", "A candle smokes if you don’t trim the wick. The box is so the hot bit didn’t end up on the floor.", "no, not that one.", "Hester Duany", "about 1936", "#ff9fb0"],
  ["bootjack", "Bootjack", "owl", "it takes your boots off for you.", "it’s a lobster’s guitar.", "You stood on one end, put your heel in the other, and pulled.", "i’m just saying.", "Henry Rasmusen", "about 1938", "#ffb81f"],
  ["seat", "Portable seat", "couch", "it’s a waffle, in its case.", "it’s for draining one fish.", "You sat on it. Then you took it with you.", "thank you.", "Alfred Walbeck", "about 1938", "#ff8f7a"],
];
export const SAME = "you sit on it.", WHO = ["owl", "pencil", "couch"];
/* on the last one nobody's right but the couch, so the first two lines are the owl's and the pencil's */
export const THINGS = B.map(([id, name, right, a, b, what, after, artist, year, color]) => ({ id, name, right, lines: right === "couch" ? { owl: a, pencil: b, couch: SAME } : { [right]: a, [right === "owl" ? "pencil" : "owl"]: b, couch: SAME }, what, after, artist, year, color }));
export const N = THINGS.length;
export const score = (picks) => picks.reduce((n, p, i) => n + (THINGS[i] && p === THINGS[i].right ? 1 : 0), 0);
export const verdict = (n, last) => (n === N ? "You trusted the couch." : n >= 9 ? "Have you been here before?" : n >= 5 ? (last ? "You’d have got by." : "You’d have got by. He’s very proud of that last one.") : n ? "You’d have been cold, with mud on your boots." : "None. That takes some doing.");
export const SITE = "https://officenoun.xyz/whats-this-for/";
export const tell = (n) => `i got ${n} of ${N}. the couch got one.`;
/* the days you've been. they're kept in your own browser, and the page says so when you come back */
export const came = (a) => [...new Set((Array.isArray(a) ? a : []).filter((k) => typeof k === "string" && /^\d{4}-\d\d-\d\d$/.test(k)))].sort().slice(-400);
const ONES = "no one two three four five six seven eight nine ten eleven twelve".split(" ");
export const welcome = (n) => `${n < 2 ? "" : n === 2 ? "You came back. " : `That’s ${ONES[n] || n} days you’ve been. `}There’s a new one tomorrow.`;
