/* what happens on new year's eve, in three kinds of room. each one comes with the Noun it belongs to: that's its head in the official set,
   and its place in nouns.png. no names, no drink, nothing anybody'd mind being. CC0 */
export const ROOMS = {
  sofa: { say: "on the sofa", items: [
    ["asleep by ten", "pillow"], ["pajamas before dinner", "hanger"], ["the tv’s a minute behind", "crt-bsod"], ["a nap to get ready", "moon"],
    ["the cat has your seat", "cat"], ["“is it midnight yet?”", "owl"], ["a blanket argument", "couch"], ["somebody films the tv", "camcorder"],
    ["next door goes early", "house"], ["the good snacks, gone", "chips"], ["a call from far away", "cordlessphone"], ["a toast with tea", "mug"],
    ["midnight, somewhere else", "earth"], ["one more episode", "film-strip"], ["“who’s that singer?”", "cassettetape"], ["you count down on your own", "calculator"],
    ["a text that won’t send", "bubble-speech"], ["a resolution about water", "office-water-cooler"], ["the dog’s under the bed", "dog"], ["“we made it”", "thumbsup"],
    ["phone at three percent", "outlet"], ["fireworks behind a tree", "fir"], ["nobody knows verse two", "dictionary"], ["in bed by 12:04", "office-wall-clock"] ] },
  party: { say: "at a party", items: [
    ["two countdowns at once", "watch"], ["somebody counts up", "calculator"], ["nobody takes the last slice", "pizza"], ["a toast that keeps going", "toaster"],
    ["a group photo, take nine", "rangefinder"], ["one sparkler left", "star-sparkles"], ["the ice ran out", "igloo"], ["a hug that’s a bit long", "bear"],
    ["nobody knows verse two", "lips"], ["the playlist argument", "boombox"], ["a coat on the wrong person", "hanger"], ["“this is my year”", "crown"],
    ["glitter, and nobody brought any", "unicorn"], ["somebody’s already cleaning", "sponge"], ["a very brave dip", "chilli"], ["“what do you do again?”", "index-card"],
    ["one shoe", "highheel"], ["the same story, again", "cassettetape"], ["asleep on the coats", "pillow"], ["“we should do this more”", "calendar"],
    ["a hat on the cat", "cat"], ["next door goes early", "house"], ["a wave from over the road", "wave"], ["somebody brought a cake", "cake"] ] },
  work: { say: "at work", items: [
    ["the phone rings at 11:59", "office-desk-phone"], ["somebody left you cake", "cake"], ["somebody says it’s quiet", "ghost-B"], ["a party hat with the uniform", "hardhat"],
    ["fireworks, through a small window", "star-sparkles"], ["“happy new year” to a stranger", "smile"], ["you get the good chair", "couch"], ["coffee at midnight", "coffeebean"],
    ["the clock’s wrong", "office-wall-clock"], ["you write 2026 on a form", "pencil-tip"], ["a radio does the countdown", "boombox"], ["the printer, of course", "fax-machine"],
    ["somebody says thank you", "heart"], ["a call from home", "cordlessphone"], ["the vending machine wins", "vending-machine"], ["dinner at an odd time", "microwave"],
    ["the bus is full of glitter", "taxi"], ["the handover takes a while", "office-binder"], ["a nap with your shoes on", "boot"], ["you see the sun come up", "sunset"],
    ["the lights go off by themselves", "outlet"], ["somebody brings you a plate", "burger-dollarmenu"], ["the mug that isn’t yours", "mug"], ["first one in, in 2027", "duck"] ] },
};
export const SIDE = 4, ALL = SIDE * SIDE, KINDS = Object.keys(ROOMS);

/* every way to get four in a line: across, down and corner to corner */
const run = [...Array(SIDE).keys()];
export const LINES = [...run.map((r) => run.map((c) => r * SIDE + c)), ...run.map((c) => run.map((r) => r * SIDE + c)), run.map((i) => i * SIDE + i), run.map((i) => i * SIDE + SIDE - 1 - i)];

/* the same number deals the same card, on any phone */
export function dice(n) { let a = (Number(n) >>> 0) ^ 0x2027; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function deal(kind, n) {
  const list = ROOMS[kind].items.map((_, i) => i), r = dice(n); for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  return list.slice(0, ALL);
}
export const words = (kind, i) => ROOMS[kind].items[i][0];
/* where its Noun is in nouns.png, which is sixteen across */
export const place = (kind, i) => KINDS.indexOf(kind) * 24 + i;

/* the lines that are full. marks is sixteen times, or nought for not yet */
export const lines = (marks) => LINES.filter((l) => l.every((i) => marks[i]));
/* when the first one filled up, and which one it was */
export function first(marks) { let best = null; for (const l of lines(marks)) { const at = Math.max(...l.map((i) => marks[i])); if (!best || at < best.at) best = { at, line: l }; } return best; }

/* 11:58 pm, the way people write it */
export const clock = (t) => { const d = new Date(t), h = d.getHours(); return `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`; };
export const short = (t) => clock(t).slice(0, -3);

/* a link: officenoun.xyz/bingo/#sofa puts you in that room. nothing else goes in it */
export const roomIn = (hash) => (KINDS.includes(String(hash).slice(1)) ? String(hash).slice(1) : null);

/* what's kept on the phone, if it's still any good */
export function open(s) {
  try { const o = JSON.parse(s); if (!KINDS.includes(o.kind) || !Number.isInteger(o.n) || !Array.isArray(o.marks) || o.marks.length !== ALL || !o.marks.every((t) => Number.isFinite(t) && t >= 0)) return null; return { kind: o.kind, n: o.n >>> 0, marks: o.marks.slice() }; } catch { return null; }
}
