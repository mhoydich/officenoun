import { scene, object, ready, W, H } from "./draw.js";
import { THINGS, IDEAS, LONG, tidy, find, toHash, fromHash } from "./things.js";
const $ = (id) => document.getElementById(id), view = $("view"), c = view.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const BOX = { what: $("what"), now: $("now"), who: $("who") }; let pic = null, idea = 0, hopT = 0;
/* until somebody writes something, the case has one of the office's guesses in it */
const typed = () => ({ what: tidy(BOX.what.value, LONG.what), now: tidy(BOX.now.value, LONG.now), who: tidy(BOX.who.value, LONG.who) });
const label = () => { const d = typed(), e = d.what ? d : { ...IDEAS[idea], who: d.who }; return pic ? { ...e, pic } : e; };
function show(hop = 0) { const d = label(); scene(c, d, { hop }); const k = d.pic || find(d.what).id; view.setAttribute("aria-label", `A glass case in a museum at night. In it, on a red cushion: ${d.what}. The label says: ${[d.what, d.now, d.who ? "on loan from " + d.who : "on loan"].filter(Boolean).join(". ")}. An owl in square glasses is guarding it.`); for (const b of $("pics").children) b.setAttribute("aria-pressed", String(b.dataset.id === k)); }
/* he's pleased whenever something new goes in */
function pleased() { if (calm) return show(); cancelAnimationFrame(hopT); const t0 = performance.now(), go = (t) => { const k = (t - t0) / 260; show(k < 1 ? Math.round(Math.sin(Math.PI * k) * 2) * 9 : 0); if (k < 1) hopT = requestAnimationFrame(go); }; hopT = requestAnimationFrame(go); }
const tell = (s) => { $("told").textContent = s; };
function begin() { $("gift").hidden = true; $("hi").hidden = false; }
for (const k of Object.keys(BOX)) BOX[k].addEventListener("input", () => { if (k === "what") pic = null; begin(); tell(""); $("linkbox").hidden = true; show(); });
$("form").addEventListener("submit", (e) => e.preventDefault());
$("form").addEventListener("keydown", (e) => { if (e.key !== "Enter") return; e.preventDefault(); const a = Object.values(BOX), i = a.indexOf(e.target); if (i < 2) a[i + 1].focus(); else { e.target.blur(); pleased(); } });
function picture() { const k = document.createElement("canvas"); k.width = W; k.height = H; scene(k.getContext("2d"), label()); return new Promise((ok) => k.toBlob(ok, "image/jpeg", .93)); }
$("save").onclick = async () => { const b = await picture(), f = new File([b], "museum-of-junk.jpg", { type: "image/jpeg" }); pleased(); if (navigator.canShare?.({ files: [f] }) && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === "AbortError") return; } } const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "museum-of-junk.jpg"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); tell("It’s saved. Put the real one back in the drawer."); };
$("send").onclick = async () => { const u = "https://officenoun.xyz/junk/" + toHash(label()); if (navigator.share && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ title: "The museum of junk", url: u }); return; } catch (e) { if (e.name === "AbortError") return; } } try { await navigator.clipboard.writeText(u); tell("The link’s copied."); } catch { $("url").value = u; $("linkbox").hidden = false; $("url").select(); } };
$("idea").onclick = () => { for (const b of Object.values(BOX)) b.value = ""; pic = null; begin(); idea = (idea + 1) % IDEAS.length; tell(""); pleased(); };
function open() { const d = fromHash(location.hash); if (!d) return; BOX.what.value = d.what; BOX.now.value = d.now; BOX.who.value = d.who; pic = d.pic || null; $("gift").textContent = d.who ? `This one’s on loan from ${d.who}. What’s in your drawer?` : "Somebody sent you this to look at. What’s in your drawer?"; $("gift").hidden = false; $("hi").hidden = true; show(); }
for (const t of THINGS) { const b = document.createElement("button"); b.type = "button"; b.dataset.id = t.id; b.setAttribute("aria-label", t.name); b.title = t.name; const k = document.createElement("canvas"); k.width = 160; k.height = 120; b.append(k); b.onclick = () => { pic = t.id; pleased(); }; $("pics").append(b); object(k.getContext("2d"), t.id, 80, 112, 4.4); }
await ready(); show(); open(); addEventListener("hashchange", open);
