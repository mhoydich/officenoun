/* tap something and it says what it's been waiting to say */
import { ANSWERS, ASK, H, N, SITE, THINGS, W, clean, fromHash, tell, thing, three, toLink, whose } from "./rules.js";
import { person, sheet } from "./scene.js";
import * as s from "./sound.js";
const $ = (id) => document.getElementById(id), taps = [], heard = new Set(), pics = new Map(), room = $("room"), box = $("bubble"), X = { mug: 112, pencil: 318, owl: 530, craig: 748, couch: 962 };
const pc = (a, b) => `${(a / b * 100).toFixed(3)}%`;
for (const t of THINGS) {
  const b = document.createElement("button"), i = document.createElement("img"); b.type = "button"; b.dataset.id = t.id; b.setAttribute("aria-label", t.name); b.style.cssText = `left:${pc(t.x - t.w / 2, W)};top:${pc(t.top, H)};width:${pc(t.w, W)};height:${pc(t.h, H)}`; i.src = `art/${t.id}.webp`; i.alt = ""; i.width = t.pw; i.height = t.ph; i.decoding = "async"; pics.set(t.id, i); b.append(i); b.onclick = () => talk(t, b); room.insertBefore(b, box);
}
/* the box goes over whatever's talking, or under it if it's up on the wall, and never off the edge */
function place(t) {
  const R = room.clientWidth, k = R / W, under = t.side === "under"; box.classList.toggle("under", under); box.style.left = "0"; box.style.top = "0"; snug(box); const w = box.offsetWidth, h = box.offsetHeight, x = t.x * k, a = Math.max(8, Math.min(R - 8 - w, x - w / 2)), y = under ? t.foot * k + 14 : Math.max(6, t.top * k - h - 14); box.style.left = `${a}px`; box.style.top = `${y}px`; box.style.setProperty("--px", `${Math.max(20, Math.min(w - 20, x - a - 4))}px`);
}
/* only as wide as the words in it */
function snug(e) { e.style.width = ""; const r = document.createRange(); r.selectNodeContents(e); const c = getComputedStyle(e); e.style.width = `${Math.ceil(r.getBoundingClientRect().width + parseFloat(c.paddingLeft) + parseFloat(c.paddingRight) + 8.5)}px`; }
let now = null;
function talk(t, b) {
  now = t; taps.push(t.id); heard.add(t.id); box.classList.remove("in"); b.classList.remove("on"); box.textContent = t.line; box.hidden = false; place(t); void box.offsetWidth; box.classList.add("in"); b.classList.add("on"); for (const o of room.querySelectorAll(".on")) if (o !== b) o.classList.remove("on"); s.talk(t.id); navigator.vibrate?.(12);
  $("by").textContent = `${t.name}. Painted by ${t.artist}, ${t.year}.`; $("count").textContent = heard.size === N ? "That’s everybody. They’re glad you’re back." : `${heard.size} of ${N} have told you.`;
}
addEventListener("resize", () => { if (now && !box.hidden) place(now); ask(...last); });
/* and the five of them, who've been practicing */
let last = ASK;
function five(up) { const c = $("five").getContext("2d"); c.clearRect(0, 0, 1080, 236); for (const k of Object.keys(X)) person(c, k, X[k], 218 - (k === up ? 18 : 0), 6, X[k] > 540); }
function ask(who, text) { last = [who, text]; const q = $("q"), e = document.createElement("span"); e.textContent = text; q.replaceChildren(e); const R = q.clientWidth, x = X[who] / 1080 * R, w = e.offsetWidth, a = Math.max(8 + w / 2, Math.min(R - 8 - w / 2, x)); e.style.left = `${a}px`; e.style.setProperty("--px", `${Math.max(18, Math.min(w - 18, x - a + w / 2 - 4))}px`); five(who); }
for (const [say, who, back] of ANSWERS) { const b = document.createElement("button"); b.type = "button"; b.textContent = say; b.onclick = () => { ask(who, back); s.good(); setTimeout(() => five(null), 260); }; $("answers").append(b); }
/* a link can have somebody's name on it */
function named() { const n = fromHash(location.hash); $("whose").textContent = `${whose(n)},`; }
named(); addEventListener("hashchange", named);
const phone = () => navigator.share && !matchMedia("(pointer: fine)").matches, file = async () => new File([await new Promise((ok) => $("sheet").toBlob(ok, "image/jpeg", .92))], "your-desk.jpg", { type: "image/jpeg" });
async function draw(name) { await Promise.all([...pics.values()].map((i) => i.decode().catch(() => {}))); sheet($("sheet").getContext("2d"), pics, name, taps); $("sheet").setAttribute("aria-label", `${whose(name)}, while you were away. ${three(taps).map((id) => `${thing(id).name} ${id === "pens" ? "say" : "says"} “${thing(id).line}”`).join(" ")}`); $("sheet").hidden = false; $("save").hidden = false; }
$("form").onsubmit = async (e) => {
  e.preventDefault(); const name = clean($("name").value), url = toLink(name), text = tell(name); $("name").blur(); await draw(name);
  if (phone()) { try { const o = { files: [await file()], text: `${text} ${url}` }; await navigator.share(navigator.canShare?.(o) ? o : { text, url }); return; } catch (x) { if (x.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(`${text} ${url}`); $("told").textContent = name ? `Copied. Paste it wherever ${name} will see it.` : "Copied. Paste it wherever they’ll see it."; } catch { $("linkbox").hidden = false; $("url").value = url; $("url").focus(); $("url").select(); }
};
$("save").onclick = async () => { const f = await file(); if (phone() && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === "AbortError") return; } } const a = document.createElement("a"), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); $("told").textContent = "Saved."; };
$("sound").onclick = () => { s.sound(!s.on); $("sound").textContent = s.on ? "Turn the sound off" : "Turn the sound on"; if (s.on) s.good(); };
ask(...ASK); await Promise.all([document.fonts.load("700 60px Jost"), document.fonts.load("500 24px Jost")]).catch(() => {}); ask(...last); if (now) place(now);
