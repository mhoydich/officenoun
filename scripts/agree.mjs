// /agree/. The build bakes in the first forty clauses, for anybody without script, and opens it on the 12th.
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { OPENS, BAKED } from "../public/agree/rules.js";
import { item } from "../public/agree/render.js";

export function fill(page, now = Date.now()) {
  let html = page.replace("<!--clauses-->", () => Array.from({ length: BAKED }, (_, i) => item(i + 1)).join("\n"));
  if (now >= OPENS) html = html.replace('<html lang="en" class="early">', '<html lang="en">').replace('<meta name="robots" content="noindex">\n', "");
  return html;
}
export function genuary(page, now = Date.now()) {
  if (now < OPENS) return page;
  return page.replace(/(<li><label><input type="checkbox" data-d="12">.*?<\/label>)/, '$1 <a id="day-twelve" href="../agree/">read the terms</a>');
}
export async function buildAgree(distDir, now = Date.now()) {
  const file = path.join(distDir, "agree/index.html"), calendar = path.join(distDir, "genuary/index.html");
  await writeFile(file, fill(await readFile(file, "utf8"), now));
  await writeFile(calendar, genuary(await readFile(calendar, "utf8"), now));
}
