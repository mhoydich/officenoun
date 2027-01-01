/* what's on your desk, where it is, and what it's been waiting to tell you. everything's measured on a room that's 1080 by 1400 */
export const SITE = "https://officenoun.xyz/your-desk/", W = 1080, H = 1400, FLOOR = 1075, LONG = 22;
const D = [
  /* what it is, what it says, who painted it and when, the middle of it, the bottom of it, how tall, and the size of the picture */
  ["calendar", "The calendar", "it’s june. isn’t it?", "Fritz Boehmer", "about 1937", 334, 338, 290, 235, 435],
  ["portrait", "The picture on the wall", "employee of the month. there was only me.", "Frank M. Keane", "about 1940", 588, 336, 270, 325, 405],
  ["clock", "The clock", "it’s been twenty past eight since you left.", "Lawrence Phillips", "1936", 884, 470, 400, 296, 600],
  ["desk", "The desk", "there’s half a muffin in my middle drawer. it’s growing a beard.", "Frank Wenger", "1935 to 1942", 300, 1092, 560, 938, 840],
  ["lamp", "The lamp", "nobody turned me off.", "John Dana", "about 1936", 150, 562, 320, 171, 480],
  ["pot", "The coffee pot", "this is december’s.", "Charles Henning", "about 1940", 306, 560, 190, 228, 285],
  ["lunch", "The lunch box", "don’t open me any further.", "Edward L. Loper", "about 1938", 482, 560, 165, 299, 248],
  ["pens", "The pens", "somebody borrowed us. we’d rather not talk about it.", "Erwin Schwabe", "about 1936", 262, 822, 140, 170, 210],
  ["chair", "The chair", "somebody else sat in me. i squeaked the whole time.", "George Kirschner", "about 1936", 790, 1152, 640, 674, 960],
  ["jacket", "Your jacket", "i kept your seat.", "Julie C. Brush", "1935 to 1942", 778, 830, 310, 533, 465],
  ["plant", "The flower pot", "so. about your plant.", "David Ellinger", "about 1937", 132, 1336, 215, 282, 322],
  ["dog", "The dog", "i didn’t move. not once.", "Elisabeth Fulda", "1935 to 1942", 424, 1366, 330, 407, 495],
  ["cat", "The cat", "i live here now.", "Betty Fuerst", "about 1940", 946, 1352, 330, 246, 495],
];
export const THINGS = D.map(([id, name, line, artist, year, x, foot, h, pw, ph]) => ({ id, name, line, artist, year, x, foot, h, w: Math.round(h * pw / ph), pw, ph, top: foot - h, side: foot < 500 ? "under" : "over" }));
export const thing = (id) => THINGS.find((t) => t.id === id) || null, N = THINGS.length;
/* what you can say when they ask, who answers, and what they say. they've been practicing */
export const ASK = ["pencil", "how was your break?"], ANSWERS = [["Good.", "owl", "good."], ["Too short.", "mug", "they all are."], ["I’d like another one.", "couch", "there’s a couch."]];
/* somebody's name, tidied up. it's the bit after the # */
export const clean = (s) => String(s || "").normalize("NFC").replace(/[^\p{L}\p{M}\p{N} .'’-]/gu, "").replace(/\s+/g, " ").trim().slice(0, LONG).trim();
export const fromHash = (hash) => { try { return clean(decodeURIComponent(String(hash || "").replace(/^#/, ""))); } catch { return ""; } };
export const toLink = (name) => { const n = clean(name); return n ? `${SITE}#${encodeURIComponent(n)}` : SITE; };
export const whose = (name) => { const n = clean(name); return n ? `${n}’s desk` : "Your desk"; };
/* the picture goes with the last three things you tapped. if you haven't tapped three, these step in */
export const SPARE = ["lunch", "plant", "jacket"];
export const three = (taps) => { const out = []; for (const id of [...[...taps].reverse(), ...SPARE]) if (thing(id) && !out.includes(id) && out.length < 3) out.push(id); return out; };
export const tell = (name) => (clean(name) ? "your desk’s missed you. it’s got a few things to tell you." : "my desk’s missed me. it’s had a few things to tell me.");
