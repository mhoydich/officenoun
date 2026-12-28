// Standalone review edition. Send stdout to an HTML file outside the site.
// Uses the exact site assets without a server, package install or build output.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const root = new URL("../public/", import.meta.url);
function read(file, encoding) {
  const path = new URL("shelf/" + file, root);
  if (!path.href.startsWith(root.href)) throw Error("Unexpected file in the shelf.");
  return readFileSync(path, encoding);
}
const text = file => read(file, "utf8").replace(/\r\n?/g, "\n");
const types = {
  css: "text/css", js: "text/javascript", json: "application/json", txt: "text/plain",
  jpg: "image/jpeg", webp: "image/webp", woff2: "font/woff2", svg: "image/svg+xml"
};
function data(file) {
  const mime = types[file.split(".").pop()];
  if (!mime) throw Error("Unknown shelf file type.");
  return "data:" + mime + ";base64," + read(file).toString("base64");
}
const hash = source => "'sha256-" + createHash("sha256").update(source).digest("base64") + "'";
const embed = (id, object) => '<script type="application/json" id="file-' + id + '">' +
  JSON.stringify(object).replaceAll("<", "\\u003c") + "</script>";

export function portable({ games = false } = {}) {
  const catalog = JSON.parse(text("catalog.json"));
  const opening = catalog.cards[0].image;
  for (const card of catalog.cards) card.image = data(card.image);

  const css = [text("../kit/arena-shelf.css"),text("shelf.css"),text("games.css")].join("\n")
    .replace(/url\((\.\.\/[^)]+\.woff2)\)/g, (_, file) => "url(" + data(file) + ")");
  // These modules have one-line named imports and no aliases. Fail on a new
  // import shape rather than silently leaving the file dependent on its folder.
  const modules = ["../kit/read-limited.js","../kit/arena-shelf.js","editions.js","model.js","desk.js","slip.js",
    "boards.js","museum-ui.js","gallery.js","puzzles.js","action.js","souvenir.js","games.js","room.js"];
  const code = modules.map(file => text(file)
    .replace(/^import \{ [\w$, ]+ \} from "\..+?";\n/gm,"")
    .replace(/^export (?=(?:async )?(?:const|function) )/gm,"")).join("\n") +
    '\nfor (const a of document.querySelectorAll("a[download$=\'.json\']")) {\n' +
    '  a.href = URL.createObjectURL(new Blob([document.getElementById("file-" + a.download).textContent], {type:"application/json"}));\n}\n';
  if (/^\s*(?:import|export)\b/im.test(code) || /<\/script/i.test(code) || /<\/style/i.test(css)) throw Error("Unexpected module syntax.");
  const policy = [
    "default-src 'none'", "script-src " + hash(code), "style-src " + hash(css),
    "img-src data: https://images.are.na", "font-src data:", "connect-src https://api.are.na",
    "base-uri 'none'", "form-action 'none'"
  ].join("; ");
  const page = text("index.html")
    .replace("<body>",games ? '<body data-entrance="games">' : "<body>")
    .replace(/^\s*<meta http-equiv="Content-Security-Policy"[^>]*>\n/m, "")
    .replace(/^\s*<(?:meta property="og:[^>]*|link rel="(?:canonical|alternate|stylesheet)"[^>]*)>\n/gm, "")
    .replace('<meta charset="utf-8">', '<meta charset="utf-8">\n  <meta http-equiv="Content-Security-Policy" content="' + policy + '">')
    .replace('<script type="module" src="room.js"></script>', () => "<style>" + css + "</style>\n<script type=\"module\">" + code + "</script>")
    .replaceAll("../noun.svg", data("../noun.svg"))
    .replace('src="' + opening + '"', () => 'src="' + catalog.cards[0].image + '"')
    .replaceAll('href="../"', 'href="https://officenoun.xyz/"')
    .replaceAll('href="../paper/desks/"', 'href="https://officenoun.xyz/paper/desks/"')
    .replace(/href="(catalog\.json|sources\.json|fonts\.txt|\.\.\/kit\/(?:arena-shelf\.(?:css|js)|read-limited\.js))"/g, (_, file) => 'href="' + data(file) + '"')
    .replace("</body>", () => embed("catalog.json",catalog) + "\n" + embed("sources.json",JSON.parse(text("sources.json"))) + "\n</body>");
  if (!page.includes("<style>") || !page.includes('<script type="module">') || /(?:href|src)="\.\.\//.test(page)) {
    throw Error("The shelf page layout changed. Check the portable export.");
  }
  return page;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.stdout.write(portable({ games:process.argv.includes("--games") }));
