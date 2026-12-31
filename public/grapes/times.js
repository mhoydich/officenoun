/* when it starts, and what's ringing. t is seconds, and the first bell's at ten */
export const FIRST = 10, GAP = 3, BELLS = 12, END = 52;
export const MONTHS = "january february march april may june july august september october november december".split(" ");
/* the new year's midnight we're waiting for, by your own clock. for the first minute it's still the one that just went */
export const midnight = (now = new Date()) => { const y = now.getFullYear(), just = new Date(y, 0, 1); return now - just < (END - FIRST) * 1000 ? just : new Date(y + 1, 0, 1); };
export const when = (now = new Date()) => FIRST + (now - midnight(now)) / 1000;
/* which bell we're on, from 0. -1 is before the first one */
export const bell = (t) => (t < FIRST ? -1 : Math.min(BELLS - 1, Math.floor((t - FIRST) / GAP)));
/* how long's left till it starts by itself, in words */
export const left = (t) => { const s = Math.max(0, Math.ceil(-t)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), d = Math.floor(h / 24), n = (k, w) => `${k} ${w}${k === 1 ? "" : "s"}`; return d > 1 ? n(d, "day") : h ? `${n(h, "hour")}${m ? ` ${n(m, "minute")}` : ""}` : m ? n(m, "minute") : n(s, "second"); };
