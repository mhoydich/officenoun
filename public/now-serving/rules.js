/* is it out yet? the sums and the words. nothing in here touches the page, so a test can read all of it */
export const SITE = "https://officenoun.xyz/now-serving/", ASK = "https://officenoun.pages.dev/out-yet", HIS = 6853755387;
/* he sat down on thursday, december 31, at one in the afternoon in el segundo. the sign goes up by one an hour */
export const SAT = Date.parse("2026-12-31T13:00:00-08:00"), HOUR = 36e5;
export const commas = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
export const sign = (now) => Math.max(1, Math.floor((now - SAT) / HOUR) + 1);
export const nextAt = (now) => SAT + sign(now) * HOUR;
/* how long he's been there, the way you'd say it */
export function been(now) { const m = Math.max(0, Math.floor((now - SAT) / 6e4)), d = Math.floor(m / 1440), h = Math.floor(m / 60) % 24, q = (n, w) => (n === 1 ? `${w === "hour" ? "an" : "a"} ${w}` : `${n} ${w}s`); return d ? (h ? `${q(d, "day")} and ${q(h, "hour")}` : q(d, "day")) : h ? q(h, "hour") : q(m, "minute"); }
/* and how long it'd take at one an hour */
export const years = (now) => Math.round((HIS - sign(now)) / 24 / 365.2425 / 1000) * 1000;
/* what people say in waiting rooms */
export const TALK = ["any minute now.", "have you come far?", "i brought a sandwich.", "i like your glasses.", "is it still light out?", "i start at midnight.", "i’ve read all the magazines.", "good chairs."];
export const talk = (i, sat) => { const t = sat ? TALK : TALK.filter((s) => !/you/.test(s)); return t[((i % t.length) + t.length) % t.length]; };
/* his phone. these are the real screens */
export const SHOW = [{ n: 1, say: "It’s a museum at night. He does the lamps." }, { n: 4, say: "You hold this one on your forehead. Everybody knows who you are but you." }, { n: 5, say: "It’s air hockey in the dark, and the puck’s a lamp. One phone does for two of you." }, { n: 8, say: "In this one you creep up on him. He can hear you." }, { n: 6, say: "You’re somebody new every day, till midnight. This is your pass." }];
/* whoever sits down next to him */
export const PEOPLE = [["egg", "yellow", "blue"], ["flower", "teal", "red"], ["boot", "bege bsod", "red"], ["cake", "green", "black"], ["rabbit", "red", "black"], ["wave", "orange", "blue"], ["chefhat", "orange yellow", "red"], ["mug", "orange", "black"], ["chicken", "redpinkish", "red"], ["goldfish", "computerblue", "red"], ["bell", "gold", "blue"], ["pie", "blue sky", "red"], ["frog", "peachy b", "red"], ["laptop", "foggrey", "red"]].map(([head, body, g]) => ({ head, body, accessory: "none", glasses: `square ${g}` }));
/* #seat-3 means somebody's saved you one */
export const toHash = (i) => `#seat-${i + 1}`;
export function fromHash(h) { const m = /^#seat-(\d{1,2})$/.exec(String(h || "")), i = m ? Number(m[1]) - 1 : -1; return PEOPLE[i] ? i : null; }
/* apple's answer, tidied. only a real app store address gets through */
export function told(j) { const u = String(j?.url || ""); return j?.out === true && /^https:\/\/apps\.apple\.com\/[\w\-/.?=&%]+$/.test(u) ? { out: true, url: u } : { out: false }; }
