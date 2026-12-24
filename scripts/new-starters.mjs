// /new-starters/. Bakes the twelve badges into the page, so they're there without JavaScript.
import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { unpack } from "../public/pets/pets.js";

export const OPENS = Date.parse("2027-01-01T00:00:00-08:00");
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export function staffData(src) { const w = {}; new Function("window", src)(w); return w.OfficeStaffData; }
const part = (staff, kind, name) => {
  const hit = staff.images[kind].find((x) => x[0].replace(/[-_]/g, " ") === name.replace(/[-_]/g, " "));
  if (!hit) throw new Error(`no ${kind} called ${name}`);
  return hit[1];
};
/* body, head, glasses: the whole 32 by 32 */
export function paths(staff, p, dx = 0) {
  const g = Array.from({ length: 32 }, () => new Array(32).fill(0));
  for (const [kind, name] of [["bodies", p.body], ["heads", p.head], ["glasses", p.glasses]]) unpack(part(staff, kind, name), g);
  const by = {};
  g.forEach((r, y) => { for (let x = 0; x < 32;) { const c = r[x]; let e = x + 1; while (e < 32 && r[e] === c) e++; if (c) by[c] = (by[c] || "") + `M${x + dx} ${y}h${e - x}v1h${x - e}z`; x = e; } });
  return Object.entries(by).map(([c, d]) => `<path fill="#${staff.palette[c]}" d="${d}"/>`).join("");
}
/* two people on one badge stand side by side in the one photo */
export const photo = (staff, p) => `<svg viewBox="0 0 ${p.second ? 64 : 32} 32" preserveAspectRatio="xMidYMax meet" shape-rendering="crispEdges" aria-hidden="true">${paths(staff, p)}${p.second ? paths(staff, p.second, 32) : ""}</svg>`;

export function badges(data, staff) {
  return data.people.map((p, i) => {
    const link = `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.verb)} it<span class="sr">: ${esc(p.name)}, on wikipedia, opens in a new tab</span></a>`;
    return `<li class="badge" style="--c:${esc(p.color)}">
<svg class="lanyard" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path d="M18 0L49 40M82 0L51 40"/></svg><i class="clip" aria-hidden="true"></i>
<div class="faces">
<div class="front"><i class="slot" aria-hidden="true"></i><div class="photo">${photo(staff, p)}</div><h2>${esc(p.name)}</h2><p class="job">${esc(p.job)}</p><p class="what">${esc(p.what)}, ${data.year}</p>
<button type="button" class="turn" aria-expanded="false"><span class="sr">turn over ${esc(p.name)}</span></button></div>
<div class="back" id="back-${i + 1}"><i class="slot" aria-hidden="true"></i><p class="who" aria-hidden="true">${esc(p.name)}</p><p class="go">${link}</p><p class="where">on wikipedia</p><button type="button" class="over">turn it back</button></div>
</div>
</li>`;
  }).join("\n");
}
/* the film goes in only when it's there */
export const film = (dir) => !existsSync(path.join(dir, "film.mp4")) ? "" :
  `<div class="film"><video id="film" src="film.mp4"${existsSync(path.join(dir, "film.jpg")) ? ' poster="film.jpg"' : ""} width="1080" height="1350" muted playsinline preload="none" controls aria-label="a film. twelve people walk in, have their photo taken and are told what they do."></video><button type="button" id="sound" hidden>sound on</button></div>`;

export function fill(page, data, staff, reel = "", now = Date.now()) {
  let html = page.replace("<!--film-->", () => reel).replace("<!--badges-->", () => badges(data, staff));
  if (now >= OPENS) html = html.replace('<html lang="en" class="early">', '<html lang="en">').replace('<meta name="robots" content="noindex">\n', "");
  return html;
}

export async function buildNewStarters(root, distDir, now = Date.now()) {
  const file = path.join(distDir, "new-starters/index.html");
  const data = JSON.parse(await readFile(path.join(root, "data/starters.json"), "utf8"));
  const staff = staffData(await readFile(path.join(root, "public/billion/data.js"), "utf8"));
  await writeFile(file, fill(await readFile(file, "utf8"), data, staff, film(path.join(distDir, "new-starters")), now));
}
