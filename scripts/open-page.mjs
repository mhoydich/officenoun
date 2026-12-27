// The page at /open/ and the board on the show have to agree about jobs, seats and Nouns, and a browser can't reach
// live-lib. So the page carries copies, and this writes them. Run it after changing anything it reads:
//   node scripts/open-page.mjs
// test/open-page.test.mjs fails if a copy is out of date.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import parts from "../live-lib/noun-parts.js";

const FROM = new URL("../live-lib/open/", import.meta.url), TO = new URL("../public/open/copied/", import.meta.url);
const top = (name) => `/* a copy of live-lib/${name}, written by scripts/open-page.mjs. change that one, not this one. */\n`;

export async function copies() {
  const read = (f) => readFile(new URL(f, FROM), "utf8"), out = {};
  out["jobs.js"] = top("open/jobs.js") + await read("jobs.js");
  out["seats.js"] = top("open/seats.js") + (await read("seats.js")).replace('"../../public/just-now/rules.js"', '"../../just-now/rules.js"');
  out["badge.js"] = top("open/badge.js") + await read("badge.js");
  out["words.js"] = top("open/words.js") + (await read("words.js")).replace('"../../public/just-now/rules.js"', '"../../just-now/rules.js"');
  out["noun.js"] = top("open/noun.js") + (await read("noun.js")).replace('"../desk.js"', '"../cast.js"');
  out["parts.js"] = top("noun-parts.js") + "export default " + JSON.stringify(parts) + ";\n";
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await mkdir(TO, { recursive: true });
  for (const [name, text] of Object.entries(await copies())) await writeFile(new URL(name, TO), text);
}
