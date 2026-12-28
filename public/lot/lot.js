// Draw a building, say what it is, and put it on the street.
import * as B from "./draw.js";
import { board, picture, ready, scene, still } from "./board.js";
import { town } from "./street.js";
const $ = (id) => document.getElementById(id), LOOM = "https://pointcast.xyz/api/loom";
// what you're in the middle of, and what you've already put up. It's only kept in your own browser
const drawer = { get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }, set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* then it isn't kept */ } } };
const mine = (drawer.get("lot-mine") ?? []).filter((b) => b && B.unpack(b.art)), you = { name: "", by: "" };
let street = null, built = [], said = false, looking = false; // looking is when it's somebody else's, or yours is already up

// ---- drawing it ----
const HINTS = { block: "Press, drag and let go. That’s a wall.", pen: "Draw anything you like.", door: "Tap where the door goes.", pane: "Tap where a window goes." };
const hint = (text) => { $("hint").textContent = text; };
const lot = board({ canvas: $("board"), pad: $("pad"), changed(art, steps, where) { $("undo").disabled = !steps; $("clear").disabled = !B.painted(art); if (where) hint(where); if (said) say(""); if (!looking) drawer.set("lot-draft", { art: B.pack(art), name: you.name, by: you.by }); } });
const press = (box, on) => { for (const b of box.children) b.setAttribute("aria-pressed", b === on); };
[...B.PAINTS.keys()].map((n) => (n + 1) % B.PAINTS.length).forEach((n) => {
  const b = document.createElement("button"), [name, color] = B.PAINTS[n];
  b.type = "button"; b.title = B.cap(name); b.setAttribute("aria-label", b.title); if (color) { b.style.background = color; b.style.setProperty("--c", color); } else b.className = "none";
  b.addEventListener("click", () => { lot.tools.paint = n; press($("paints"), b); hint(n ? `${b.title}.` : "Nothing. It rubs things out."); });
  b.setAttribute("aria-pressed", n === lot.tools.paint); $("paints").append(b);
});
const tool = (name) => { lot.tools.tool = name; press($("tools"), $("tools").querySelector(`[data-tool=${name}]`)); hint(HINTS[name]); };
$("tools").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) tool(b.dataset.tool); });
// straight after a drag, some phones don't count a tap as a click. So in here it goes by your finger coming up
let finger = null;
$("kit").addEventListener("pointerdown", (e) => { finger = e.pointerType === "touch" ? { b: e.target.closest("button"), x: e.clientX, y: e.clientY } : null; });
$("kit").addEventListener("pointerup", (e) => { if (finger?.b && !finger.b.disabled && Math.hypot(e.clientX - finger.x, e.clientY - finger.y) < 14) { finger.b.click(); finger.done = e.timeStamp; } });
$("kit").addEventListener("click", (e) => { if (e.isTrusted && finger?.done && e.timeStamp - finger.done < 700) e.stopPropagation(); }, true);
$("both").addEventListener("click", () => { lot.tools.both = !lot.tools.both; $("both").setAttribute("aria-pressed", lot.tools.both); hint(lot.tools.both ? "Whatever you do on one side happens on the other." : HINTS[lot.tools.tool]); lot.ask(); });
$("undo").addEventListener("click", () => lot.undo());
$("clear").addEventListener("click", () => lot.put(B.blank()));
$("start").addEventListener("click", () => { lot.put(B.start()); hint("There’s a wall. It could do with a door."); });
addEventListener("keydown", (e) => { if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === "z" && !lot.out && !/^(input|textarea)$/i.test(e.target.tagName)) { e.preventDefault(); lot.undo(); } });

// ---- saying what it is ----
function say(text) { said = !!text; $("said").textContent = text; $("said").hidden = !text; }
const typed = () => { you.name = B.tidy($("name").value, B.LONG); you.by = B.tidy($("by").value, B.LONG).replace(/^@+/, ""); say(""); drawer.set("lot-draft", { art: B.pack(lot.art), ...you }); };
$("name").addEventListener("input", typed); $("by").addEventListener("input", typed);
let names = [];
$("give").addEventListener("click", () => { if (!names.length) names = B.NAMES.map((n) => [Math.random(), n]).sort((a, b) => a[0] - b[0]).map((n) => n[1]); $("name").value = names.pop(); typed(); });

// ---- standing back ----
const next = () => built.slice(-3).map((b) => ({ picture: picture(b.art), noun: B.who(b.art), name: b.name, tall: B.tall(b.art) }));
function plate(kind, b) {
  const noun = B.cap(B.NOUNS[B.who(b.art)]), who = `${B.lives(b.art)}${b.by ? ` Built by ${b.by}.` : ""}`;
  const [where, whose, wait] = { sent: ["Anybody Street", `${noun} just moved in.`, "Only you can see it for now. Everybody else sees scaffolding until the front desk’s had a look."], up: [`No. ${b.no}`, who, ""], link: ["Somebody sent you this", who, "It came with the link, so the front desk hasn’t looked at it. Draw one of your own and it’ll go up on the street."] }[kind];
  $("where").textContent = where; $("what").textContent = b.name || "It hasn’t got a name"; $("whose").textContent = whose; $("wait").textContent = wait; $("wait").hidden = !wait;
  for (const id of ["tell", "save", "copy"]) $(id).hidden = kind === "link"; $("again").textContent = kind === "sent" ? "Draw another" : "Draw your own"; $("again").classList.toggle("first", kind !== "sent");
  $("tell").href = "https://x.com/intent/post?" + new URLSearchParams({ text: kind === "up" ? `this is ${b.name}, no. ${b.no} on anybody street. ${B.NOUNS[B.who(b.art)]} lives there.` : `i put a building up on anybody street. it’s called ${b.name}, and ${B.NOUNS[B.who(b.art)]} just moved in.`, url: kind === "up" ? B.HERE + "#" + b.no : B.toLink(b) });
  $("make").hidden = true; $("after").hidden = false; $("lead").textContent = kind === "sent" ? "There it is." : "There’s an empty lot next door. Put something on it.";
  Object.assign(you, { name: b.name, by: b.by ?? "", no: kind === "up" ? b.no : null });
}
function back(kind, b) { lot.stand(true, { title: b.name, height: B.tall(b.art) }); plate(kind, b); }
const toTop = () => $("lot").scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
function again() {
  looking = false; $("name").value = you.name = ""; you.no = null; lot.fresh(); lot.stand(false); $("after").hidden = true; $("make").hidden = false; $("lead").textContent = "There’s an empty lot. Put something on it.";
  history.replaceState(null, "", location.pathname + location.search); tool("block"); toTop();
}
$("again").addEventListener("click", again);
$("copy").addEventListener("click", async () => { const url = you.no ? B.HERE + "#" + you.no : B.toLink({ art: lot.art, ...you }); try { await navigator.clipboard.writeText(url); $("copy").textContent = "Copied"; setTimeout(() => { $("copy").textContent = "Copy the link"; }, 2500); } catch { prompt("Here’s the link", url); } });
async function print() {
  await ready; await document.fonts?.load("700 80px Jost").catch(() => {});
  const c = document.createElement("canvas"), p = c.getContext("2d"), art = lot.art; c.width = 1080; c.height = 1350;
  scene(p, 1080, 1350, { x: 18, z: 26, ground: 960 }, [{ at: 0, picture: picture(art), noun: B.who(art) }]);
  const line = (text, y, px, color, weight = 700) => { do p.font = `${weight} ${px}px Jost, Futura, sans-serif`; while (p.measureText(text).width > 960 && (px -= 2) > 20); p.textAlign = "center"; p.fillStyle = color; p.fillText(text, 540, y); };
  line(you.name || "It hasn’t got a name", 1158, 92, "#fff"); line(`${B.lives(art)}${you.by ? ` Built by ${you.by}.` : ""}`, 1222, 38, "#fff", 500); line("officenoun.xyz/lot", 1298, 32, "#ffc110");
  return new Promise((ok) => c.toBlob(ok, "image/png"));
}
$("save").addEventListener("click", async () => {
  const f = new File([await print()], `${(you.name || "building").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "building"}.png`, { type: "image/png" });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch { /* they changed their mind */ } return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
});

// ---- putting it up ----
$("make").addEventListener("submit", async (e) => {
  e.preventDefault(); typed();
  const go = $("go"), bad = B.painted(lot.art) < 24 ? "There’s not much there yet. Put a wall up first." : B.wrong(you.name, you.by);
  if (bad) { say(bad); if (!you.name && B.painted(lot.art) >= 24) $("name").focus(); return; }
  if (go.getAttribute("aria-disabled")) return;
  go.setAttribute("aria-disabled", "true"); go.textContent = "Carrying it over…"; document.activeElement?.blur();
  const b = { art: lot.art.slice(), name: you.name, by: you.by };
  try {
    const res = await fetch(LOOM, { method: "POST", credentials: "omit", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "append", to: B.ROOM, from: { name: "somebody with a building", kind: "human" }, kind: "note", body: B.note(b) }) }), j = await res.json().catch(() => ({}));
    if (!res.ok || !j.ok) throw new Error(res.status === 429 ? "There’s a line. Try again in ten minutes, and your drawing will still be here." : "It didn’t go through. Try once more?");
    mine.push({ id: j.message?.id, name: b.name, by: b.by, art: B.pack(b.art) }); drawer.set("lot-mine", mine.slice(-20)); drawer.set("lot-draft", null);
    history.replaceState(null, "", "#" + B.toLink(b).split("#")[1]); back("sent", b); street?.moveIn(b); toTop();
  } catch (err) { say(err instanceof TypeError ? "We couldn’t reach the street. Try again in a minute, and your drawing will still be here." : err.message); }
  go.removeAttribute("aria-disabled"); go.textContent = "Put it on the street";
});

// ---- opening up ----
const SMALL = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"], many = (n) => SMALL[n] ?? String(n);
// the ones that have come in and nobody's looked at yet. You see scaffolding, not the drawing
async function waiting(known) {
  const stop = new AbortController(), late = setTimeout(() => stop.abort(), 4000);
  try {
    const { messages = [] } = await (await fetch(`${LOOM}?to=${encodeURIComponent(B.ROOM)}`, { credentials: "omit", signal: stop.signal })).json();
    return messages.filter((m) => !known.has(m.id)).map((m) => ({ id: m.id, link: String(m.body).match(/https:\/\/officenoun\.xyz\/lot\/#a=\S+/)?.[0] })).filter((m) => m.link && B.fromLink(m.link));
  } catch { return []; } finally { clearTimeout(late); }
}
function open() { // what's in the address: somebody's drawing, or a place on the street
  const hash = location.hash.slice(1), b = hash.startsWith("a=") ? B.fromLink(hash) : null;
  if (!b) return hash ? street?.go(decodeURIComponent(hash), true) : false;
  const code = B.pack(b.art), there = built.find((x) => x.code === code && x.name === b.name);
  looking = true; lot.put(b.art, false); back(there ? "up" : mine.some((m) => m.art === code) ? "sent" : "link", there ?? b); return true;
}
$("make").hidden = false; tool("block");
const draft = drawer.get("lot-draft");
if (!location.hash.startsWith("#a=") && draft && B.unpack(draft.art)) { lot.put(B.unpack(draft.art), false); $("name").value = you.name = B.tidy(draft.name, B.LONG); $("by").value = you.by = B.tidy(draft.by, B.LONG); if (B.painted(lot.art)) hint("It’s right where you left it."); }
try {
  const { buildings, passed } = await (await fetch("street.json", { cache: "no-cache" })).json(), known = new Set([...buildings.map((b) => b.id), ...passed].filter(Boolean));
  built = buildings.map((b) => ({ ...b, kind: "up", code: b.art, art: B.unpack(b.art) }));
  lot.neighbors(next());
  const left = mine.filter((m) => !known.has(m.id)); if (left.length !== mine.length) { mine.splice(0, mine.length, ...left); drawer.set("lot-mine", mine); }
  if (location.hash.startsWith("#a=")) open();
  const sites = (await waiting(known)).slice(-6).map((m, i) => { const own = mine.find((b) => b.id === m.id); return own ? { ...own, kind: "yours", id: `yours-${i + 1}` } : { kind: "site", id: `going-up-${i + 1}` }; });
  $("street-so-far").hidden = false;
  street = town([...built.map((b) => ({ ...b, id: String(b.no) })), ...sites], { build() { if (!$("after").hidden) again(); else toTop(); } });
  $("count").textContent = `${many(built.length)} buildings so far${sites.length ? `, and ${many(sites.length).toLowerCase()} more going up` : ""}. There’s an empty lot at the end.`;
  if (!location.hash.startsWith("#a=")) open();
} catch { /* the street hasn't loaded, but you can still draw */ }
addEventListener("hashchange", open);
