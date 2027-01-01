/* a sign in a kitchen. you tear one off, and craig's got something to say about it */
import { MORE, N, SHEETS, after, fromLink, text, toLink, up } from "./items.js";
import { kitchen, says, sign, slip, who } from "./sign.js";
import * as s from "./sound.js";
const $ = (id) => document.getElementById(id), view = $("view"), c = view.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, cl = (k) => Math.min(1, Math.max(0, k)), out = (k) => 1 - (1 - cl(k)) ** 3;
const CRAIG = { body: "red", head: "stapler", glasses: "square blue" }, X = 90, Y = 44, W = 900, H = 330, FLOOR = 1124, FEET = 1204, AT = 850;
let sheet = 0, tabs = [], had = 0, item = null, line = "", hop = 0, drop = 1, gift = false, run = 0;
const fresh = () => { tabs = SHEETS[sheet % SHEETS.length].map((i) => ({ item: i, words: i.words, pull: 0, gone: false, taped: false })); had = 0; };
function paint() {
  if (gift) { present(c, item); return; } kitchen(c, 1080, 1240, FLOOR); c.save(); c.beginPath(); c.rect(0, 0, 1080, FLOOR); c.clip(); c.translate(0, (1 - out(drop)) * -900); sign(c, { x: X, y: Y, w: W, h: H, tabs, z: 138 }); c.restore();
  who(c, CRAIG, AT, FEET, { S: 7, flip: true, hop }); if (line) says(c, line, AT, FEET - 232 - hop, { z: 58 });
}
/* one tab, over his head, with the small print on the floor */
function present(k, i) { const h = 1080; kitchen(k, 1080, h, 812); who(k, CRAIG, 540, 900, { S: 11 }); k.save(); k.translate(540, 380); k.rotate(-.02); slip(k, i.words, { w: 260, len: 900, seed: 3, z: 104 }); k.restore(); k.textAlign = "center"; k.textBaseline = "alphabetic"; k.fillStyle = "#13204d"; let z = 46; while (z > 28 && (k.font = `500 ${z}px Jost`, k.measureText(i.small).width > 1000)) z -= 2; k.font = `500 ${z}px Jost`; k.fillText(i.small, 540, 990); k.font = "700 44px Jost"; k.fillStyle = "#13204d"; k.fillText("take what you need", 540, 150); k.font = "500 24px Jost"; k.textAlign = "right"; k.fillStyle = "#7a6122"; k.fillText("officenoun.xyz/take-one", 1060, 1062); }
const play = (len, fn) => new Promise((ok) => { if (calm) { fn(1); paint(); ok(); return; } const t0 = performance.now(), go = (now) => { const q = cl((now - t0) / 1000 / len); fn(q); paint(); q < 1 ? requestAnimationFrame(go) : ok(); }; requestAnimationFrame(go); });
const buttons = () => $("tabs").replaceChildren(...tabs.map((t, i) => { const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", t.item.name); b.style.left = `${(X + i * W / N) / 1080 * 100}%`; b.hidden = t.gone || gift; b.onclick = () => take(i); return b; }));
const shown = (i, small) => { $("h").textContent = `${up(i.name)}.`; $("say").textContent = small || i.small; };
async function take(i) {
  const t = tabs[i], me = ++run; if (!t || t.gone || drop < 1) return; $("tabs").children[i].hidden = true; s.rip(i); navigator.vibrate?.(18); for (const o of tabs) if (!o.gone) o.pull = 0; line = ""; await play(.16, (q) => { t.pull = q; }); t.gone = true; t.pull = 0; t.taped = false; had++; item = t.item; line = after(had, item); shown(item); $("told").textContent = ""; $("linkbox").hidden = true; $("got").hidden = false; $("back").hidden = had >= N;
  await play(.3, (q) => { hop = Math.round(Math.sin(Math.PI * q) * 5) * 7; }); hop = 0; paint(); if (had < N) return;
  /* that's all of them, so he puts another one up */ await new Promise((ok) => setTimeout(ok, 1700)); if (me !== run) return; sheet++; fresh(); drop = 0; line = MORE[(sheet - 1) % MORE.length]; await play(.4, (q) => { drop = q; }); drop = 1; s.staple(); paint(); buttons();
}
$("back").onclick = () => { const i = tabs.findIndex((t) => t.item === item); if (i < 0 || !tabs[i].gone) return; run++; tabs[i].gone = false; tabs[i].taped = true; had--; s.back(); line = "thanks. somebody’ll need it."; item = null; $("got").hidden = true; $("h").textContent = "Take what you need"; $("say").textContent = "It’s back up, with a bit of tape."; $("told").textContent = ""; paint(); buttons(); $("tabs").children[i].focus({ preventScroll: true }); };
function open() { gift = false; item = null; view.height = 1240; line = ""; fresh(); paint(); buttons(); $("gift").hidden = true; $("h").textContent = "Take what you need"; $("say").textContent = "Tear one off. They’re free."; view.setAttribute("aria-label", "A kitchen wall with a sign on it that says take what you need. It has six tabs along the bottom. A stapler in glasses is standing under it."); }
const picture = async (i) => { const o = document.createElement("canvas"); o.width = o.height = 1080; present(o.getContext("2d"), i); return new File([await new Promise((ok) => o.toBlob(ok, "image/png"))], "take-what-you-need.png", { type: "image/png" }); };
/* a phone asks who it's for. a laptop copies it */
$("send").onclick = async () => {
  const i = item, url = toLink(i), words = text(i); if (navigator.share && !matchMedia("(pointer: fine)").matches) { try { const o = { files: [await picture(i)], text: `${words} ${url}` }; await navigator.share(navigator.canShare?.(o) ? o : { text: words, url }); return; } catch (e) { if (e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(`${words} ${url}`); $("told").textContent = "Copied. Paste it wherever they’ll see it."; } catch { $("linkbox").hidden = false; $("url").value = url; $("url").focus(); $("url").select(); }
};
const save = async () => { const a = document.createElement("a"), u = URL.createObjectURL(await picture(item)); a.href = u; a.download = "take-what-you-need.png"; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); $("told").textContent = "Saved."; };
$("save").onclick = save; $("keep").onclick = save; $("mine").onclick = () => { history.replaceState(null, "", location.pathname); open(); scrollTo(0, 0); $("tabs").firstElementChild.focus({ preventScroll: true }); };
$("sound").onclick = () => { s.sound(!s.on); $("sound").textContent = s.on ? "Turn the sound off" : "Turn the sound on"; if (s.on) s.staple(); };
await Promise.all([document.fonts.load("700 60px Jost"), document.fonts.load("500 24px Jost")]).catch(() => {});
const got = fromLink(location.hash); if (got) { gift = true; item = got; view.height = 1080; paint(); shown(got, `Somebody tore this off a sign for you. ${got.small}`); $("gift").hidden = false; view.setAttribute("aria-label", `A stapler in glasses, holding up a strip of paper that says ${got.name}.`); } else open();
