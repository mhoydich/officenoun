// Build a single portable pad on demand. The web build stays split by tray.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const pad = new URL("../public/stamps/", import.meta.url);
const read = file => readFileSync(new URL(file, pad), "utf8");

export function portableStampPad() {
  const cuts = {};
  for (const file of readdirSync(new URL("blocks/", pad)).sort()) {
    if (file.endsWith(".json")) Object.assign(cuts, JSON.parse(read("blocks/" + file)));
  }
  const scripts = ["globalThis.StampArchive=" + JSON.stringify(cuts) + ";", read("makers.js"), read("nouns-all.js")];
  const html = read("index.html")
    .replace(/<link [^>]*>\s*/g, "")
    .replace(/<meta (?:property="og:|name="twitter:|name="apple-)[^>]*>\s*/g, "")
    .replace(/<script defer src="([a-z-]+\.js)"><\/script>\s*/g, (_, file) => {
      scripts.push(read(file));
      return "";
    })
    .replace(/<title>.*?<\/title>/, "<title>Stamp Everything · Portable edition</title>")
    .replace(/<meta name="description"[^>]*>/, '<meta name="description" content="Print offline or go online to stamp together with a table code.">')
    .replaceAll('href="../', 'href="https://officenoun.xyz/')
    .replace('href="/arcade/"', 'href="https://officenoun.xyz/arcade/"')
    .replace("</head>", () => "<style>\n" + read("pad.css") + "\n</style>\n</head>")
    .replace("</body>", () => scripts.map(s =>
      "<script>\n" + s.replace(/<\/script/gi, "<\\/script") + "\n</script>"
    ).join("\n") + "\n</body>");
  if (/<(?:link|script [^>]*src=)|fonts\.googleapis\.com/i.test(html)) throw new Error("External dependency in portable pad");
  return html;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dest = process.argv[2];
  if (!dest?.endsWith(".html")) throw new Error("Choose a new .html file for the portable pad");
  writeFileSync(dest, portableStampPad(), { flag: "wx" });
}
