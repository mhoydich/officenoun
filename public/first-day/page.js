/* somebody walks you down a hall, and then everybody you met would like to know what they're called */
import { ASKS, PEOPLE, SCORE, WEEK, base, called, dice, fromLink, mix, newOn, next, plan, read, room, sent, tidy, times, toLink, today, up, wrong } from "./people.js";
import { BELL, face, party, place, says, walk } from "./hall.js";
import * as s from "./sound.js";
const $ = (id) => document.getElementById(id), c = $("view").getContext("2d"), d = $("sign").getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, KEY = "officenoun-first-day", rnd = dice(Date.now());
const load = () => { try { return read(localStorage.getItem(KEY)); } catch { return null; } }, keep = (o) => { kept = o; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* then it's always your first day */ } };
const straight = location.hash === "#the-sign", guest = straight ? "" : fromLink(location.hash), sign = guest ? `welcome, ${guest}` : "welcome, new person", wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), cl = (k) => Math.min(1, Math.max(0, k)), ease = (k) => { k = cl(k); return k * k * (3 - 2 * k); };
let kept = load(), day = next(kept, today()), run = 0, score = 0, noticed = false, met = [], lost = [];
const show = (...ids) => { document.body.dataset.at = ids[0] || "walk"; for (const id of ["start", "names", "more", "done"]) $(id).hidden = !ids.includes(id); }, tell = (t) => { $("say").textContent = t; }, alt = (t) => $("view").setAttribute("aria-label", t);
/* run something every frame until it says it's finished */
const play = (fn, me) => new Promise((ok) => { const t0 = performance.now(), go = (now) => { if (me !== run) return; fn(Math.max(0, (now - t0) / 1000)) === false ? ok() : requestAnimationFrame(go); }; requestAnimationFrame(go); });
const jump = (T, a = 0) => { const q = (T - a) / .28; return q > 0 && q < 1 ? Math.round(Math.sin(Math.PI * q) * 4) : 0; };

function begin() {
  run++; score = 0; noticed = false; met = []; lost = []; show("start"); $("told").textContent = ""; const first = day === 1;
  $("h").textContent = guest && first ? `Welcome, ${guest}` : called(day); tell(first ? `${guest ? "It’s your first day. " : ""}You’ll be told six names, once each. Then they’ll ask.` : day === WEEK ? "Your first week’s nearly over. They’d like a word, and then there are three more." : "You’ve met these. They’ll go first, and then there are three more.");
  $("go").textContent = first ? "Show me round" : "Good morning"; $("slow").hidden = !first; const all = first ? newOn(1) : mix(PEOPLE.filter((p) => p.day < day), rnd).slice(0, ASKS); party(c, { list: all, sign: first ? sign : "good morning" }); alt(`An office, and six people who work there, under a sign that says ${first ? sign : "good morning"}.`);
}
/* down the hall. they're told to you once */
async function round(list, slow, me) {
  show(); const first = base(day), hold = slow ? 2.3 : .36, { at } = times(list.length, slow, 2.7), K = [[1.5, 0]]; at.forEach((t, i) => K.push([t, place(i) - 67], [t + hold, place(i) - 67])); const last = K[K.length - 1], stop = last[0] + .9, end = stop + 1.5; K.push([stop, place(list.length) - 24]); let said = -1, foot = 0, asked = false;
  const cam = (T) => { for (let i = 1; i < K.length; i++) if (T < K[i][0]) { const [a, p] = K[i - 1], [b, q] = K[i]; if (T <= a) return p; return calm ? (T - a < (b - a) / 2 ? p : q) : p + (q - p) * ease((T - a) / (b - a)); } return K[K.length - 1][1]; };
  tell(day === 1 ? "This is everybody." : "And these are new."); s.hello(); alt("You’re walking down a hall with a box of your things, and a bell’s showing you round.");
  await play((T) => {
    const C = cam(T), moving = !calm && T > 1.5 && T < stop && Math.abs(cam(T + .03) - C) > .2; let n = -1; at.forEach((t, i) => { if (T > t - .3) n = i; }); const talking = n >= 0 && T < at[n] + hold + (n === list.length - 1 ? .5 : .4);
    if (n !== said && n >= 0) { said = n; tell(`The ${list[n].id} is ${up(list[n].name)}.`); s.name(n); } if (moving && T > foot) { s.step(Math.round(T * 10)); foot = T + .3; } if (T > stop && !asked) { asked = true; tell("Got all that?"); s.asks(); }
    const v = walk(c, { cam: C, list, first, step: moving ? T * 3.1 + .01 : 0, t: calm ? 0 : T, hops: list.map((_, i) => calm ? 0 : jump(T, at[i] - .3)), hopBell: calm ? 0 : jump(T, .15) + jump(T, stop) });
    if (talking) says(c, list[n].name, v.px(place(n)), v.head - 6 - (calm ? 0 : jump(T, at[n] - .3) * 8), { k: calm ? 1 : cl((T - at[n] + .3) / .1), z: 76 }); if (T > .15 && T < 1.5) says(c, day === 1 ? "this is everybody." : "and these are new.", ...v.bell); if (T > stop) says(c, "got all that?", ...v.bell);
    return T < end;
  }, me);
}
const HEY = ["remember me?", "hi again.", "we’ve met.", "it’s me.", "go on.", "last one."], OH = ["that’s me.", "yes.", "you remembered.", "look at you.", "hello.", "got it."];
const label = (n) => n === "you never said" ? "You never said" : up(n), paper = (p) => p.day ? room(p) : 3;
/* one person, four names */
async function ask({ who, names }, i, me, { hey = HEY[i % 6], line = `Who’s the ${who.id}?`, right = who.name, oh = OH[i % 6], ow = `i’m ${who.name}.`, why = wrong } = {}) {
  const words = (t, k = 1, hop = 0) => { const v = face(c, who, { wallpaper: paper(who), hop }); says(c, t, v.mid, v.head - 8 - hop * 16, { k, z: 78 }); }; words(hey); s.asks(); tell(line); alt(`The ${who.id}, in glasses, wants to know if you remember.`); show("names"); delete $("names").dataset.told;
  const said = await new Promise((ok) => { $("names").replaceChildren(...names.map((n) => { const b = document.createElement("button"); b.type = "button"; b.textContent = label(n); b.onclick = () => ok(n); return b; })); }); if (me !== run) return false;
  const good = said === right; $("names").dataset.told = "1"; for (const b of $("names").children) { b.onclick = null; b.className = b.textContent === label(right) ? "yes" : b.textContent === label(said) ? "no" : ""; }
  tell(good ? `Yes. ${why(who, null)}` : why(who, said)); good ? s.yes() : s.no(); show("names", "more"); let on = true; const moved = new Promise((ok) => { $("next").onclick = ok; });
  if (!calm) play((T) => { if (!on) return false; words(good ? oh : ow, 1, good ? jump(T) + jump(T, .3) : 0); return T < .7; }, me); else words(good ? oh : ow); await Promise.race([moved, calm ? new Promise(() => {}) : wait(good ? 1900 : 3600)]); on = false; return good;
}
async function work(slow) {
  const me = ++run, p = plan(day, kept?.forgot || [], rnd); $("told").textContent = ""; $("h").textContent = called(day); let i = 0; const one = async (q) => { const ok = await ask(q, i++, me); if (me !== run) return; met.push(q.who); if (ok) score++; else lost.push(q.who.id); };
  for (const q of p.before) { await one(q); if (me !== run) return; } await round(p.fresh, slow, me); if (me !== run) return; for (const q of p.after) { await one(q); if (me !== run) return; }
  const bell = { ...BELL, id: "bell", name: "dave" };
  if (day === 1) { noticed = await ask({ who: bell, names: mix(["dave", "belle", "linda", "you never said"], rnd) }, 0, me, { hey: "and what’s mine?", line: "What’s the bell called?", right: "you never said", oh: "no, i didn’t.", ow: "i never said.", why: () => "The bell never said, and hardly anybody asks." }); if (me !== run) return; }
  if (day === WEEK) { const v = face(c, bell, { wallpaper: 3 }); says(c, "i’m dave, by the way.", v.mid, v.head - 8, { z: 78 }); tell("That’s the bell. It’s been Dave all week."); s.hello(); show("more"); await new Promise((ok) => { $("next").onclick = ok; }); if (me !== run) return; }
  finish();
}
function finish() {
  keep({ day, on: today(), forgot: [...new Set([...(kept?.forgot || []).filter((i) => !met.some((p) => p.id === i)), ...lost])] }); s.home(score); party(c, { list: met, names: met.map((p) => lost.includes(p.id) ? "?" : p.name), sign: day === 1 ? sign : called(day).toLowerCase() });
  tell(`${SCORE[score]}${day === 1 && noticed ? " You did notice about the bell." : day === WEEK ? " You’re showing somebody round at nine." : ""}`); alt(`The six people who asked you. ${met.map((p) => lost.includes(p.id) ? `The ${p.id} has a question mark over their head` : `${up(p.name)} has their name over their head`).join(". ")}.`); show("done"); $("tomorrow").textContent = day === WEEK ? "Start again on Monday" : "Come in tomorrow";
}
$("go").onclick = () => work(false); $("slow").onclick = () => work(true); $("again").onclick = begin; $("tomorrow").onclick = () => { day = day === WEEK ? 1 : day + 1; if (day === 1) keep({ day: 1, on: today(), forgot: [] }); begin(); $("go").focus({ preventScroll: true }); };
$("sound").onclick = () => { s.sound(!s.on); $("sound").textContent = s.on ? "Turn the sound off" : "Turn the sound on"; if (s.on) s.hello(); };
const file = async (v, n) => new File([await new Promise((ok) => v.toBlob(ok, "image/png"))], n, { type: "image/png" }), fine = matchMedia("(pointer: fine)").matches;
/* a phone asks who it's for. a laptop copies it */
async function pass(text, url, v, n, out) {
  if (navigator.share && !fine) { try { const f = await file(v, n), o = { files: [f], text: `${text} ${url}` }; await navigator.share(navigator.canShare?.(o) ? o : { text, url }); return; } catch (e) { if (e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(`${text} ${url}`); $(out).textContent = "Copied. Paste it wherever they’ll see it."; } catch { $("linkbox").hidden = false; $("url").value = url; $("url").focus(); $("url").select(); }
}
$("send").onclick = () => pass(sent(day, score), toLink(""), $("view"), "first-day.png", "told");
const words = () => { const n = tidy($("who").value); return n ? `welcome, ${n}` : "welcome, new person"; }, hang = () => { party(d, { list: newOn(1), names: newOn(1).map((p) => p.name), sign: words() }); $("sign").setAttribute("aria-label", `Everybody in the office, with their names over their heads, under a sign that says ${words()}.`); };
$("who").oninput = () => { hang(); $("done2").textContent = ""; }; $("link").onclick = () => pass("it’s your first day. somebody’ll show you round.", toLink($("who").value), $("sign"), "welcome.png", "done2");
$("save").onclick = async () => { const a = document.createElement("a"), u = URL.createObjectURL(await file($("sign"), "welcome.png")); a.href = u; a.download = "welcome.png"; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); $("done2").textContent = "Saved."; };
await Promise.all([document.fonts.load("700 60px Jost"), document.fonts.load("500 24px Jost")]).catch(() => {}); begin(); hang(); if (straight) $("the-sign").scrollIntoView();
