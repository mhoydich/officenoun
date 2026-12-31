/* give somebody a ten. what you type stays in the link: this page sends nothing anywhere */
import { ACTS, EARLY, play } from "./acts.js"; import { setNouns, make, W, H } from "./street.js"; import { tidy, kind } from "../returns/rules.js";
const $ = (id) => document.getElementById(id), HERE = new URL("./", import.meta.url), FOR = document.body.dataset.for === "you", still = matchMedia("(prefers-reduced-motion:reduce)");
export const MOST = { name: 14, what: 64 };
const NOUNS = 24, IDEAS = ["the soup", "picking up every single time i called", "asking how i was, and waiting for the answer", "a very hard year, done well", "getting everybody there on time", "laughing at the second joke too", "driving all that way", "never once replying all", "the voice note. all nine minutes of it", "knowing when not to say anything", "being the one who brings a chair", "teaching me to parallel park", "still sending postcards", "staying till the end to stack the chairs", "being right, and only saying so once"];
const NO = { email: "That looks like an email address. Could you leave it out?", phone: "That looks like a phone number. Could you leave it out?", secret: "That looks like a secret phrase. Please don’t type that anywhere, here included.", coin: "No coins or wallet addresses, please. It’s only a ten.", link: "No links in the words, please.", other: "The judges won’t hold that one up. Is there another way to say it?" };
const clean = (s, n) => [...tidy(String(s || "").replace(/[\p{Extended_Pictographic}\u200d\ufe0f]/gu, ""))].slice(0, n).join("").trim(), wrong = (t) => { const k = t && kind(t); return k && k !== "handle" ? NO[k] || NO.other : ""; };
const latin = (s) => !/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0590-\u08ff\u0900-\u0dff\u0e00-\u0eff]/.test(s), because = (s) => (latin(s) ? `for ${s.replace(/^for\s+/i, "")}` : s);
const img = (u) => new Promise((y, n) => { const i = new Image(); i.onload = () => y(i); i.onerror = n; i.src = new URL(u, HERE); }), walls = {}, wall = (n) => (walls[n] ??= img(`wall-${n}.png`));

/* ---- the film ---- */
let ten = { name: "you", what: IDEAS[0], who: 0, act: ACTS[0] }, show = null, playing = null; const view = $("film").getContext("2d", { willReadFrequently: true });
const secs = (a) => a.long - EARLY, best = (a) => secs(a) - .5;
async function ready(t = ten) { return play(t.act, await wall(t.act.wall), { name: t.name || "you", what: because(t.what || IDEAS[0]), who: t.who }); }
let turn = 0; async function rest(at = best(ten.act)) { const mine = ++turn, f = await ready(); if (mine !== turn || playing) return; show = f; f(view, at); }
let ac = null; const sounds = {}; const sound = (id) => (sounds[id] ??= fetch(new URL(`${id}.m4a`, HERE)).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }));
const decode = async (ctx, id) => ctx.decodeAudioData((await sound(id)).slice(0));
function stop() { if (!playing) return; cancelAnimationFrame(playing.raf); try { playing.src?.stop(); } catch { /* it had finished */ } playing = null; }
async function run() {
  stop(); turn++; const me = (playing = { raf: 0 }); $("go").textContent = "Stop"; ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume?.().catch(() => {}); const act = ten.act, f = await ready(); let buf = null; try { buf = await decode(ac, act.id); } catch { /* then it's a silent film */ } if (playing !== me) return; show = f;
  let from = 0, clock = () => performance.now() / 1000; if (buf) { const src = (me.src = ac.createBufferSource()); src.buffer = buf; src.connect(ac.destination); await Promise.race([ac.resume().catch(() => {}), new Promise((y) => setTimeout(y, 400))]); if (playing !== me) return; if (ac.state === "running") { from = ac.currentTime + .05; src.start(from, EARLY); clock = () => ac.currentTime; } else from = clock(); } else from = clock();
  let n = -1; const step = () => { if (playing !== me) return; const t = Math.max(0, clock() - from), k = Math.floor(t * 15); if (k !== n) { n = k; f(view, Math.min(k / 15, secs(act) - .07)); } if (t < secs(act)) me.raf = requestAnimationFrame(step); else { playing = null; label("Play it again"); ended(); } }; me.raf = requestAnimationFrame(step);
}
const label = (s) => { $("go").textContent = s; }, press = () => { if (!playing) return run(); stop(); label("Play it"); rest(); }; $("go").addEventListener("click", press); $("film").addEventListener("click", press);
let ended = () => {};

/* ---- keeping it ---- */
const say = (t) => { $("said").textContent = t || ""; }; let maker = null; const opts = { width: 1080, height: 1350, fps: 15 };
async function able() { try { const m = await import("./movie.js"); return (await m.canFilm({ ...opts, sound: null })).ok ? m : null; } catch { return null; } }
async function film(button) {
  if (button.disabled) return; const was = button.textContent, t = { ...ten }; if (playing) { stop(); label("Play it again"); } button.disabled = true; say("");
  try {
    const f = await ready(t), small = make(W, H), sc = small.getContext("2d", { willReadFrequently: true }), bytes = new Uint8Array(await sound(t.act.id)), m = await maker;
    const blob = (await m.film({ ...opts, seconds: secs(t.act), aac: { bytes, from: EARLY }, draw: (c, s) => { f(sc, s); c.imageSmoothingEnabled = false; c.drawImage(small, 0, 0, c.canvas.width, c.canvas.height); }, onProgress: (p) => { button.textContent = `Filming, ${Math.round(p * 100)}%`; } })).blob;
    const file = new File([blob], `a-ten-for-${(t.name || "you").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "you"}.mp4`, { type: "video/mp4" }); button.textContent = was; button.disabled = false; await hand(file, button, was);
  } catch (e) { console.warn(e); say("The video got stuck. The link still works, so you could send that."); button.textContent = was; button.disabled = false; }
}
async function hand(file, button, was) {
  const can = matchMedia("(pointer:coarse)").matches && navigator.canShare?.({ files: [file] }); if (can) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === "AbortError") return; /* it took too long to film, so it needs a fresh tap */ button.textContent = "It’s ready. Tap to send it"; button.onclick = async (ev) => { ev.stopImmediatePropagation(); button.onclick = null; button.textContent = was; try { await navigator.share({ files: [file] }); } catch { /* changed their mind */ } }; return; } }
  const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); say(`Saved. It’s called ${file.name}.`);
}

/* ---- the link ---- */
const pack = (t) => `${new URL("for/", HERE)}#${new URLSearchParams({ n: t.name, w: t.what, how: t.act.id, who: t.who })}`;
function unpack(h) { const q = new URLSearchParams(h.replace(/^#/, "")), name = clean(q.get("n"), MOST.name), what = clean(q.get("w"), MOST.what), act = ACTS.find((a) => a.id === q.get("how")) || ACTS[0], who = Math.min(NOUNS - 1, Math.max(0, parseInt(q.get("who"), 10) || 0)); return !name || !what ? null : { name, what, act, who, bad: !!(wrong(name) || wrong(what)) }; }

async function making() {
  let idea = 0; const name = $("name"), what = $("what"), who = $("who"), how = $("how"), mine = () => { const n = clean(name.value, MOST.name), w = clean(what.value, MOST.what); ten = { ...ten, name: n || "your friend", what: w || IDEAS[idea] }; }; let wait = 0; const soon = () => { stop(); label("Play it"); clearTimeout(wait); wait = setTimeout(() => { mine(); rest(); }, 90); };
  for (let i = 0; i < NOUNS; i++) { const l = document.createElement("label"), r = document.createElement("input"), s = document.createElement("span"); r.type = "radio"; r.name = "who"; r.value = i; r.setAttribute("aria-label", WHO[i]); s.style.backgroundPosition = `${(i + 2) / 25 * 100}% 0`; l.append(r, s); who.append(l); }
  for (const a of ACTS) { const l = document.createElement("label"), r = document.createElement("input"), c = make(W, 120); r.type = "radio"; r.name = "how"; r.value = a.id; l.append(r, c, a.say); how.append(l); wall(a.wall).then((w) => { const big = make(W, H); play(a, w, { name: " ", what: ".", who: ten.who })(big.getContext("2d", { willReadFrequently: true }), { car: 3.4, knight: 2.4, burger: 3, paddle: 2.9, stage: 3.1 }[a.id]); c.getContext("2d").drawImage(big, 0, -142 + (a.id === "paddle" || a.id === "car" ? -6 : 30)); }); }
  const pick = Math.floor(Math.random() * NOUNS), way = ACTS[Math.floor(Math.random() * ACTS.length)]; ten = { ...ten, who: pick, act: way }; who.querySelectorAll("input")[pick].checked = true; how.querySelector(`[value=${way.id}]`).checked = true;
  who.addEventListener("change", (e) => { ten = { ...ten, who: +e.target.value }; soon(); }); how.addEventListener("change", (e) => { ten = { ...ten, act: ACTS.find((a) => a.id === e.target.value) }; sound(ten.act.id).catch(() => { delete sounds[ten.act.id]; }); soon(); });
  name.addEventListener("input", soon); what.addEventListener("input", soon); $("more").addEventListener("click", () => { idea = (idea + 1 + Math.floor(Math.random() * (IDEAS.length - 1))) % IDEAS.length; what.value = IDEAS[idea]; soon(); });
  const right = () => { mine(); if (!clean(name.value, MOST.name)) { say("Who’s it for?"); name.focus(); return false; } if (!clean(what.value, MOST.what)) { say("What did they do?"); what.focus(); return false; } const no = wrong(ten.name) || wrong(ten.what); if (no) { say(no); return false; } say(""); return true; };
  $("send").addEventListener("click", async () => { if (!right()) return; const url = pack(ten); if (matchMedia("(pointer:coarse)").matches && navigator.share) { try { await navigator.share({ text: `${ten.name}, you got a ten.`, url }); return; } catch (e) { if (e.name === "AbortError") return; } } try { await navigator.clipboard.writeText(url); say("The link’s copied. Paste it to them."); } catch { say(url); } });
  $("save").addEventListener("click", () => { if (right()) film($("save")); }); $("form").addEventListener("submit", (e) => { e.preventDefault(); if (right()) { document.activeElement?.blur?.(); $("screen").scrollIntoView({ block: "center", behavior: still.matches ? "auto" : "smooth" }); run(); } });
  mine(); await rest(); maker = able(); if (!(await maker)) $("save").hidden = true;
}
async function given() {
  const t = unpack(location.hash); if (!t || t.bad) { $("t").textContent = "This one’s come loose."; $("lead").textContent = "The name or the words didn’t make it. Ask them to send it again, or give somebody a ten yourself."; $("screen").hidden = $("keep").hidden = $("said").hidden = true; return; }
  ten = t; $("t").textContent = `${t.name}, you got a ten.`; document.title = "You got a ten · Office Noun"; $("lead").textContent = "Somebody wanted you to know. It’s about ten seconds long, and it’s better with the sound on."; sound(t.act.id).catch(() => { delete sounds[t.act.id]; }); $("after").hidden = true; ended = () => { $("after").hidden = false; $("lead").textContent = `It’s ${because(t.what)}.`; }; const f = await ready(); show = f; f(view, .02); if (still.matches) { rest(); ended(); }
  $("keep").addEventListener("click", () => film($("keep"))); maker = able(); if (!(await maker)) $("keep").hidden = true;
}
export const WHO = ["a calculator", "a capybara", "a star", "a chef", "a duck", "a cat", "a dog", "a fox", "a frog", "an owl", "a panda", "a bear", "a rabbit", "an otter", "a flamingo", "a whale", "a dinosaur", "a robot", "a crown", "a heart", "a cake", "a mug", "a rainbow", "a unicorn"];
(async () => { await Promise.all([document.fonts.load("700 20px Jost"), document.fonts.load("500 20px Jost")]).catch(() => {}); setNouns(await img("nouns.png")); await (FOR ? given() : making()); })();
addEventListener("hashchange", () => { if (FOR) location.reload(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && playing) { stop(); label("Play it again"); } });
