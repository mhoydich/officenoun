// /explains/: the office's cheat sheets on one wall, each with its words under it.
// To hang another: put public/explains/<slug>.webp (1200x1500) and <slug>-s.webp (600x750) in, then add one entry to data/explains.json.
// An entry with "parts" is a strip: <slug>-1.webp and <slug>-1-s.webp onwards, one for each part.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export function check(data) {
  if (!Array.isArray(data?.sheets) || !data.sheets.length) throw new Error("explains: no sheets");
  const slugs = new Set(), numbers = new Set();
  for (const s of data.sheets) {
    const bad = (why) => { throw new Error(`explains: ${s?.slug}: ${why}`); };
    if (!/^[a-z][a-z-]*$/.test(s.slug ?? "") || slugs.has(s.slug) || ["how", "main", "wall"].includes(s.slug)) bad("needs a slug of its own");
    if (!Number.isInteger(s.no) || numbers.has(s.no)) bad("needs a number of its own");
    slugs.add(s.slug);
    numbers.add(s.no);
    for (const k of ["title", "ask", "text"]) if (typeof s[k] !== "string" || !s[k].trim()) bad(`needs ${k}`);
    if (s.parts !== undefined && !(Array.isArray(s.parts) && s.parts.length && s.parts.every((p) => typeof p === "string" && p.trim()))) bad("parts are lines of words");
  }
  return [...data.sheets].sort((a, b) => a.no - b.no);
}

const esc = (v) => v.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const picture = (file, width, height, alt) =>
  `<a class="sheet" href="${file}.webp"><img src="${file}-s.webp" width="${width}" height="${height}" alt="${esc(alt)}" loading="lazy"></a>`;

function hung(s) {
  const head = `<h2 id="${s.slug}-title"><span>no. ${s.no}</span> ${esc(s.title)}</h2>`;
  if (!s.parts) return `<article id="${s.slug}" class="bay" aria-labelledby="${s.slug}-title">
${picture(s.slug, 600, 750, `cheat sheet no. ${s.no}, ${s.title}. the words are underneath.`)}
<div class="words">${head}<p>${esc(s.text)}</p></div>
</article>`;
  const parts = s.parts.map((words, i) => `<li>${picture(`${s.slug}-${i + 1}`, 480, 600, `${s.title}, picture ${i + 1} of ${s.parts.length}. the words are underneath.`)}<p>${esc(words)}</p></li>`);
  return `<article id="${s.slug}" class="strip" aria-labelledby="${s.slug}-title">
<div class="words">${head}<p>${esc(s.text)}</p></div>
<ol tabindex="0" aria-label="${esc(s.title)}, ${s.parts.length} pictures. scroll sideways.">
${parts.join("\n")}
</ol>
</article>`;
}

export function renderExplains(template, data) {
  const sheets = check(data);
  return template
    .replace("{{ASKS}}", () => sheets.map((s) => `<li><a href="#${s.slug}">${esc(s.ask)}</a></li>`).join("\n"))
    .replace("{{STRIPS}}", () => sheets.filter((s) => s.parts).map(hung).join("\n"))
    .replace("{{WALL}}", () => sheets.filter((s) => !s.parts).map(hung).join("\n"));
}

export async function buildExplains(root, dist) {
  const template = await readFile(path.join(root, "src/explains.template.html"), "utf8");
  const data = JSON.parse(await readFile(path.join(root, "data/explains.json"), "utf8"));
  await mkdir(path.join(dist, "explains"), { recursive: true });
  await writeFile(path.join(dist, "explains/index.html"), renderExplains(template, data));
}
