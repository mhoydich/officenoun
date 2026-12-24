// /returns/. Closing time, and what the build bakes into the page.
//   node scripts/returns.mjs --close 2026-12-26              reads the room and adds the day to data/returns.json
//   node scripts/returns.mjs --close 2026-12-26 --from x.json [--data y.json]    for tests: reads a file instead
//   node scripts/returns.mjs --keep                          reads the room and saves what's new to data/returns.json, so nobody's lost when it fills up
// Safe to run twice: a day that's already written stays as it was.
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { API, ROOM, OPENS, circles, merge, swapped, pools, nounFor } from "../public/returns/rules.js";
import { STAFF, CLERK, everybody } from "../public/returns/staff.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/* 6pm Pacific on that day */
export function closing(day) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day))) throw new Error("a day looks like 2026-12-26");
  for (const off of ["-08:00", "-07:00"]) {
    const t = Date.parse(`${day}T18:00:00${off}`);
    if (new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "America/Los_Angeles" }).format(t) === "18") return t;
  }
  throw new Error("no 6pm on " + day);
}
export function close(data, day, visitors, pool) {
  const at = closing(day);
  if (data.days.some((d) => d.day === day)) return { data, added: false };
  if (at < OPENS) throw new Error("the desk wasn't open yet");
  if (data.days.some((d) => d.day > day)) throw new Error("a later day is already closed");
  const gone = swapped(data.days), here = visitors.filter((v) => !gone.has(v.id) && v.at <= at), list = everybody(here), by = new Map(list.map((r) => [r.id, r]));
  const done = circles(list).circles.map((c) => c.map((id, i) => {
    const r = by.get(id);
    return { id, name: r.name, thing: r.thing, gets: by.get(c[(i + 1) % c.length]).thing, noun: r.noun || nounFor(pool, id) };
  }));
  return { data: { ...data, days: [...data.days, { day, at: new Date(at).toISOString(), circles: done, handedIn: here.length, circlesOf: done.map((c) => c.length) }] }, added: true };
}
/* `room` is the loom's answer, or for tests a plain list of returns */
export function keep(data, room) {
  const had = data.kept || [], listed = Array.isArray(room) ? room.map((v) => ({ ...v, at: typeof v.at === "number" ? v.at : Date.parse(v.at) })) : null;
  const kept = listed ? [...new Map([...had, ...listed].map((v) => [v.id, v])).values()].sort((a, b) => a.at - b.at) : merge(had, room);
  return { data: { ...data, kept }, changed: JSON.stringify(kept) !== JSON.stringify(had), added: kept.filter((v) => !had.some((h) => h.id === v.id)).length };
}
export async function officialPools(root = ROOT) {
  const w = {}; new Function("window", await readFile(path.join(root, "public/billion/data.js"), "utf8"))(w);
  return pools(w.OfficeStaffData);
}

const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
/* our own things, for anybody without JavaScript */
export const baked = () => STAFF.map((s) => `<li class="baked"><div class="cell"><span class="tag"><span class="what">${escapeHtml(s.thing)}</span><span class="who">${escapeHtml(s.name)}</span></span></div></li>`).join("");
/* past swaps in words, and the Noun behind the counter */
export const bakedDays = (days) => days.slice().reverse().filter((d) => d.circles.length).map((d) => `<h3>swapped on ${escapeHtml(d.day)}</h3><ul>${d.circles.map((c) => `<li>${c.map((x) => `${escapeHtml(x.name)} got ${escapeHtml(x.gets.replace(/[.!?]+$/, ""))}.`).join(" ")}</li>`).join("")}</ul>`).join("");
export async function buildReturns(root, distDir) {
  const file = path.join(distDir, "returns/index.html");
  const html = await readFile(file, "utf8");
  const json = await readFile(path.join(root, "data/returns.json"), "utf8"), w = {};
  new Function("window", await readFile(path.join(root, "public/billion/data.js"), "utf8"))(w);
  globalThis.window = w;
  const { nounSvg } = await import("../public/returns/art.js"), clerk = nounSvg(CLERK);
  delete globalThis.window;
  await writeFile(file, html.replace("<!--shelf-->", () => baked()).replace("<!--days-->", () => bakedDays(JSON.parse(json).days)).replace("<!--clerk-->", () => clerk));
  await writeFile(path.join(distDir, "returns/returns.json"), json);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (name) => { const i = process.argv.indexOf(name); return i < 0 ? "" : process.argv[i + 1] || ""; };
  const day = arg("--close"), keeping = process.argv.includes("--keep"), from = arg("--from"), file = arg("--data") || path.join(ROOT, "data/returns.json");
  if (!day && !keeping) { console.error("usage: node scripts/returns.mjs --keep | --close 2026-12-26  [--from room.json] [--data returns.json]"); process.exit(1); }
  if (day && !from && Date.now() < closing(day)) { console.error("it isn't 6pm on " + day + " yet."); process.exit(1); }
  let room;
  if (from) room = JSON.parse(await readFile(from, "utf8"));
  else {
    const r = await fetch(`${API}?to=${encodeURIComponent(ROOM)}&since=0`);
    if (!r.ok) throw new Error("the room isn't answering: " + r.status);
    room = await r.json();
  }
  const kept = keep(JSON.parse(await readFile(file, "utf8")), room), write = (d) => writeFile(file, JSON.stringify(d, null, 1) + "\n");
  if (!day) {
    if (kept.changed) await write(kept.data);
    console.log(kept.changed ? `kept: ${kept.added} new, ${kept.data.kept.length} in all.` : "nothing new to keep.");
  } else {
    const { data, added } = close(kept.data, day, kept.data.kept, await officialPools());
    if (added || kept.changed) await write(data);
    const d = data.days.find((x) => x.day === day);
    console.log(added ? `closed ${day}: ${d.circles.length} circles.` : `${day} was already closed. ${kept.changed ? "the circles are as they were." : "nothing changed."}`);
  }
}
