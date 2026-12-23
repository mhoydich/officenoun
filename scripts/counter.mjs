// /counter/: the deli counter. The numbers are baked here from data/, into the page and into counter.json.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { clock, counterData, date, usualLine, waited, waitingLine } from "../public/counter/rules.js";

const esc = (v) => String(v).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

/* a whole Noun from the official parts: head, body, accessory and glasses, by name */
export function nounPaths(kinds, palette, names) {
  const grid = Array.from({ length: 32 }, () => new Array(32).fill(0));
  ["body", "accessory", "head", "glasses"].forEach((kind, k) => {
    const part = kinds[k].find(([file]) => file === names[k]);
    if (!part) throw new Error(`no ${kind} called ${names[k]}`);
    const b = part[1].replace(/^0x/, "").match(/../g).map((x) => parseInt(x, 16)), right = b[2], left = b[4];
    let x = left, y = b[1];
    for (let i = 5; i < b.length; i += 2) for (let q = b[i]; q > 0; q--) { if (b[i + 1]) grid[y][x] = b[i + 1]; if (++x >= right) { x = left; y++; } }
  });
  const by = {};
  grid.forEach((row, y) => { for (let x = 0; x < 32;) { const c = row[x]; let e = x + 1; while (e < 32 && row[e] === c) e++; if (c) by[c] = (by[c] || "") + `M${x} ${y}h${e - x}v1h${x - e}z`; x = e; } });
  return Object.entries(by).map(([c, d]) => `<path fill="#${palette[c]}" d="${d}"/>`).join("");
}
export const CLERK = ["red", "stripes red cold", "pickle", "square black"];

export const digits = (n) => [...String(n).padStart(3, "0")].map((d) => `<span class="flip">${d}</span>`).join("");
export const rows = (last) => last.map((r) => `<li><a href="/receipts/${r.n}/"><span class="no">${r.n}</span><span class="who">${esc(r.name)}</span><span class="took">${r.wait === null ? "" : `waited ${waited(r.wait)}`}</span></a></li>`).join("\n");

export function counterPage(template, data, clerk) {
  const top = data.last[0], checked = Date.parse(data.checked);
  const words = {
    SERVED: data.served, NEXT: data.next, DIGITS: digits(data.served), WAITING: waitingLine(data.waiting), CHECKEDAT: Number.isFinite(checked) ? new Date(checked).toISOString() : "",
    CHECKED: Number.isFinite(checked) ? `door checked ${clock(checked)} pacific, ${date(checked)}.` : "",
    USUAL: usualLine(data.usualWaitMin),
    SINCE: data.openSince ? `${clock(data.openSince)}, ${date(data.openSince)}` : "not yet",
    LASTWHO: top ? `${top.n}, ${esc(top.name)}` : "nobody yet",
    LASTWHEN: top ? `${clock(top.at * 1000)}, ${date(top.at * 1000)}` : "",
    ROWS: rows(data.last), WRITTEN: data.replies.written, CLERK: clerk,
  };
  return template.replace(/\{\{([A-Z]+)\}\}/g, (all, key) => (Object.hasOwn(words, key) ? String(words[key]) : all));
}

export async function buildCounter(root, dist) {
  const read = async (p) => JSON.parse(await readFile(path.join(root, p), "utf8"));
  const data = counterData(await read("data/receipts.json"), await read("data/replies.json"), await read("data/counter.json"));
  const window = {};
  new Function("window", await readFile(path.join(root, "public/billion/data.js"), "utf8"))(window);
  const { images, palette } = window.OfficeStaffData;
  const clerk = nounPaths([images.bodies, images.accessories, images.heads, images.glasses], palette, CLERK);
  const dir = path.join(dist, "counter");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "index.html"), counterPage(await readFile(path.join(root, "src/counter.template.html"), "utf8"), data, clerk));
  await writeFile(path.join(dir, "counter.json"), JSON.stringify(data) + "\n");
  return data;
}
