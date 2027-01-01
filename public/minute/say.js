/* who comes in, what they say while you're waiting, and something better to talk about */
export const CREW = [{ name: "the watch", look: { body: "teal", head: "watch", glasses: "square black" } }, { name: "the mug", look: { body: "orange", head: "mug", glasses: "square black" } }, { name: "the owl", look: { body: "slimegreen", head: "owl", glasses: "square yellow saturated" } }, { name: "the couch", look: { body: "blue sky", head: "couch", glasses: "square red" } }];
/* how far through the wait each of them turns up. there's always one */
export const COMES = [-1, .1, .38, .88];
export const HELLO = ["i’m early.", "is this the right one?", "can everybody hear me?", "sorry. the last one ran over."];
export const CHAT = [[0, "is it just us?"], [1, "how’s the weather where you are?"], [0, "we’ll get this back at the end."], [2, "you’re on mute."], [1, "i’ve got a hard stop."], [2, "can you see my screen?"], [0, "one more minute."], [1, "who’s that?"], [2, "nice background."], [0, "i can see you typing."]];
export const QUESTIONS = ["What’s the best thing you ate this week?", "What’s the last thing you fixed?", "What’s out of your window right now?", "What would you bring to a potluck?", "What’s a small thing that’s going well?", "What’s the oldest thing on your desk?", "Which word do you always misspell?", "What did you want to be when you were seven?", "What’s the last song you had stuck in your head?", "Whose job would you do for one day?", "Coffee, tea, or are you one of the others?", "What have you owned for more than ten years?", "Has anybody got a pet nearby? Can we see it?", "What’s the best thing you’ve ever found on the ground?", "What can you cook without looking anything up?", "What’s the last thing that made you laugh?", "Where would you go back to tomorrow?", "If this call had a theme tune, how would it go?", "What’s the best smell?", "What are you halfway through?", "What was a rule in the house you grew up in?", "What’s the nicest thing about Mondays? Take your time.", "What’s the best seat in your house?", "What’s something you changed your mind about?"];
export const WAITS = [1, 2, 3, 5], LONG = [15, 25, 30, 45, 60];
export const clean = (s) => String(s || "").replace(/[^\p{L}\p{M}\p{N} .,!?’'&:+/-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 34);
/* the whole meeting's in the link, so everybody who opens it is looking at the same clock */
export const hashOf = ({ at, mins, about }) => `#at=${at}&for=${mins}${about ? `&about=${encodeURIComponent(about)}` : ""}`;
export const read = (hash) => { const q = new URLSearchParams(String(hash || "").replace(/^#/, "")), at = Number(q.get("at")), mins = Number(q.get("for")); return Number.isInteger(at) && at > 1.6e12 && at < 4e12 && LONG.includes(mins) ? { at, mins, about: clean(q.get("about")) } : null; };
/* waiting, on, or over. w is how long we were always going to wait */
export const phase = (m, now, done = null) => { const end = m.at + m.mins * 6e4; if (done !== null) return { part: "done", back: Math.max(0, Math.round((end - done) / 6e4)) }; if (now < m.at) return { part: "wait", left: Math.ceil((m.at - now) / 1000) }; if (now <= end) return { part: "on", left: Math.ceil((end - now) / 1000), since: (now - m.at) / 1000 }; return { part: "over", by: Math.floor((now - end) / 1000) }; };
export const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
export const back = (n) => n <= 0 ? "Right on time. Nobody knows what to do." : n === 1 ? "You’ve all got a minute back." : `You’ve all got ${n} minutes back.`;
/* somebody isn’t here, so it starts a minute from now instead */
export const LATE = 180;
export const another = (m, now) => ({ ...m, at: now + 6e4 });
/* the next half hour, if it's close enough to be the one you mean */
export const mark = (now) => { const d = new Date(now), n = new Date(d); n.setSeconds(0, 0); n.setMinutes(d.getMinutes() < 30 ? 30 : 60); const gap = n - d; return gap > 2e4 && gap <= 12 * 6e4 ? n.getTime() : null; };
