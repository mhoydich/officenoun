/* what happens to you while you're on hold. nothing happens, but it happens in order */
export const BEAT = 60 / 112, LOOP = 128 * BEAT / 2, EVERY = 11, TOP = 9;
const WORDS = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
/* every other time it's the number. the rest of the time it's one of these */
export const LINES = ["your call is important to us.", "please stay on the line. the drummer’s just got here.", "this call may be recorded for dancing.", "we’re getting more calls than usual. it’s you.", "did you know you can ask the couch? it won’t answer, but you can ask.", "press nothing. you’re doing great.", "if you know who you’re looking for, so do they.", "we’ll be right with you, in a sense.", "nobody’s ever complained about the music."];
/* you go from nine to one, and then it loses your place */
export const place = (n) => TOP - (n % TOP);
export function told(k) { if (k % 2) return LINES[((k - 1) / 2) % LINES.length]; const n = k / 2, p = place(n); return n && p === TOP ? "we’ve lost your place. you are number nine in line." : p === 1 ? "you’re next." : `you are number ${WORDS[p]} in line.`; }
/* which one you're hearing, and how long ago it started */
export const at = (sec) => { const k = Math.floor((sec - 2) / EVERY); return k < 0 ? null : { k, text: told(k), ago: sec - 2 - k * EVERY }; };
export const CROWD = [["orange", "mug", "square black"], ["slimegreen", "owl", "square yellow saturated"], ["blue sky", "pencil tip", "square red"], ["green", "sandwich", "square yellow saturated"], ["peachy a", "cat", "square black"], ["purple", "moon", "square red"], ["darkbrown", "fir", "square red"], ["computerblue", "goldfish", "square red"], ["magenta", "chicken", "square red"], ["blue sky", "couch", "square red"]].map(([body, head, glasses]) => ({ body, head, glasses }));
/* there's room for three. after that, somebody goes home whenever somebody new turns up */
export const here = (sec) => { const n = sec < 7 ? 0 : 1 + Math.floor((sec - 7) / 14), out = [null, null, null]; for (let i = Math.max(0, n - 3); i < n; i++) out[i % 3] = { who: i % CROWD.length, since: sec - 7 - i * 14 }; return out; };
export const waited = (sec) => { const m = Math.floor(sec / 60), s = Math.floor(sec % 60), one = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`; return [m && one(m, "minute"), (s || !m) && one(s, "second")].filter(Boolean).join(" and "); };
export const bye = (sec) => sec < 7 ? `You hung up after ${waited(sec)}. Nobody had even turned up yet.` : sec < 90 ? `You hung up after ${waited(sec)}. It was just getting going.` : `You were on hold for ${waited(sec)}. They’re still dancing.`;
export const share = (sec) => `i’ve been on hold for ${waited(Math.max(1, sec))} and i’m not hanging up. https://officenoun.xyz/hold`;
/* how somebody at the other end of a bad line says it: one blip for every syllable, near enough */
export const syllables = (s) => { const out = []; for (const w of s.toLowerCase().replace(/[’']/g, "").split(/\s+/)) { const n = Math.max(1, (w.replace(/e\b(?=[^a-z]*$)/, "").match(/[aeiouy]+/g) || []).length); for (let i = 0; i < n; i++) out.push({ up: i === 0 && w.length > 3, end: i === n - 1 && /[.,?]$/.test(w) }); } return out; };
