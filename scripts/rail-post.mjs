// Assemble a self-contained edition. The pad already has the dies and the
// gallery already has the originals, so keep those as the single sources.
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import "../public/stamps/visits.js";

const read = (path, encoding = "utf8") => readFileSync(new URL("../" + path, import.meta.url), encoding);
const source = (file) => read("src/rail-post/" + file);
const asset = (file) => read("public/" + file, "base64");
const { stops } = globalThis.StampVisits;

// Letters A–F in ON27 codes and the six default pairings depend on this order.
const marks = ["tezzardz", "tezz-shades", "tezz-astro", "tezz-wizard", "tezz-tux", "tezz-music"];

export function railArchive() {
  const cuts = Object.assign(
    {},
    ...["first", "froggos", "more", "tezzardz"].map((pack) =>
      JSON.parse(read("public/stamps/blocks/" + pack + ".json")),
    ),
  );
  function portrait(id, token) {
    const { cut, link } = stops.find((s) => s.id === id);
    if (!cuts[cut]) throw new Error("Missing rail portrait " + id);
    return [token, cut.replace(/ fukr$/, ""), cuts[cut], link];
  }
  const frogs = stops
    .filter((s) => /^froggos(-\d+)?$/.test(s.id))
    .map((s) => portrait(s.id, s.id === "froggos" ? 431 : Number(s.id.slice(8))));
  const inspectors = marks.map((id, i) => portrait(id, i === 0 ? 1188 : 0));
  const pictures = { t: asset("wall/art/lhhlso8z-1188.webp") };
  // #2379 points to objkt and has no local WebP.
  for (const [id] of frogs)
    if (id !== 2379) pictures["f" + id] = asset("wall/art/qqtvampv-" + id + ".webp");
  for (const id of [47, 31, 38]) pictures["b" + id] = asset("dream-street/art/" + id + ".webp");
  for (const id of [1199, 2485, 4016]) pictures["b" + id] = asset("turf/cut/" + id + ".webp");
  return { frogs, inspectors, pictures };
}

export function railPage() {
  const data = JSON.stringify(railArchive()).replaceAll("<", "\\u003c");
  const scripts = [
    "const {frogs, inspectors, pictures} = " + data + ";",
    source("route.js"),
    source("plates.js"),
    source("press.js").replace("{{master}}", read("src/rail-post/master.pdf", "base64")),
  ].join("\n");
  const fields = {
    icon: asset("stamps/icon-192.png"),
    license: read("public/directory/OFL.txt"),
    styles: source("rail.css").replace("{{oswald}}", asset("directory/oswald-600.woff2")),
    vendor: source("vendor/pdf-lib-1.17.1.min.js"),
    scripts,
  };
  return source("index.html").replace(/\{\{(\w+)\}\}/g, (_, key) => fields[key]);
}

export function buildRailPost(dist) {
  const dir = join(dist, "stamps", "603");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), railPage());
}
