// /2027/. Keeping who's in the room, and what the build bakes into the page.
//   node scripts/2027.mjs --keep                          reads the room and adds what's new to data/2027.json
//   node scripts/2027.mjs --keep --from room.json [--data y.json]     for tests: reads a file instead
// Safe to run as often as we like.
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { API, ROOM, merge, read } from "../public/2027/rules.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function keep(data, room, world) {
  const had = data.kept || [], good = new Set(read(merge(had, room), Infinity, world).map((p) => p.id));
  /* only what the page needs, and only lines it can read */
  const kept = merge(had, room).filter((m) => good.has(m.id)).map((m) => ({ id: m.id, at: m.at, ...(m.editedAt ? { editedAt: m.editedAt } : {}), from: { name: m.from.name, kind: m.from.kind }, body: m.body }));
  return { data: { ...data, kept }, changed: JSON.stringify(kept) !== JSON.stringify(had), added: kept.filter((m) => !had.some((h) => h.id === m.id)).length };
}

const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const utc = (at) => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "UTC" }).format(new Date(at)).toLowerCase().replace(/,/g, "");
/* the order of it, for anybody without JavaScript */
export const bakedOrder = (world) => world.zones.map((z) => `<li><time datetime="${z.at}">${utc(z.at)} utc</time><span class="places">${escapeHtml(z.places.join(", "))}</span></li>`).join("");
export async function buildSoFar(root, distDir) {
  const file = path.join(distDir, "2027/index.html");
  const world = JSON.parse(await readFile(path.join(root, "public/2027/world.json"), "utf8"));
  await writeFile(file, (await readFile(file, "utf8")).replace("<!--order-->", () => bakedOrder(world)));
  await writeFile(path.join(distDir, "2027/kept.json"), await readFile(path.join(root, "data/2027.json"), "utf8"));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (name) => { const i = process.argv.indexOf(name); return i < 0 ? "" : process.argv[i + 1] || ""; };
  const from = arg("--from"), file = arg("--data") || path.join(ROOT, "data/2027.json");
  if (!process.argv.includes("--keep")) { console.error("usage: node scripts/2027.mjs --keep [--from room.json] [--data 2027.json]"); process.exit(1); }
  let room;
  if (from) room = JSON.parse(await readFile(from, "utf8"));
  else {
    const r = await fetch(`${API}?to=${encodeURIComponent(ROOM)}&since=0`);
    if (!r.ok) throw new Error("the room isn't answering: " + r.status);
    room = await r.json();
  }
  const world = JSON.parse(await readFile(path.join(ROOT, "public/2027/world.json"), "utf8"));
  const k = keep(JSON.parse(await readFile(file, "utf8")), room, world);
  if (k.changed) await writeFile(file, JSON.stringify(k.data, null, 1) + "\n");
  console.log(k.changed ? `kept: ${k.added} new, ${k.data.kept.length} in all.` : "nothing new to keep.");
}
