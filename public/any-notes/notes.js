/* what a client says, and what goes on the end of the instructions because of it.
   `when` is roughly how far into the job it comes up, `after` is a note it needs first */
export const FIRST = ["Draw a line until the phone rings.", "Then start another one.", "If you get to the end of the wall, turn around."];
export const NOTES = [
  { id: "pop", say: "Can it pop more?", add: "Make it pop.", when: 0 },
  { id: "blue", say: "What about blue?", add: "Do it in blue.", when: 0 },
  { id: "logo", say: "Can we get the logo on it?", add: "Put the logo on it.", when: 0 },
  { id: "boats", say: "Martin likes boats.", add: "Put some boats on it for Martin.", when: 0 },
  { id: "same", say: "Why are they all different lengths?", add: "Never mind the phone. Make them all the same length.", when: 0 },
  { id: "fill", say: "It feels a little empty.", add: "Fill it up a little.", when: 0 },
  { id: "sky", say: "Is there a friendlier blue?", add: "Not that blue. A friendlier one.", when: 1, after: "blue" },
  { id: "big", say: "Can the logo be bigger?", add: "Make the logo bigger.", when: 1, after: "logo" },
  { id: "pop2", say: "It’s still not popping.", add: "It should pop off the wall.", when: 1, after: "pop" },
  { id: "welcome", say: "Can it say welcome?", add: "It should say welcome.", when: 1 },
  { id: "smile", say: "Could there be a person in it? Smiling?", add: "Add somebody smiling.", when: 1 },
  { id: "gold", say: "Can it feel more premium?", add: "Make it premium.", when: 1 },
  { id: "dots", say: "My sister doesn’t like lines.", add: "No lines.", when: 2 },
  { id: "fun", say: "Could it be more fun?", add: "Make it fun, but not too fun.", when: 1 },
  { id: "legal", say: "Legal added something.", add: "Add what legal sent.", when: 2 },
  { id: "horse", say: "My daughter drew something. Can we use it?", add: "Put the horse in.", when: 2 },
  { id: "four", say: "Can we see some options?", add: "Do four of them.", when: 2 },
  { id: "mix", say: "Can we have the top left one with the bottom right one?", add: "Put the top left one on top of the bottom right one.", when: 2, after: "four" },
  { id: "flip", say: "What if it was upside down?", add: "Turn it upside down.", when: 2 },
  { id: "space", say: "Can it have more white space?", add: "More white space.", when: 2 },
  { id: "huge", say: "It’s kind of small now.", add: "Make it big again, but keep the white space.", when: 2, after: "space" },
  { id: "nephew", say: "My nephew took a pass at it.", add: "Use the nephew’s version.", when: 3 },
  { id: "move", say: "Can it move?", add: "Make it move.", when: 3 },
  { id: "scan", say: "Can people scan it?", add: "Put a QR code on it.", when: 3 },
  { id: "bigger", say: "Bigger.", add: "Bigger than that.", when: 3, after: "big" },
  { id: "lights", say: "We’ll need one for the holidays too.", add: "Do a holiday one.", when: 3 },
  { id: "more", say: "Martin says more boats.", add: "More boats.", when: 3, after: "boats" }];
export const NOTE = Object.assign(Object.create(null), Object.fromEntries(NOTES.map((n) => [n.id, n])));
/* the clipboard's job is to say yes */
export const YES = ["love that.", "great note.", "no, that’s really helpful.", "yep. easy.", "we were just saying that.", "on it.", "absolutely.", "such a good call.", "sure. sure.", "ooh. yes.", "that’s why we do this.", "not a problem at all."];
export const FILE = (n) => `wall_v${n + 1}${n === 0 ? "" : ["", "_FINAL", "_FINAL2", "_FINAL_FINAL", "_FINAL_use_this_one", "_FINAL_approved", "_FINAL_approved2", "_FINAL_martin", "_REALLY_FINAL"][Math.min(8, Math.floor(n / 1.6))]}`;
/* a job's a list of notes. this keeps the ones that make sense */
export const tidy = (seq) => { const out = []; for (const id of seq) { const n = NOTE[id]; if (n && !out.includes(id) && (!n.after || out.includes(n.after))) out.push(id); } return out; };
/* three things they might say next */
export function next(seq, r) { const t = seq.length, l = NOTES.filter((n) => !seq.includes(n.id) && (!n.after || seq.includes(n.after))), w = (n) => { const d = n.when * 2.6 - t; return (d > 0 ? 1 / (1 + d * d * 1.6) : 1 / (1 + -d * .12)) * (n.after && seq[t - 1] === n.after ? 3.2 : n.after ? 1.7 : 1); }, out = []; while (out.length < 3 && l.length) { const s = l.reduce((a, n) => a + w(n), 0); let v = r() * s, i = 0; while (i < l.length - 1 && (v -= w(l[i])) > 0) i++; out.push(l.splice(i, 1)[0]); } return out; }
export const words = (seq) => [...FIRST, ...seq.map((id) => NOTE[id].add)];
/* what legal sent */
export const LAW = ["*Lines may go down as well as up. Phone not included. Not to scale, although it is the size it is. Other walls are available.", "Do not lean on the drawing. If the drawing leans on you, call the number, which will then ring, which will end a line.", "Boats shown for illustration. Any likeness to a horse is accidental. By looking at this wall you agree to have looked at it."];
/* what the label says it's made of */
export function made(seq, calls) { const has = (id) => seq.includes(id), l = [has("dots") ? "Dots" : has("same") ? "Pencil and a ruler" : "Pencil"]; if (["pop", "blue", "gold", "fun", "welcome", "logo"].some(has)) l.push("house paint"); if (has("more")) l.push("nine boats"); else if (has("boats")) l.push("three boats"); if (has("fill")) l.push("two ducks"); if (has("horse")) l.push("a horse"); if (has("smile")) l.push("a man"); if (has("nephew")) l.push("somebody’s nephew"); if (has("legal")) l.push("advice"); const s = l.length > 1 ? `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}` : l[0]; return `${s} on wall. ${has("same") ? "No phone calls." : `${calls} phone calls.`}`; }
