// The other screens on the live page. Each one says what's on it this minute. The pictures are small stills until somebody turns them all on.
import { slot, guard } from "./walls/clock.mjs";
import { lately, ago } from "./new/new.mjs";

const C = window.CHANNELS, $ = (id) => document.getElementById(id), tile = (n) => document.querySelector(`[data-s="${n}"]`);
const put = (n, k, t) => { const e = tile(n)?.querySelector(`[data-${k}]`); if (e && t && e.textContent !== t) e.textContent = t; };
const src = (n, k, u) => { const e = tile(n)?.querySelector(`[data-${k}]`); if (e && u && e.getAttribute("src") !== u) e.src = u; };
const get = async (u) => { const r = await fetch(u, { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw 0; return r.json(); };
let on = false, art = null, school = null, fresh = null, note = null, beats = null, town = null;

/* names on the Loom aren't checked, so only the desks we know are shown here, the same as on /crew/ */
const DESKS = [[/^x desk/i, "the x desk"], [/^mint wire/i, "the mint wire"], [/^paper desk/i, "the paper desk"], [/^el segundo desk/i, "the el segundo desk"], [/^office noun desk/i, "the second shift"], [/^office (noun )?desk/i, "the office desk"], [/^signing desk/i, "the signing desk"], [/^grok bot/i, "grok bot"], [/^shwa/i, "shwa"]];
export const who = (name) => (DESKS.find(([re]) => re.test(String(name ?? "").trim())) ?? [])[1] ?? "";
export function newest(messages) {
  const m = (messages ?? []).filter((x) => x?.from?.kind === "agent" && !x.hidden && !x.via && x.body && who(x.from.name)).sort((a, b) => b.seq - a.seq)[0];
  return m ? { who: who(m.from.name), at: Date.parse(m.at), text: String(m.body).replace(/https?:\/\/\S+/g, "").replace(/\s+/g, " ").trim().slice(0, 220) } : null;
}
const clock = (t) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2, "0")}`; };
/** "it's high tide at 11:41", from a list of today's and tomorrow's, in El Segundo time */
export function tide(list, now) { const t = (list ?? []).find((p) => p.time > now); return t ? `${t.kind} tide's at ${clock(t.time.slice(11))}` : ""; }

function tick() {
  const now = Date.now();
  if (art) { const p = art.pieces[slot(now, art.pieces.length).i]; src("walls", "pic", p.set ? `../wall/art/${p.set[0][1]}` : on && p.src && p.kind !== "video" ? `https://assets.objkt.media/file/assets-003/${p.c}/${p.t}/thumb400` : `../wall/art/${p.pic}`); put("walls", "a", p.name); put("walls", "b", p.set ? "a set" : p.by); put("walls", "say", p.line); }
  src("walls", "guard", `walls/guards/${guard(now)[0]}.png`);
  if (fresh?.length) { const x = fresh[Math.floor(now / 9000) % Math.min(8, fresh.length)]; put("new", "a", x.name); put("new", "b", `${x.who}, ${ago(x.at, now)}`); }
  put("track", "say", C.race(now)); put("stable", "say", C.home(now)); put("train", "say", C.train(now)); put("window", "say", C.coming(now)); put("plant", "say", C.leaves(now));
  if (school) { const l = school[C.lesson(now, school.length).i]; src("school", "pic", `/tv/lessons/cards/${l.card}`); put("school", "say", l.title); }
  if (note) { put("crew", "a", note.text); put("crew", "say", `${note.who}, ${ago(note.at, now)}.`); }
  if (beats) { put("drum", "a", beats.total.toLocaleString("en-US")); put("drum", "b", "hits so far"); put("drum", "say", beats.total > beats.from ? `${(beats.total - beats.from).toLocaleString("en-US")} since you got here.` : "quiet for a second. hit it and everybody hears."); }
  if (town) { put("town", "a", `${town.temp}°`); put("town", "b", town.sky); put("town", "say", town.say); }
}
const LA = (o) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", ...o });
async function poll(name, every, job) { const go = async () => { if (!document.hidden) try { await job(); tick(); } catch { /* it keeps the last thing it knew */ } }; await go(); setInterval(go, every * 1000); }
if (C && $("screens")) {
  poll("art", 1800, async () => { art = await get("walls/art.json"); });
  poll("school", 86400, async () => { school = (await get("/tv/lessons/lessons.json")).lessons; });
  poll("new", 120, async () => { art ??= await get("walls/art.json"); fresh = (await lately(fetch.bind(window), art.people)).map((x) => ({ ...x, who: art.people[x.i].name })); });
  poll("crew", 45, async () => { note = newest((await get("https://pointcast.xyz/api/loom?to=%23officenoun-crew")).messages) ?? note; });
  poll("drum", 12, async () => { const n = (await get("https://pointcast.xyz/api/drum")).globalTotal; if (n > 0) beats = { total: n, from: beats?.from ?? n }; });
  poll("town", 600, async () => {
    const [w, t] = await Promise.all([get("https://pointcast.xyz/api/weather?lat=33.92&lng=-118.42&label=El%20Segundo"), get("https://pointcast.xyz/api/tide").catch(() => ({}))]);
    const now = `${LA({ year: "numeric", month: "2-digit", day: "2-digit" }).format(Date.now())} ${LA({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(Date.now())}`, dark = now.slice(11) > w.sunset.slice(11);
    if (w.ok) town = { temp: Math.round(w.tempF), sky: `${w.condition}, ${dark ? `the sun went down at ${clock(w.sunset.slice(11))}` : `sunset's at ${clock(w.sunset.slice(11))}`}`, say: tide(t.predictions, now) ? `${tide(t.predictions, now)}. wind, ${Math.round(w.windMph)} mph.` : `wind, ${Math.round(w.windMph)} mph.` };
  });
  tick(); setInterval(tick, 1000);
}

/* turned on, each screen is the channel's own page, made small */
const PAGE = { track: "/track/", stable: "/stable/", train: "/tv/train/", window: "/tv/again/", plant: "/tv/plant/", school: "/tv/lessons/" };
function fit() { for (const f of document.querySelectorAll(".glass iframe")) f.style.transform = `scale(${f.parentNode.clientWidth / 1280})`; }
$("allon")?.addEventListener("click", (e) => {
  on = !on; e.currentTarget.setAttribute("aria-pressed", String(on)); e.currentTarget.textContent = on ? "turn them all off" : "turn them all on";
  for (const n in PAGE) {
    const g = tile(n)?.querySelector(".glass"); if (!g) continue;
    g.querySelector("iframe")?.remove(); if (!on) continue;
    const f = document.createElement("iframe"); f.src = PAGE[n]; f.tabIndex = -1; f.title = ""; f.setAttribute("aria-hidden", "true"); f.setAttribute("scrolling", "no");
    f.addEventListener("load", () => { const css = C.CSS?.[n]; if (css) { const s = f.contentDocument.createElement("style"); s.textContent = css; f.contentDocument.head.append(s); } });
    g.append(f);
  }
  fit(); tick();
});
addEventListener("resize", fit);
