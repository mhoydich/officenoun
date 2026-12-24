/* the page: three boxes, two buttons, and the card. nothing goes anywhere. */
import { MOODS, choices, note, thing, zhThing } from "./words.js";
import { draw, ready } from "./card.js";

const $ = (id) => document.getElementById(id);
const SAYS = {
  en: { other: "中文", title: "thank-you notes.", to: "who's it to?", gift: "what did they give you?", from: "who's it from?", another: "say it another way", send: "send it", stays: "nothing you write leaves your phone.", saved: "saved. send it from your pictures.", card: "a card: ", example: "scarf" },
  zh: { other: "english", title: "谢谢你。", to: "写给谁？", gift: "他们送了你什么？", from: "谁写的？", another: "换一句", send: "寄出去", stays: "你写的东西不会离开你的手机。", saved: "存好了。从相册里寄出去。", card: "卡片：", example: "围巾" }
};
const KEY = "officenoun.thanks.lang";
const stored = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
let lang = stored() || (/^zh/i.test(navigator.languages?.[0] || navigator.language || "") ? "zh" : "en");
/* the line is remembered by which one it is, so typing doesn't move it. the card arrives with a scarf on it */
let mood = 0, line = lang === "zh" ? 2 : 3, typed = false, chosen = false, now, waiting = 0, picture = null, later;

const canvas = $("card");
const list = () => { const gift = typed ? $("gift").value : SAYS[lang].example; return choices(MOODS[mood], lang, !!(lang === "zh" ? zhThing(gift) : thing(gift).text)); };
const at = (l) => Math.max(0, l.findIndex((x) => x.i === line));
const words = () => note({ to: $("to").value, from: $("from").value, gift: typed ? $("gift").value : SAYS[lang].example, mood: MOODS[mood], lang, turn: at(list()) });

/* the picture to send is made just after the typing stops, so the share sheet can open the moment it's asked */
const blob = () => new Promise((done) => canvas.toBlob(done, "image/png"));
function paint() {
  waiting = 0; if (!window.OfficeStaffData) return;
  now = words(); draw(canvas, now, window.OfficeStaffData);
  canvas.setAttribute("aria-label", SAYS[lang].card + [now.dear, now.text, now.sign].filter(Boolean).join(" "));
  picture = null; clearTimeout(later); later = setTimeout(async () => { picture = await blob(); }, 250);
}
const soon = () => { if (!waiting) waiting = requestAnimationFrame(paint); };
const tell = (text, seen = false) => { $("told").className = seen ? "told" : "told quiet"; $("told").textContent = text; };
function turned() {
  paint(); canvas.classList.remove("turn"); void canvas.offsetWidth; canvas.classList.add("turn");
  tell(now.text);
}

function speak() {
  const s = SAYS[lang];
  document.documentElement.lang = lang === "zh" ? "zh-Hans" : "en";
  $("lang").textContent = s.other; $("lang").lang = lang === "zh" ? "en" : "zh-Hans";
  $("title").textContent = s.title;
  for (const k of ["to", "gift", "from"]) { $(k).placeholder = s[k]; $("l-" + k).textContent = s[k]; }
  $("another").textContent = s.another; $("send").textContent = s.send; $("stays").textContent = s.stays;
  /* no moods in chinese */
  $("mood").parentNode.hidden = $("more").hidden = lang === "zh";
  tell("");
}

$("f").addEventListener("submit", (e) => e.preventDefault());
$("f").addEventListener("input", (e) => { /* their own thing gets the line about the shop, unless they've already picked one */
  if (e.target.id === "gift" && !typed) { typed = true; if (!chosen) { mood = MOODS.indexOf("warm"); line = lang === "zh" ? 6 : 0; } }
  tell(""); soon(); });
$("another").addEventListener("click", () => { chosen = true; const l = list(); line = l[(at(l) + 1) % l.length].i; turned(); });
$("mood").addEventListener("click", () => { chosen = true; mood = (mood + 1) % MOODS.length; line = list()[0].i; turned(); });
$("lang").addEventListener("click", () => {
  lang = lang === "zh" ? "en" : "zh"; try { localStorage.setItem(KEY, lang); } catch {}
  chosen = typed; mood = typed ? MOODS.indexOf("warm") : 0; line = typed ? (lang === "zh" ? 6 : 0) : lang === "zh" ? 2 : 3; speak(); paint();
});
function save(file) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  tell(SAYS[lang].saved, true);
}
$("send").addEventListener("click", async () => {
  if (!window.OfficeStaffData) return;
  if (waiting) { cancelAnimationFrame(waiting); paint(); }
  const file = new File([picture || await blob()], "thank-you.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e && e.name === "AbortError") return; }
  }
  save(file);
});

speak(); $("lang").hidden = false;
const start = async () => { await ready(words()); paint(); };
if (window.OfficeStaffData) start(); else window.addEventListener("load", start);
