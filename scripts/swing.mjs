// Fetches the candles for /swing/ into data/swing.json, and renders the page from that file.
// Run by hand: NODE_USE_ENV_PROXY=1 node scripts/swing.mjs. The build only renders; it never goes to the network.
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { FEED, parse, view } from "../public/swing/rules.js";

export function renderSwing(template, data) {
  const v = view(data);
  const bars = v.bars.map((b, i) => `<i class="${b.state}${b.after ? " after" : ""}" data-bar="${i}" style="--h:${b.height.toFixed(1)}%"><b></b></i>`).join("");
  const rows = v.bars.map((b, i) => `<tr><th scope="row">${b.label}</th><td data-row="${i}">${b.value}</td></tr>`).join("");
  return template
    .replaceAll("{{BARS}}", () => bars)
    .replaceAll("{{ROWS}}", () => rows)
    .replaceAll("{{LEN}}", String(v.text.earned.length))
    .replaceAll("{{POSITION}}", v.position.toFixed(4))
    .replaceAll("{{LINE_HOUR}}", v.lines.hour.toFixed(1))
    .replaceAll("{{LINE_SIX}}", v.lines.six.toFixed(1))
    .replaceAll("{{STRICT}}", v.stricter)
    .replaceAll("{{RANG}}", v.rang ? "1" : "0")
    .replaceAll("{{DATA}}", () => JSON.stringify(data))
    .replace(/\{\{(\w+)\}\}/g, (all, key) => {
      if (!(key in v.text)) throw new Error(`swing: unknown ${all}`);
      return v.text[key].replaceAll("&", "&amp;").replaceAll("<", "&lt;");
    });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const res = await fetch(FEED, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`geckoterminal said ${res.status}; data/swing.json left as it was`);
  const data = parse(await res.json(), Date.now() / 1000);
  if (!data) throw new Error("answer could not be counted from; data/swing.json left as it was");
  await writeFile(path.join(root, "data/swing.json"), JSON.stringify(data) + "\n");
  console.log(view(data).text);
}
