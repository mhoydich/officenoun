/* a small vision board. tap something in the drawer and it goes up. tap it on the board and it comes down */
import { MOST, WISHES, answer, clean, fromLink, own, some, tidy, toLink, wish, words } from "./rules.js";
import { big, label, scene, where } from "./board.js";
import * as s from "./sound.js";
const $ = (id) => document.getElementById(id), view = $("view"), c = view.getContext("2d"), KEEP = "officenoun-vision-board", calm = matchMedia("(prefers-reduced-motion: reduce)").matches, cl = (k) => Math.min(1, Math.max(0, k)), out = (k) => 1 - (1 - cl(k)) ** 3, nap = (ms) => new Promise((ok) => setTimeout(ok, ms));
const OFF = [["craig", "one less thing."], ["watch", "maybe next year."], ["owl", "fair enough."]], pics = new Map();
let list = ["pot"], spots = [], speaker = "mug", line = "i’ll do my best.", hop = 0, gift = false, run = 0, offs = 0, falling = [];
const load = (k) => { if (own(k) || pics.has(k)) return pics.get(k)?.decode?.().catch(() => {}); const i = new Image(); i.src = `art/${k}.webp`; pics.set(k, i); return i.decode().catch(() => {}); };
const keep = () => { if (gift) return; try { localStorage.setItem(KEEP, JSON.stringify(list)); } catch { /* then it lasts as long as the page does */ } };
const paint = () => scene(c, { spots: [...falling, ...spots], z: big(list.length), pics, speaker, line, hop });
const play = (len, fn, me) => new Promise((ok) => { if (calm) { fn(1); paint(); ok(); return; } const t0 = performance.now(), go = (now) => { if (me !== run) { ok(); return; } const q = cl((now - t0) / 1000 / len); fn(q); paint(); q < 1 ? requestAnimationFrame(go) : ok(); }; requestAnimationFrame(go); });
/* what's on the board can be taken down, and what's in the drawer can go up */
function dress() {
  $("pins").replaceChildren(...(gift ? [] : spots.map((p) => { const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", `Take down: ${words(p.k)}`); b.style.cssText = `left:${(p.x - p.w / 2) / 10.8}%;top:${(p.y - p.h / 2) / 13.5}%;width:${p.w / 10.8}%;height:${p.h / 13.5}%`; b.onclick = () => take(p.k); return b; })));
  for (const b of $("drawer").children) b.hidden = list.includes(b.dataset.k); $("full").hidden = list.length < MOST; $("clear").hidden = !list.length; $("out").hidden = !list.length; view.setAttribute("aria-label", label(list));
}
/* slide everything from where it is to where it should be */
async function settle(fresh, me) {
  const was = new Map(spots.map((p) => [p.k, p])), to = where(list); spots = to.map((p) => ({ ...(was.get(p.k) || p), ...(p.k === fresh ? { up: 0, slip: 0 } : {}) })); const from = spots.map((p) => ({ ...p }));
  await play(fresh ? .34 : .3, (q) => { const e = out(q); spots = to.map((p, i) => { const a = from[i]; return { ...p, x: a.x + (p.x - a.x) * e, y: a.y + (p.y - a.y) * e, w: a.w + (p.w - a.w) * e, h: a.h + (p.h - a.h) * e, up: p.k === fresh ? out(q * 1.5) : 1, slip: p.k === fresh ? cl(q * 2 - 1) : 1 }; }); hop = fresh ? Math.round(Math.sin(Math.PI * q) * 5) * 8 : 0; falling = falling.map((p) => ({ ...p, drop: q })).filter(() => q < 1); }, me);
  if (me === run) { spots = to; hop = 0; falling = []; paint(); }
}
async function pin(k) {
  if (list.includes(k)) return; const me = ++run; if (list.length >= MOST) { speaker = "gavel"; line = "that’s nine. it’s a small board."; falling = []; spots = where(list); paint(); $("say").textContent = "It’s full. Tap something on the board to take it down."; return; }
  await load(k); if (me !== run) return; list = [...list, k]; keep(); const a = answer(k); speaker = a.who; line = a.says; const v = wish(k); $("say").textContent = v ? `${v.thing}, painted by ${v.artist}${/^\d{4}$/.test(v.year) ? " in" : /to/.test(v.year) ? " between" : ""} ${v.year.replace(" to ", " and ")}.` : "That’s yours, so you’ll have to do that one yourself."; $("told").textContent = ""; $("linkbox").hidden = true; dress(); s.pin(list.length); navigator.vibrate?.(14); await settle(k, me); if (me === run) dress();
}
async function take(k) { const me = ++run, p = spots.find((q) => q.k === k); if (!p) return; list = list.filter((q) => q !== k); keep(); falling = [{ ...p, drop: 0 }]; spots = spots.filter((q) => q.k !== k); [speaker, line] = OFF[offs++ % OFF.length]; $("say").textContent = list.length ? "It’s back in the drawer." : "Tap something to pin it up."; s.drop(); dress(); await settle(null, me); if (me === run) dress(); }
const thumb = (v, i) => { const b = document.createElement("button"), g = document.createElement("img"), t = document.createElement("span"); b.type = "button"; b.dataset.k = v.id; g.src = `art/${v.id}.webp`; g.width = v.w; g.height = v.h; g.alt = ""; g.loading = i < 6 ? "eager" : "lazy"; t.textContent = v.words; b.append(g, t); b.onclick = () => pin(v.id); return b; };
$("drawer").replaceChildren(...WISHES.map(thumb)); $("who").replaceChildren(...WISHES.map((v) => { const l = document.createElement("li"); l.textContent = `${v.thing}: ${v.artist}, ${v.year}`; return l; }));
$("mine").onsubmit = (e) => { e.preventDefault(); const t = clean($("words").value); if (!t) { $("words").focus(); return; } $("words").value = ""; document.activeElement?.blur(); if (innerWidth < 900) scrollTo(0, 0); pin(`~${t}`); };
$("clear").onclick = async () => { const me = ++run; falling = spots.map((p) => ({ ...p, drop: 0 })); list = []; spots = []; keep(); speaker = "owl"; line = "that’s one way to do it."; $("say").textContent = "Tap something to pin it up."; s.drop(); dress(); scrollTo(0, 0); await settle(null, me); };
$("some").onclick = async () => { list = []; spots = []; falling = []; if (innerWidth < 900) scrollTo(0, 0); const seven = some(), mark = seven.at(-1); await Promise.all(seven.map(load)); for (const k of seven) { const going = pin(k); await nap(calm ? 0 : 230); if (k === mark) await going; } };
const picture = async () => { const o = document.createElement("canvas"); o.width = 1080; o.height = 1350; await Promise.all(list.map(load)); scene(o.getContext("2d"), { spots: where(list), pics, speaker, line, mark: "officenoun.xyz/vision-board" }); return new File([await new Promise((ok) => o.toBlob(ok, "image/jpeg", .92))], "vision-board.jpg", { type: "image/jpeg" }); };
const phone = () => navigator.share && !matchMedia("(pointer: fine)").matches;
$("save").onclick = async () => { const f = await picture(); if (phone() && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === "AbortError") return; } } const a = document.createElement("a"), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); $("told").textContent = "Saved."; };
/* a phone asks who it's for. a laptop copies it */
$("send").onclick = async () => {
  const url = toLink(list), text = "i made a small vision board."; if (phone()) { try { const o = { files: [await picture()], text: `${text} ${url}` }; await navigator.share(navigator.canShare?.(o) ? o : { text, url }); return; } catch (e) { if (e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(`${text} ${url}`); $("told").textContent = "Copied. Paste it wherever they’ll see it."; } catch { $("linkbox").hidden = false; $("url").value = url; $("url").focus(); $("url").select(); }
};
$("sound").onclick = () => { s.sound(!s.on); $("sound").textContent = s.on ? "Turn the sound off" : "Turn the sound on"; if (s.on) s.pin(1); };
function open() { gift = false; list = ["pot"]; try { const l = JSON.parse(localStorage.getItem(KEEP)); if (Array.isArray(l)) list = tidy(l); } catch { /* nobody's been yet */ } const a = answer(list.at(-1) || "~"); speaker = list.length ? a.who : "owl"; line = list.length ? a.says : "it’s a nice board."; $("h").textContent = "A small vision board"; $("say").textContent = "Tap something to pin it up."; document.body.classList.remove("gift"); }
$("make").onclick = async () => { history.replaceState(null, "", location.pathname); open(); await Promise.all(list.map(load)); spots = where(list); dress(); paint(); scrollTo(0, 0); $("drawer").querySelector("button:not([hidden])")?.focus({ preventScroll: true }); };
const got = fromLink(location.hash); if (got.length) { gift = true; list = got; const a = answer(got.at(-1)); speaker = a.who; line = a.says; document.body.classList.add("gift"); $("h").textContent = "Somebody sent you theirs"; $("say").textContent = `There ${got.length === 1 ? "is one thing" : `are ${got.length} things`} on it.`; } else open();
dress(); await Promise.all([document.fonts.load("700 60px Jost"), document.fonts.load("500 24px Jost"), ...list.map(load)]).catch(() => {}); spots = where(list); dress(); paint();
