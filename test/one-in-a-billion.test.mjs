import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
const at = (d) => new URL(`../public/${d}/`, import.meta.url), text = (d, f) => readFileSync(new URL(f, at(d)), "utf8");
const NO = /\u2014|innerHTML|style="|\bcoins?\b|\$[A-Z]{3,}|wallet|pump\.fun|\bbuy\b/i;

for (const [dir, name, copies, files] of [["one", "One in a billion", "1000000000", ["big.png", "card.jpg", "index.html", "loop.mp4", "one.css", "one.js", "scene.js", "still.png", "thumb.jpg", "token.json"]], ["blanket", "Floga's blanket", null, ["big.png", "blanket.css", "card.jpg", "index.html", "still.png", "thumb.jpg", "token.json"]]]) {
  test(`${name}: the files are what the token says, and there's no money talk`, () => {
    const t = JSON.parse(text(dir, "token.json")), page = text(dir, "index.html"), home = `https://officenoun.xyz/${dir}/`; assert.equal(t.name, name); assert.equal(t.rights, "CC0 1.0"); if (copies) assert.equal(t.attributes.find((a) => a.name === "pieces").value, copies);
    for (const f of t.formats) { assert.ok(f.uri.startsWith(home)); assert.equal(f.fileSize, statSync(new URL(f.uri.split("/").at(-1), at(dir))).size, f.uri); } for (const u of [t.artifactUri, t.displayUri, t.thumbnailUri]) assert.ok(t.formats.some((f) => f.uri === u), u);
    assert.deepEqual(readdirSync(at(dir)).sort(), files); assert.doesNotMatch(page + JSON.stringify(t), NO); assert.equal(page.match(/<h1/g).length, 1); assert.ok(page.includes("not part of Nouns DAO")); assert.doesNotMatch(page, /<script(?![^>]*\bsrc=)/);
  });
}

test("a name gets there and back in the link, and nothing else does", async () => {
  // one.js runs the page, so take just the two lines that read and write the link
  const js = text("one", "one.js"), lines = js.split("\n").filter((l) => /^import \{ clean \}|^export const (read|write)/.test(l)); assert.equal(lines.length, 3);
  const { read, write } = await import("data:text/javascript," + encodeURIComponent(lines.join("\n").replace("../gm/things.js", new URL("../public/gm/things.js", import.meta.url).href)));
  assert.equal(write("Morgan", "Mike"), "#Morgan~Mike"); assert.deepEqual(read("#Morgan~Mike"), { name: "Morgan", from: "Mike" }); assert.deepEqual(read(write("智也", "")), { name: "智也", from: "" }); assert.equal(write("   ", "Mike"), ""); assert.deepEqual(read(""), { name: "", from: "" }); assert.deepEqual(read("#%E0%A4%A"), { name: "", from: "" });
  assert.ok([...read("#" + "a".repeat(80)).name].length <= 24); assert.equal(read("#https%3A%2F%2Fexample.com").name, "");
  assert.doesNotMatch(js + text("one", "scene.js"), /innerHTML|fetch\(|localStorage|\u2014/); assert.match(js, /prefers-reduced-motion/); for (const [, id] of js.matchAll(/\$\("(\w+)"\)/g)) assert.ok(text("one", "index.html").includes(`id="${id}"`), id);
});
