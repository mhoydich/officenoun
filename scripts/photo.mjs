// /photo/: the team photo. public/photo/photo.png and photo.json are made elsewhere; everything that counts is read from them here.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { TZ, everybody } from "../public/photo/rules.js";

const esc = (v) => String(v).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export function takenWords(iso) {
  const f = (o) => new Intl.DateTimeFormat("en-US", { timeZone: TZ, ...o }).format(new Date(iso)).toLowerCase().replaceAll("\u202f", " ");
  return `${f({ hour: "numeric", minute: "2-digit" })} on ${f({ month: "long", day: "numeric", year: "numeric" })}`;
}

export function photoPage(template, data, v) {
  const extra = everybody(data).slice(data.people.length);
  const words = {
    COUNT: data.people.length, TAKEN: takenWords(data.taken), NEXT: data.next.n, W: data.w, H: data.h, V: v,
    LIST: data.people.map((p) => `        <li value="${Number(p.n)}"><a href="#${Number(p.n)}">${esc(p.name)}</a></li>`).join("\n"),
    CHAIRS: extra.length ? `<p>also on a chair: ${extra.map((p) => esc(p.name)).join(", ")}.</p>` : "",
  };
  return template.replace(/\{\{([A-Z]+)\}\}/g, (all, key) => (Object.hasOwn(words, key) ? String(words[key]) : all));
}

export async function buildPhoto(root, dist) {
  const json = await readFile(path.join(root, "public/photo/photo.json"), "utf8");
  const png = await readFile(path.join(root, "public/photo/photo.png"));
  const v = createHash("sha256").update(json).update(png).digest("hex").slice(0, 8);
  const dir = path.join(dist, "photo");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "index.html"), photoPage(await readFile(path.join(root, "src/photo.template.html"), "utf8"), JSON.parse(json), v));
}
