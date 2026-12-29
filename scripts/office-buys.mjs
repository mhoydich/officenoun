// Bundle the same public previews and source as the website. Never package the
// workspace, original briefs, or audience selections. Read only referenced media.
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { crc32 } from "./png.mjs";

// A single-disk, stored ZIP. The previews are already compressed. Fixed DOS date
// (the issue date) and sorted paths keep the download identical across builds.
const word = n => { const b = Buffer.alloc(2); b.writeUInt16LE(n); return b; };
const long = n => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; };
const date = ((2026 - 1980) << 9) | (12 << 5) | 28;

function zip(files) {
  const local = [], central = [];
  let offset = 0;
  for (const [filename, bytes] of files) {
    const name = Buffer.from("office-buys/" + filename);
    const header = Buffer.concat([
      word(20), word(0), word(0), word(0), word(date), long(crc32(bytes)),
      long(bytes.length), long(bytes.length), word(name.length), word(0),
    ]);
    local.push(long(0x04034b50), header, name, bytes);
    central.push(long(0x02014b50), word(20), header, word(0), word(0),
      word(0), long(0), long(offset), name);
    offset += 4 + header.length + name.length + bytes.length;
  }
  const index = Buffer.concat(central);
  return Buffer.concat([...local, index, long(0x06054b50), word(0), word(0),
    word(files.size), word(files.size), long(index.length), long(offset), word(0)]);
}

function forDisk(html) {
  return html
    .replace(/href="(\.\.?\/(?:0[23]\/)?)"/g, 'href="$1index.html"')
    .replace(/<a download href="\.\/office-buys-source\.zip">.*?<\/a>/, "")
    .replace("Unzip the offline edition and open <code>index.html</code> to browse both issues.",
      "These files work offline. Original sources and the Office Noun site need the internet.");
}

export async function officeBuysArchive(root) {
  const files = new Map();
  const add = async name => files.set(name, await readFile(path.join(root, name)));
  for (const file of ["OFL.txt", "jost.woff2", "research.csv", "style.css"]) await add(file);
  const media = new Set(["02/media/box.png"]);
  for (const prefix of ["", "02/", "03/"]) {
    const file = prefix + "index.html";
    const text = await readFile(path.join(root, file), "utf8");
    files.set(file, Buffer.from(forDisk(text)));
    if (!prefix) continue;
    await add(prefix + "style.css");
    await add(prefix + "app.js");
    for (const [, name] of text.matchAll(/"\.\/media\/([\w-]+\.(?:png|jpg|webp|gif|svg))"/g)) {
      media.add(prefix + "media/" + name);
    }
  }
  for (const name of [...media].sort()) await add(name);
  return zip(files);
}

export async function buildOfficeBuys(publicDir, distDir) {
  const dir = "market/buys";
  const bytes = await officeBuysArchive(path.join(publicDir, dir));
  await writeFile(path.join(distDir, dir, "office-buys-source.zip"), bytes);
}
