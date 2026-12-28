/* the open office: two taps and you're at a desk. */
import * as B from "./copied/badge.js";
import { JOBS, FALLBACK } from "./copied/jobs.js";
import { HIDE, seats, who } from "./copied/seats.js";
import * as Me from "./me.js";
import * as Q from "./rules.js";
import * as Scene from "./scene.js";
import { address } from "./show.js";
import { suggestedJob, restorePath } from "./arrival.js";

const $ = (id) => document.getElementById(id);
const KEEP = "officenoun.open"; /* this tab only, so a reload doesn't lose your desk */

/* me: { name, job, done, finished: [jobs], moved } or null. at: ask, name, in, finished, socials, careful, left */
let at = "ask", me = null, job = "", lastName = "", warned = "";
/* self: whoever this browser knows you as, from me.js, or null. known: everybody who's sat down from it */
let self = null, known = [], badges = new Map(), via = "", posted = "", busy = false, far = false;
let room = { messages: [], ops: [] }, mine = [], owed = null, sending = Promise.resolve();
let playing = null, drawn = "", picture = "", owedShown = false;
let suggestion = suggestedJob(location.hash);
let privateSource = null, clearPrivate = null;
/* A missing optional helper must never keep someone from their desk or ordinary picture. */
import("./backup.js").then(({ backupForm }) => {
  clearPrivate = backupForm($("private-copy"), () => privateSource);
  $("private-copy").hidden = !privateSource;
  if (me) $("far").hidden = !self?.seed;
}).catch(() => {});

const put = (id, s) => { if ($(id).textContent !== s) $(id).textContent = s; };
const say = (s) => { $("say").textContent = ""; setTimeout(() => { $("say").textContent = s; }, 60); };
const key = () => (me ? who(me.name) : "");
const here = () => seats({ messages: [...room.messages, ...mine], ops: room.ops }, Date.now() / 1000, HIDE, badges);
const isMe = (p) => (self?.address ? p.badge === self.address : !p.staff && !p.badge && who(p.name) === key());

/* ---- a private window may not let us keep anything. that's fine, it only means a reload starts again ---- */
function keep() {
  try { if (me) sessionStorage.setItem(KEEP, JSON.stringify(me)); else sessionStorage.removeItem(KEEP); } catch { /* fine */ }
}
function kept() {
  try {
    const m = JSON.parse(sessionStorage.getItem(KEEP)), jobs = [...JOBS, FALLBACK];
    if (!m || !m.name || Q.checkIn(m.name).name !== m.name || !jobs.includes(m.job) || !(Date.now() - m.moved < Q.GONE)) return null;
    const github = m.badge && m.github && B.githubName?.(m.github) === m.github && !Q.rude(m.github) ? m.github : "";
    return { name: m.name, job: m.job, done: !!m.done, moved: m.moved, badge: m.badge, github, finished: (m.finished || []).filter((j) => jobs.includes(j)) };
  } catch { return null; }
}

/* ---- which part of the page is showing ---- */
function go(next, focus) {
  at = document.body.dataset.at = next;
  const seated = next === "in" || next === "finished";
  $("ask").hidden = next !== "ask" && next !== "finished";
  $("prepared").hidden = next !== "ask" || !suggestion;
  $("passport-links").hidden = next !== "ask";
  $("restore-at-desk").href = restorePath(job);
  if (next !== "left") {
    privateSource = null;
    $("private-copy").open = false;
    $("private-copy").hidden = true;
    clearPrivate?.();
  }
  $("name-form").hidden = next !== "name";
  $("careful").hidden = next !== "careful";
  $("left").hidden = next !== "left";
  $("socials").hidden = next !== "socials";
  $("mine").hidden = $("tell").hidden = $("moves").hidden = !seated;
  $("done").hidden = next !== "in";
  $("notice").hidden = next === "careful" || next === "left";
  $("ask-q").textContent = next === "finished" ? "what's next?" : "what are you working on?";
  hi();
  showProfile?.(profileVisit());
  if (seated) { desk(); posting(); }
  nudge(); look();
  if (focus) $(focus).focus({ preventScroll: true });
  if (next === "in") scrollTo(0, 0);
  else if (focus) $({ finished: "mine", name: "name-form" }[next] ?? next).scrollIntoView({ block: next === "name" ? "nearest" : "start" });
}

function desk() {
  Scene.desk($("noun").getContext("2d"), 0, 0, 4, me.name);
  $("noun").setAttribute("aria-label", `${me.name}'s Noun at a desk with the lamp on`);
  $("my-name").textContent = me.name;
  $("my-job").textContent = me.job;
  $("plate").classList.toggle("gold", me.done);
  $("finished").hidden = !me.finished.length;
  $("finished").textContent = `finished: ${Q.listOf(me.finished)}.`;
  $("letters").hidden = Q.showsOnVideo(me.name);
  $("letters").textContent = "the letters on the video only go from a to z, so you're a desk number there.";
}

/* ---- somebody we know. one tap and they're in ---- */
function hi() {
  $("hi").hidden = at !== "ask" || !self;
  $("before").hidden = !far;
  if (!self) { $("hi-words").textContent = $("not-me").textContent = ""; return; }
  const now = Date.now(), n = Me.dayNumber(self, now);
  $("hi-words").textContent = `hi ${self.name}.${n > 1 && !self.days.includes(Me.dayOf(now)) ? ` this'll be your ${Me.nth(n)} day.` : ""}`;
  $("not-me").textContent = `not ${self.name}?`;
}
$("not-me").addEventListener("click", () => {
  if (busy) return;
  self = known[known.indexOf(self) + 1] ?? null; lastName = "";
  hi(); say(self ? $("hi-words").textContent : "okay. pick a job, then tell us your name.");
  $("ask-q").focus({ preventScroll: true });
});

// Removing a badge elsewhere must not check someone out publicly or select another visitor.
function releaseBadge(person) {
  if (!person?.address || self !== person) return;
  known = known.filter(p => p.address !== person.address);
  mine = mine.filter(m => m.from.address !== person.address);
  if (owed?.from.address === person.address) { owed = null; owedShown = false; }
  self = me = null;
  lastName = posted = asking = "";
  $("name").value = $("called-name").value = $("link").value = "";
  $("socials").reset();
  keep();
  go("ask");
  $("badge-change").hidden = false;
}
async function refreshBadges() {
  const person = self;
  if (!person?.address) return;
  if (!await Me.stillHere(person)) return releaseBadge(person);
  const list = await Me.everybody();
  if (person !== self) return;
  known = [self, ...list.filter(p => p.address !== self.address)];
}

/* ---- posting it. the buttons only open their app with some words in it, and nothing goes until they send it ---- */
const NAMES = Object.fromEntries(Me.PLACES), calledOn = (k) => self?.on.find((o) => o.on === k)?.who ?? "";
let asking = ""; /* the place we're asking about, x or bluesky */
const doing = () => ({ jobs: at === "finished" ? me.finished : [me.job], done: at === "finished", on: Q.show(Date.now()).on });
const link = async (k, handle) => Q.postLink(k, doing(), Q.linkTo(self?.name, await B.pass(self?.address, k, handle)));
async function posting() {
  if (!me) return;
  const on = self?.on ?? [], sure = on.filter((o) => o.id);
  $("called").hidden = !asking;
  $("link-form").hidden = !!asking || !posted;
  $("to-more").textContent = "more";
  $("on").hidden = !on.length;
  $("on").textContent = on.length ? `you're ${Q.listOf(on.map((o) => `${o.who} on ${NAMES[o.on]}`))}.${sure.length ? "" : " only you can see that so far."}` : "";
  $("add").textContent = on.length ? "change your socials" : "add your socials";
  $("add").hidden = !self;
  $("far").hidden = !clearPrivate || !self?.seed;
  const visit = me;
  for (const k of ["x", "bluesky", "threads"]) {
    const href = await link(k, calledOn(k));
    if (me !== visit) return;
    $(`to-${k}`).href = href;
  }
}
for (const k of B.PLACES) $(`to-${k}`).addEventListener("click", (e) => {
  /* the first time, we ask what they're called there. an old browser without a badge has nothing to show, so it just posts */
  if (self?.address && !calledOn(k)) {
    e.preventDefault();
    asking = k; posted = "";
    $("called-q").textContent = `what are you called on ${NAMES[k]}?`; $("called-go").textContent = `open ${NAMES[k]}`;
    $("called-name").value = ""; $("called-told").textContent = "";
    link(k, "").then((u) => { $("called-skip").href = $("called-go").href = u; });
    posting();
    $("called-name").focus({ preventScroll: true });
    return $("called").scrollIntoView({ block: "center" });
  }
  asking = "";
  if (self?.address) { posted = k; setTimeout(posting, 600); }
});
$("called-name").addEventListener("input", async () => {
  $("called-told").textContent = ""; $("called-name").removeAttribute("aria-invalid");
  $("called-go").href = await link(asking, Me.handle($("called-name").value));
});
$("called-go").addEventListener("click", (e) => {
  const h = Me.handle($("called-name").value);
  if (!h || Q.rude(h)) { e.preventDefault(); $("called-told").textContent = "just the name, like on your profile."; $("called-name").setAttribute("aria-invalid", "true"); return $("called-name").focus(); }
  self.on = [{ on: asking, who: h, id: "" }, ...self.on.filter((o) => o.on !== asking)].slice(0, Me.MOST);
  Me.keep(self); posted = asking; asking = "";
  setTimeout(posting, 600);
});
$("called-name").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); $("called-go").click(); } });
$("called-skip").addEventListener("click", () => { asking = ""; setTimeout(posting, 600); });
$("to-more").addEventListener("click", async () => {
  const words = Q.postWords(doing()), url = Q.linkTo(self?.name, "");
  try {
    if (navigator.share) return await navigator.share({ text: words, url });
    await navigator.clipboard.writeText(`${words} ${url}`);
    $("to-more").textContent = "copied"; say("copied.");
  } catch { /* they changed their mind */ }
});
$("link-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const c = B.post($("link").value), told = (s) => { $("link-told").textContent = s; };
  if (!c) return told(Q.WHY.link);
  $("link-go").disabled = true; told("");
  const person = self;
  const j = await looked(c, person.address), you = calledOn(c.on);
  $("link-go").disabled = false;
  if (person !== self || !me) return;
  if (!j.ok) return told(j.why === "no badge" && j.who && you && j.who.toLowerCase() !== you.toLowerCase() ? Q.WHY.other(j.who, you) : Q.WHY[j.why] ?? Q.WHY.busy);
  self.on = [{ on: j.on, who: j.who, id: j.id }, ...self.on.filter((o) => o.on !== j.on)].slice(0, Me.MOST);
  Me.keep(self);
  posted = ""; $("link").value = "";
  tell(me.done ? "done" : "in", me.name, me.job);
  posting();
  say(`that's you. people in the room can find you on ${NAMES[j.on]} now.`);
  $("add").focus({ preventScroll: true });
});
$("link").addEventListener("input", () => { $("link-told").textContent = ""; });

/* ---- the same you on another device ---- */
$("before").addEventListener("click", async () => {
  $("told").textContent = "";
  try {
    const p = await Me.comeBack();
    if (at !== "name" || busy) return;
    if (!p) { $("told").textContent = "there's no name in that one, so tell us again."; return; }
    const previous = known.find(q => q.address === p.address);
    if (previous) { p.days = previous.days; p.on = previous.on; }
    /* Opening an earlier passkey only fills the form. The visitor still presses sit down. */
    self = p;
    $("name").value = p.name;
    $("told").textContent = "badge ready. sit down when you’re ready to appear on the board.";
    $("sit").focus();
    const j = await ask(`${Q.API}?from=${encodeURIComponent(p.address)}`).catch(() => null);
    if (self === p && j?.sent) {
      Me.remember(p, j.sent, Q.ROOM);
      if (me?.badge === p.address) Me.keep(p);
    }
  } catch (e) { if (e?.name !== "NotAllowedError") $("told").textContent = "that didn't work just now. type your name instead."; }
});

/* The GitHub link is a choice for this tab's visit. Never attach it to the saved badge. */
let showProfile = null, githubLinks = null;
function profileVisit() {
  return (at === "in" || at === "finished") && self?.keys?.privateKey && me?.badge === self.address ? me : null;
}
if ($("github") && B.githubName) import("./github.js").then(({ setupProfile, profileLinks }) => {
  const redraw = () => { drawn = ""; look(); };
  githubLinks = profileLinks(redraw);
  showProfile = setupProfile({
    check: githubLinks.check,
    publish(visit, name) {
      if (!visit || visit !== profileVisit()) return;
      visit.github = name;
      visit.moved = Date.now();
      keep();
      tell(visit.done ? "done" : "in", visit.name, visit.job);
    },
  });
  showProfile(profileVisit());
  redraw();
}).catch(() => { /* an optional link must never block a desk */ });

/* Only X and Bluesky posts use the shared public checker. */
const answers = new Map();
async function looked({ on, who, id }, badge) {
  const q = new URLSearchParams({ on, who, id, badge }).toString();
  if (!answers.has(q)) {
    if (answers.size >= 256) answers.delete(answers.keys().next().value);
    answers.set(q, ask(`${Q.check(location.hostname)}?${q}`, {}, true).catch(() => ({ ok: false, why: "busy" })));
  }
  const j = await answers.get(q);
  if (!j?.ok) answers.delete(q);
  return j ?? { ok: false, why: "busy" };
}

/* ---- where else they are ---- */
for (const [k, label] of Me.PLACES) {
  const l = Object.assign(document.createElement("label"), { htmlFor: `on-${k}`, textContent: label });
  $("places").append(l, Object.assign(document.createElement("input"), { id: `on-${k}`, name: k, autocomplete: "off", autocapitalize: "off", spellcheck: false, maxLength: 120 }));
}
const box = (k) => $("places").querySelector(`[name="${k}"]`);
$("add").addEventListener("click", () => {
  for (const [k] of Me.PLACES) { box(k).value = self.on.find((o) => o.on === k)?.who ?? ""; box(k).removeAttribute("aria-invalid"); }
  $("socials-told").textContent = "";
  $("forget").textContent = `forget ${self.name} here`;
  go("socials", "socials-q");
});
const seat = () => go(me.done ? "finished" : "in", "add");
$("socials-back").addEventListener("click", seat);
$("socials").addEventListener("submit", (e) => {
  e.preventDefault();
  const on = [];
  for (const [k, label] of Me.PLACES) {
    const raw = box(k).value.trim(), h = Me.handle(raw);
    if (raw && (!h || Q.rude(h))) { box(k).setAttribute("aria-invalid", "true"); $("socials-told").textContent = `that one for ${label} doesn't look right.`; return box(k).focus(); }
    if (h) on.push({ on: k, who: h, id: self.on.find((o) => o.on === k && o.who === h)?.id ?? "" });
  }
  self.on = on; Me.keep(self);
  seat(); say(on.length ? "kept." : "okay, none.");
});
$("places").addEventListener("input", (e) => { e.target.removeAttribute("aria-invalid"); $("socials-told").textContent = ""; });
$("forget").addEventListener("click", async () => {
  if (!me) return;
  const was = me;
  const person = self;
  if (!await Me.forget(person)) {
    if (!await Me.stillHere(person)) return releaseBadge(person);
    $("socials-told").textContent = "couldn’t remove this badge. try again.";
    return;
  }
  if (me !== was) return;
  tell("out", was.name, undefined, true);
  known = known.filter((p) => p !== self);
  self = null; me = null; lastName = ""; posted = asking = ""; keep();
  go("ask", "ask-q"); say("forgotten.");
});

/* ---- the room ---- */
async function ask(url, options, anything) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 9000);
  try {
    const r = await fetch(url, { ...options, signal: stop.signal, credentials: "omit" }), j = await r.json();
    if (!r.ok || (!anything && j.ok === false)) throw new Error("no");
    return j;
  } finally { clearTimeout(timer); }
}
async function read() {
  try {
    const j = await ask(`${Q.API}?to=${encodeURIComponent(Q.ROOM)}`);
    if (!Array.isArray(j.messages)) return;
    const real = await B.proofs(j.messages, Q.ROOM).catch(() => new Map()), ids = new Set(j.messages.map((m) => m.id));
    room = { messages: j.messages, ops: j.ops };
    mine = mine.filter((m) => !ids.has(m.id) && Date.now() - Date.parse(m.at) < Q.GONE);
    badges = real; for (const m of mine) if (m.keys) badges.set(m.id, m.from.address);
    look();
  } catch { /* the board keeps the last thing it knew */ }
}
/* one move, one note, in the order they happened. our own copy counts until the room has it */
function tell(act, name, what, forgetting = false) {
  const note = Q.note(act, name, what), copy = { ...note, id: `mine-${Date.now()}-${mine.length}`, at: new Date().toISOString() };
  if (self?.address && self.name === name) {
    copy.from.address = self.address; copy.keys = self.keys;
    if (act !== "out") {
      const links = self.on.filter(o => o.id).slice(0, 2);
      if (me?.github && me.badge === self.address) links.push({ on: "github", who: me.github, id: "bio" });
      copy.body = [note.body, ...links.map(B.claim)].join("\n");
    }
    if (B.deskUpdate) copy.body = B.deskUpdate(copy.body);
    badges.set(copy.id, self.address);
  }
  mine.push(copy);
  owed = copy;
  const person = copy.keys && !forgetting ? self : null;
  sending = sending.then(() => send(copy, person));
  look();
}
async function send(copy, person) {
  const { to, from, kind } = copy;
  try {
    if (person && !await Me.stillHere(person)) return releaseBadge(person);
    const body = copy.keys ? await B.sign(copy.keys, to, from.name, copy.body, Date.now()) : copy.body;
    const j = await ask(Q.API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to, from, kind, body }), keepalive: true });
    if (j.message?.id) { copy.id = j.message.id; if (copy.keys) badges.set(copy.id, from.address); if (Number.isFinite(Date.parse(j.message.at))) copy.at = j.message.at; }
    if (owed === copy) { owed = null; owedShown = false; }
  } catch { if (owed === copy) owedShown = true; }
  nudge(); look();
}

/* one small box for the two times the page needs something from you */
function nudge() {
  const box = $("room"), seated = at === "in" || at === "finished", quiet = me ? Date.now() - me.moved : 0;
  const why = !seated ? "" : owed && owedShown ? "owed" : quiet >= Q.GONE ? "gone" : quiet >= Q.GONE - 10 * Q.MIN ? "still" : "";
  box.hidden = !why;
  if (box.dataset.why === why) return;
  box.dataset.why = why;
  if (!why) return;
  const off = Q.timeOf(me.moved + Q.GONE);
  $("room-says").textContent = why === "owed" ? "the board didn’t confirm your update. others may still see your previous desk and links. try again."
    : why === "gone" ? "it's been forty minutes, so your lamp's off on the board."
    : `still here? your lamp on the board goes off at ${off}.`;
  $("again").textContent = why === "owed" ? "try the board again" : "i'm still here";
  say($("room-says").textContent);
}
$("again").addEventListener("click", () => {
  if (owed && owedShown) { owedShown = false; const copy = owed, person = self; sending = sending.then(() => send(copy, person)); }
  else { me.moved = Date.now(); keep(); tell(me.done ? "done" : "in", me.name, me.job); }
  nudge();
  $(at === "in" ? "done" : "ask-q").focus({ preventScroll: true });
});

/* ---- the show, with the sound off until you want it. if it can't play, the board's there instead and we try again in a minute ---- */
let hls = null, rest = 0;
function script(src) {
  return new Promise((yes, no) => document.head.append(Object.assign(document.createElement("script"), { src, onload: yes, onerror: no })));
}
async function watch(src) {
  hls?.destroy(); hls = null;
  $("tv").replaceChildren(); $("tv").hidden = !src; $("board").hidden = !!src;
  if (!src) return;
  const v = Object.assign(document.createElement("video"), { muted: true, autoplay: true, playsInline: true, controls: true });
  v.setAttribute("aria-label", "the live show, with the sound off");
  const no = () => { if (playing !== src) return; rest = Date.now() + Q.MIN; look(); }, go = () => v.play()?.catch(() => { /* there's a play button on it */ });
  $("tv").append(v);
  try {
    if (!window.Hls) await script("/live/hls.js");
    if (playing !== src) return;
    if (window.Hls.isSupported()) {
      hls = new window.Hls({ liveSyncDurationCount: 4, maxBufferLength: 40 });
      hls.on(window.Hls.Events.MANIFEST_PARSED, go);
      hls.on(window.Hls.Events.ERROR, (_, d) => { if (d.fatal) d.type === "mediaError" ? hls.recoverMediaError() : no(); });
      hls.loadSource(src); hls.attachMedia(v);
      return;
    }
  } catch { /* maybe the browser can play it by itself */ }
  if (!v.canPlayType("application/vnd.apple.mpegurl")) return no();
  v.addEventListener("loadedmetadata", go); v.addEventListener("error", no); v.src = src;
}

/* ---- the top of the page ---- */
function look() {
  const t = Date.now(), s = Q.show(t), src = s.on && t >= rest ? address() : "";
  if (src !== playing) { playing = src; watch(src); }
  put("open", s.on ? "the office is open" : "the office is closed");
  put("hours", s.on ? `until ${Q.timeOf(s.closes)}, your time.` : `${Q.dayOff(t)} it opens ${Q.whenOf(s.opens, t)}, your time. the desks are here anyway.`.trim());

  const list = here(), my = me && list.find(isMe);
  const sent = via && list.find((p) => p.badge && !p.staff && who(p.name) === via);
  $("from").hidden = !sent || !!me;
  if (sent) put("from", `${sent.name}'s at desk ${sent.seat}, and there's room.`);
  /* the page with your desk on it, or the first one */
  const page = Math.floor(((my?.seat ?? 1) - 1) / 8), line = Q.boardLine(list);
  const now = JSON.stringify([page, list]);
  if (now === drawn) return;
  drawn = now;
  Scene.board($("board"), list, page);
  $("board").setAttribute("aria-label", "the board, eight desks in the evening");
  $("who").textContent = line;
  /* what the ais in the room made this morning. people's links stay in the room */
  const made = list.filter((p) => p.link);
  $("made").hidden = !made.length;
  $("made").replaceChildren(...made.map((p) => {
    const li = document.createElement("li"), a = Object.assign(document.createElement("a"), { href: p.link, textContent: p.link.replace(/^https:\/\/|\/$/g, ""), rel: "nofollow" });
    li.append(`${p.name}, an ai, finished ${p.job}: `, a);
    return li;
  }));
  /* people who've posted from somewhere, once we've seen the post */
  const entry = (p, c) => {
    const li = document.createElement("li");
    li.append(`find ${p.name} on ${c.on}: `, Object.assign(document.createElement("a"), { href: B.page(c), textContent: c.who, target: "_blank", rel: "nofollow ugc noopener noreferrer" }));
    return li;
  };
  Promise.all(list.flatMap((p) => (p.on ?? []).filter((c) => !Q.rude(c.who)).map(async (c) => {
    if (c.on === "github") return githubLinks?.line(p, c, entry);
    return (await looked(c, p.badge)).ok ? entry(p, c) : null;
  }))).then((all) => {
    if (now !== drawn) return;
    $("folk").replaceChildren(...all.filter(Boolean));
    $("folk").hidden = !$("folk").children.length;
  });
}

/* ---- the clock ---- */
let previous = null;
// Keep the original desk open. Reuse the link so the clock never takes focus away.
const raceLink = Object.assign(document.createElement("a"), {
  href: "/track/", textContent: "watch the race ↗", target: "_blank", rel: "noopener noreferrer"
});
raceLink.setAttribute("aria-label", "watch the race (opens in a new tab)");
function tick() {
  const c = Q.clock(Date.now());
  if (c.race && $("tv").hidden) {
    if (!raceLink.isConnected) $("phase").replaceChildren(raceLink);
  } else if (c.work) put("phase", c.on ? "everybody's working" : "work time");
  else put("phase", c.race ? "it's the race" : "it's the break");
  put("count", Q.count(c.left));
  const next = c.work ? (c.on ? "race" : "break") : (c.closing ? "office closes" : "back to work");
  put("turns", `${next} at ${Q.timeOf(c.turns)}`);
  if (previous && (previous.work !== c.work || previous.on !== c.on)) {
    look();
    if (at === "in" || at === "finished") {
      if (previous.on && !c.on) say("the office is closed.");
      else say(c.work ? "back to work." : c.race ? "pens down. it's the race." : "pens down. five minutes off.");
    }
  }
  previous = c;
  nudge();
}

/* ---- the taps ---- */
for (const j of [...JOBS, FALLBACK]) {
  const b = Object.assign(document.createElement("button"), { type: "button", textContent: j });
  b.addEventListener("click", () => {
    if (busy) return;
    job = j;
    if (at === "finished") return sit(me.name);
    if (self) return sit(self.name);
    $("told").textContent = ""; warned = "";
    $("name").value = lastName;
    go("name", "name-q");
  });
  $("jobs").append(b);
  if (j === suggestion) {
    $("take-job").textContent = "take a desk · " + j;
    $("take-job").addEventListener("click", () => b.click());
  }
}

async function sit(name) {
  if (busy) return;
  busy = true;
  if (/^desk \d+$/.test(name)) self = null; /* no name, so nobody to remember */
  else {
    /* A new visitor who declined a saved badge can have the same name as its owner. */
    if (self?.name !== name) self = await Me.start(name);
    /* somebody we only had a name for gets a badge the first time they sit down */
    if (!self.address) { const p = await Me.start(name); Object.assign(self, { address: p.address, keys: p.keys, seed: p.seed }); }
    const today = Me.dayOf(Date.now());
    if (!self.days.includes(today)) self.days.push(today);
    self.last = Date.now();
    const person = self;
    const saved = await Me.keep(person);
    if (person !== self || (!saved && !await Me.stillHere(person))) {
      busy = false;
      return releaseBadge(person);
    }
    known = [self, ...known.filter((p) => p !== self && (!self.address || p.address !== self.address))];
  }
  busy = false;
  $("badge-change").hidden = true;
  suggestion = "";
  const github = self?.address && self.address === me?.badge ? me.github : "";
  me = { name, job, badge: self?.address || "", github, done: false, finished: me?.finished ?? [], moved: Date.now() };
  keep();
  tell("in", name, job);
  go("in", "done");
  say(`you're in, ${name}. ${job}.`);
}

$("name-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const typed = $("name").value, c = Q.checkIn(typed), no = (text) => { $("told").textContent = text; $("name").setAttribute("aria-invalid", "true"); $("name").focus(); };
  if (c.why === "heavy" || c.why === "unsafe") { $("unsafe").hidden = c.why !== "unsafe"; return go("careful", "careful"); }
  if (c.why) return no(Q.SAY[c.why] || Q.SAY.other);
  const list = here();
  if (c.name && warned !== who(c.name) && list.some((p) => !p.staff && who(p.name) === who(c.name))) { warned = who(c.name); return no(Q.SAY.taken(c.name)); }
  lastName = c.name;
  sit(c.name || Q.deskName(Q.freeDesk(list)));
});
$("name").addEventListener("input", () => { $("told").textContent = ""; $("name").removeAttribute("aria-invalid"); });
$("back").addEventListener("click", () => go("ask", "ask-q"));
$("careful-back").addEventListener("click", () => { $("name").value = lastName = ""; go("name", "name-q"); });

$("done").addEventListener("click", () => {
  me = { ...me, done: true, finished: [...me.finished, me.job], moved: Date.now() };
  keep();
  tell("done", me.name, me.job);
  go("finished", "ask-q");
  say(`${me.job}, finished. what's next?`);
});

$("leave").addEventListener("click", async () => {
  if (!me) return;
  const was = me;
  $("moves").hidden = true;
  me = null; keep();
  tell("out", was.name);
  const words = `${was.name}. ${was.finished.length ? "finished" : "worked on"} ${Q.listOf(was.finished.length ? was.finished : [was.job])}. ${Q.dateOf(Date.now())}.`;
  const cv = Scene.keepsake({ name: was.name, job: was.job, finished: was.finished, date: Q.dateOf(Date.now()), on: (self?.on ?? []).map((o) => `${o.who} on ${o.on}`) });
  privateSource = self?.seed && self.name === was.name && (!was.badge || self.address === was.badge) ? { person: self, canvas: cv } : null;
  $("private-copy").hidden = !privateSource || !clearPrivate;
  const blob = await new Promise((r) => cv.toBlob(r, "image/png"));
  if (was.badge && self?.address !== was.badge) return;
  if (picture) URL.revokeObjectURL(picture);
  picture = blob ? URL.createObjectURL(blob) : "";
  $("picture").src = $("save").href = picture || cv.toDataURL("image/png");
  $("picture").alt = `${was.name}'s Noun at a desk. ${words}`;
  file = blob && new File([blob], "the-office.png", { type: "image/png" });
  const can = !!file && matchMedia("(pointer: coarse)").matches && !!navigator.canShare?.({ files: [file] });
  $("share").hidden = !can; $("save").hidden = can;
  shareWords = Q.postWords({ jobs: was.finished.length ? was.finished : [was.job], done: was.finished.length > 0, on: Q.show(Date.now()).on });
  go("left", "left-q");
  say("you've left. there's a picture to keep.");
});
$("return").addEventListener("click", () => go("ask", "ask-q"));
let file = null, shareWords = "";
$("share").addEventListener("click", () => navigator.share({ files: [file], text: `${shareWords} ${Q.HERE}` }).catch(() => { /* they changed their mind */ }));

/* ---- start ---- */
/* somebody's post brought them here. what they typed is only ever looked for in the room, never shown. then it comes off the
   address, so if they pass the page on, it isn't somebody else's link */
const from = new URLSearchParams(location.search).get("with");
via = from ? who(from) : "";
if (location.search || location.hash.startsWith("#desk=")) try { history.replaceState(null, "", location.pathname); } catch { /* fine */ }
known = await Me.everybody();
Me.canGoFar().then((yes) => { far = yes; hi(); if (me) posting(); });
me = kept();
self = (me ? known.find((p) => p.name === me.name && (!me.badge || p.address === me.badge)) : known[0]) ?? null;
if (me?.badge && !self) { me = null; keep(); } /* never resume a signed visit as a different badge with the same name */
if (me) suggestion = "";
if (self && via === who(self.name)) via = "";
go(me ? (me.done ? "finished" : "in") : "ask");
Me.watchBadges(refreshBadges);
import("../kit/passport/pointcast.js").then(m => m.offerPointCast("desk", () => at === "name" ? job : suggestion)).catch(() => { /* optional */ });
if (me) lastName = /^desk \d+$/.test(me.name) ? "" : me.name;
tick();
read();
/* the letters on the board are drawn, so they wait for the font */
document.fonts?.load("700 40px Jost").then(() => document.fonts.load("500 40px Jost")).then(() => { drawn = ""; look(); }).catch(() => {});
setInterval(tick, 250);
setInterval(() => { if (!document.hidden) { read(); look(); } }, 20_000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) { tick(); read(); } });
