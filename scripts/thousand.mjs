// /thousand/: what happens to coins made on pump.fun, counted. The words are in src/thousand.template.html;
// what our own three ads did is in data/thousand.json, so those numbers are kept in one place.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const esc = (v) => String(v).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export function check(data) {
  if (!Array.isArray(data?.ours) || !data.ours.length) throw new Error("thousand: no ads of ours");
  for (const o of data.ours) for (const k of ["what", "paid", "did"]) if (typeof o[k] !== "string" || !o[k].trim()) throw new Error(`thousand: ${o.what}: needs ${k}`);
  if (!Array.isArray(data.graduates) || data.graduates.length !== 17 || new Set(data.graduates).size !== 17) throw new Error("thousand: seventeen graduates, all different");
  return data;
}

export function renderThousand(template, data) {
  check(data);
  return template
    .replace("{{CAPS}}", () => data.graduates.map((n) => `<i style="--x:${n % 40};--y:${Math.floor(n / 40)}"></i>`).join(""))
    .replace("{{OURS}}", () => data.ours.map((o) => `<tr><th scope="row">${esc(o.what)}</th><td>${esc(o.paid)}</td><td>${esc(o.did)}</td></tr>`).join("\n"));
}

export async function buildThousand(root, dist) {
  const template = await readFile(path.join(root, "src/thousand.template.html"), "utf8");
  const data = JSON.parse(await readFile(path.join(root, "data/thousand.json"), "utf8"));
  await mkdir(path.join(dist, "thousand"), { recursive: true });
  await writeFile(path.join(dist, "thousand/index.html"), renderThousand(template, data));
}
