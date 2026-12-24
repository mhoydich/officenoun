// /stitch/. The build bakes one finished pattern into the page, so it prints with no script at all.
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { runInNewContext } from "node:vm";
import { FIRST, pattern } from "../public/stitch/pattern.js";
import { slots } from "../public/stitch/render.js";

export async function staffFrom(file) {
  const window = {};
  runInNewContext(await readFile(file, "utf8"), { window });
  return window.OfficeStaffData;
}
export function fill(page, staff) {
  const s = slots(pattern(staff, FIRST));
  return page.replace(/<!--(\w+)-->/g, (all, id) => (id in s ? s[id] : all));
}
export async function buildStitch(distDir) {
  const file = path.join(distDir, "stitch/index.html");
  await writeFile(file, fill(await readFile(file, "utf8"), await staffFrom(path.join(distDir, "billion/data.js"))));
}
