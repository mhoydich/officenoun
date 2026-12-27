import { lately, ago } from "./new.mjs";
import { link } from "../../wall/chain.mjs";

const $ = (id) => document.getElementById(id), CDN = "https://assets.objkt.media/file/assets-003/", ART = "../../wall/art/", STEP = 12;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const { people, pieces } = await (await fetch("../walls/art.json")).json();
const up = new Map(); let waiting = [], first = true;

/* one of theirs that we've got, so it's clear who this is */
const ours = (i) => pieces.find((p) => p.who.includes(i) && p.pic);
function card(x) {
  const who = people[x.i], li = el("li", "one"), frame = el("div", "frame"), a = el("a"), cloth = el("button", "cloth"), cap = el("p", "cap"), when = el("span", "", ago(x.at));
  a.href = link(x.c, x.t); a.tabIndex = -1; cloth.type = "button";
  cloth.append(el("b", "", x.name), el("span", "", `by ${who.name}`), el("i", "", "Pull it off")); cloth.setAttribute("aria-label", `Pull the cloth off ${x.name}, by ${who.name}`);
  cloth.addEventListener("click", () => {
    const img = el("img"); img.alt = `${x.name}, by ${who.name}`; img.addEventListener("error", () => img.replaceWith(el("span", "gone", "It isn't dry yet. It's on its own page.")), { once: true });
    img.src = `${CDN}${x.c}/${x.t}/thumb400`; a.append(img); a.tabIndex = 0; a.setAttribute("aria-label", `${img.alt}, on its own page`);
    const go = () => { li.classList.add("off"); setTimeout(() => { cloth.hidden = true; }, 900); a.focus({ preventScroll: true }); };
    if (img.decode) Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 2500))]).then(go); else go();
    cap.replaceChildren(el("b", "", x.name), "by "); const by = el("a", "", who.x ? `@${who.x}` : who.name); by.href = who.x ? `https://x.com/${who.x}` : `https://objkt.com/users/${who.w[0]}`; cap.append(by, ", ", when, ". ", x.play ? "It's made of code. " : "", Object.assign(el("a", "", x.play ? "Open it" : "Its own page"), { href: a.href }), ".");
    const mine = ours(x.i); if (mine) { const w = el("a", "wall"), im = el("img"); w.href = `../walls/#${mine.c}/${mine.t}`; im.src = ART + mine.pic; im.alt = ""; w.append(im, "the one of theirs we have"); cap.append(el("br"), w); }
  }, { once: true });
  cap.append(when); frame.append(a, cloth); li.append(frame, cap); up.set(`${x.c}/${x.t}`, { when, at: x.at });
  return li;
}
function bring() { for (const x of waiting.splice(0, STEP)) $("line").append(card(x)); $("more").hidden = !waiting.length; }
async function look() {
  if (document.hidden) return;
  try {
    const all = await lately(fetch.bind(window), people, 21), fresh = all.filter((x) => !up.has(`${x.c}/${x.t}`) && !waiting.some((w) => w.c === x.c && w.t === x.t));
    if (first) { first = false; waiting = all; bring(); $("say").textContent = all.length ? "When one of them puts something new out, it turns up at the top by itself." : "It's quiet. Nobody's put anything out for a while."; return; }
    for (const x of fresh.filter((x) => x.at > Date.now() - 36e5).reverse()) $("line").prepend(card(x));
  } catch { if (first) $("say").textContent = "We couldn't get through to objkt. We'll try again in a minute."; }
}
$("more").addEventListener("click", bring);
look(); setInterval(look, 75000); setInterval(() => { for (const o of up.values()) o.when.textContent = ago(o.at); }, 30000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) look(); });
