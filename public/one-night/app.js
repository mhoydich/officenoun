import { SCENES } from "./scene.js";
import { KT, PIECES, FOURTH, LAST, stage, read, tally } from "./rules.js";
const $ = (id) => document.getElementById(id), API = "https://api.tzkt.io/v1/", c = $("street").getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)");
const at = new URLSearchParams(location.search).get("at"), shift = at && !Number.isNaN(Date.parse(at)) ? Date.parse(at) - Date.now() : 0, now = () => new Date(Date.now() + shift);
const LABEL = ["A corner bar on a city street at night. The clock says 11:59 and the sidewalk’s spotless. A Noun with a trash can for a head is standing there with his broom. He says: spotless.", "The same street at midnight, with fireworks, and confetti coming down in heaps. The neon sign over the bar’s come on: it’s him, sweeping, and it says 2027. He says: every year.", "The same street at ten to seven in the morning. There’s one enormous pile of confetti with a broom stuck in the top. He’s on the bench. He says: five more minutes."];
let S = -1, t0 = null, seen = true, last = null; const up = [null, null, null];
const get = async (path) => { const r = await fetch(API + path); if (!r.ok) throw new Error("tzkt " + r.status); return r.json(); };
function paint(T) { SCENES[S].draw(c, T); SCENES[S].words(c, T); }
function turn() { const s = stage(now()); if (s === S) return; S = s; t0 = null; $("street").setAttribute("aria-label", LABEL[s]); if (still.matches) paint(4.4); }
function tick(ms) { if (t0 === null) t0 = ms; if (!still.matches && seen) paint(((ms - t0) / 1000) % SCENES[S].LAST); requestAnimationFrame(tick); }
/** ask the chain which of the three are out, and link the ones that are */
async function look() {
  if (up.every((x) => x !== null)) return;
  try { const all = await get(`tokens?contract=${KT}&metadata.name.as=${encodeURIComponent("One night: ")}*&select=tokenId,metadata.name`); for (const t of all) { const i = PIECES.findIndex((p) => p.name === t["metadata.name"]); if (!/^\d+$/.test(t.tokenId)) continue; if (i >= 0) up[i] = t.tokenId; else if (t["metadata.name"] === FOURTH) last = t.tokenId; } } catch { /* we'll look again in a minute */ }
  PIECES.forEach((p, i) => { const a = $("get-" + p.slug); if (up[i] === null) return; a.href = `https://objkt.com/tokens/${KT}/${up[i]}`; a.hidden = false; $("due-" + p.slug).hidden = true; });
}
$("form").addEventListener("submit", async (e) => {
  e.preventDefault(); const who = read($("who").value), say = (t) => { $("say").textContent = t; }; for (const p of PIECES) $("card-" + p.slug).classList.remove("got");
  if (!who) { say("That doesn’t look like a .tez name or a Tezos address."); $("who").focus(); return; } say("Having a look.");
  try {
    let me = who.address; if (!me) { const [d] = await get(`domains?name=${encodeURIComponent(who.name)}&select=address`); me = d?.address; if (!me) return say(`There’s nobody at ${who.name}.`); }
    await look(); const ids = [...up, last].filter((x) => x !== null), held = [false, false, false]; let four = false;
    if (ids.length) for (const b of await get(`tokens/balances?token.contract=${KT}&token.tokenId.in=${ids.join(",")}&account=${me}&balance.gt=0&select=token.tokenId`)) { const i = up.indexOf(String(b)); if (i >= 0) held[i] = true; else four = true; }
    PIECES.forEach((p, i) => $("card-" + p.slug).classList.toggle("got", held[i])); say(ids.length ? tally(held, up.map((x) => x !== null), +now(), four) : "We couldn’t read the chain just now. Try again in a minute.");
  } catch { say("We couldn’t read the chain just now. Try again in a minute."); }
});
if (+now() >= LAST) $("fourth").textContent = "It’s the same street. We sent it to everybody who got the other three in January.";
new IntersectionObserver((a) => { seen = a[0].isIntersecting; }).observe($("street")); still.addEventListener("change", () => { t0 = null; if (still.matches) paint(4.4); });
await Promise.allSettled([document.fonts.load("700 60px Jost"), document.fonts.load("500 40px Jost")]); turn(); requestAnimationFrame(tick); setInterval(turn, 5000); look(); setInterval(look, 60000); document.documentElement.dataset.ready = "1";
