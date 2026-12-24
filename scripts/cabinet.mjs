// /cabinet/. Once it's open the build takes the "being oiled" off the page and links it from day 9.
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { OPENS } from "../public/cabinet/rules.js";

export function fill(page, now = Date.now()) {
  if (now < OPENS) return page;
  return page.replace('<html lang="en" class="early">', '<html lang="en">').replace('<meta name="robots" content="noindex">\n', "");
}
export function genuary(page, now = Date.now()) {
  if (now < OPENS) return page;
  return page.replace(/(<li><label><input type="checkbox" data-d="9">.*?<\/label>)/, '$1 <a id="day-nine" href="../cabinet/">play the cabinet</a>');
}
export async function buildCabinet(distDir, now = Date.now()) {
  const file = path.join(distDir, "cabinet/index.html"), calendar = path.join(distDir, "genuary/index.html");
  await writeFile(file, fill(await readFile(file, "utf8"), now));
  await writeFile(calendar, genuary(await readFile(calendar, "utf8"), now));
}
