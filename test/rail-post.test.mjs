import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext, Script } from "node:vm";
import { railArchive, railPage } from "../scripts/rail-post.mjs";
import { portableStampPad } from "../scripts/stamps-portable.mjs";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const archive = railArchive();
const { frogs, inspectors, pictures } = archive;
const { route, codeFor, readCode, defaults, linkFor, fromMessage, bookletChoices } = runInNewContext(
  read("src/rail-post/route.js") +
    "\n({route, codeFor, readCode, defaults, linkFor, fromMessage, bookletChoices})",
  archive,
);

test("six station pairings stay compatible with the printed issue and loose stamps", () => {
  const issue = ["01-119-A", "02-1916-B", "03-1155-D", "04-279-C", "05-2204-E", "06-1114-F"];
  assert.deepEqual(
    Array.from(route, (_, i) => codeFor(defaults(i))),
    issue.map((s) => "ON27-" + s),
  );
  assert.equal(route[2].name, "Futuristic Farm");
  assert.equal(inspectors[3][1], "Star hat");
  assert.equal(frogs.length, 18);
  assert.equal(inspectors.length, 6);
  assert.deepEqual(
    inspectors.map((m) => m[0]),
    [1188, 0, 0, 0, 0, 0],
  );
  assert.equal(Object.keys(pictures).length, 24);
  for (const [n, id] of [47, 1199, 2485, 31, 38, 4016].entries()) {
    assert.equal(route[n].id, id);
    assert.ok(pictures["b" + id]);
    const url = new URL(route[n].source);
    assert.ok(read("public" + url.pathname + "index.html").includes('id="' + url.hash.slice(1) + '"'));
  }
});

test("every stamp round-trips as a short code or a public link without other passport data", () => {
  const ids = new Set();
  for (let n = 0; n < route.length; n++)
    for (let f = 0; f < frogs.length; f++)
      for (let m = 0; m < inspectors.length; m++) {
        const spec = [n, f, m],
          code = codeFor(spec),
          link = linkFor(spec);
        assert.equal(link, "https://officenoun.xyz/stamps/603/#" + code);
        assert.deepEqual([...readCode(" " + code.toLowerCase() + " ")], spec);
        assert.deepEqual([...fromMessage(link)], spec);
        ids.add(code);
      }
  assert.equal(ids.size, 648);
  for (const raw of [
    "",
    "ON27-00-119-A",
    "ON27-07-1155-D",
    "ON27-03-999-D",
    "ON27-03-1155-G",
    "https://example.org/#ON27-03-1155-D",
    "ON27-03-1155-D?other=1",
    "ON27-03-1155-D<script>",
  ]) {
    assert.equal(fromMessage(raw), null);
  }
});

test("a booklet previews a received design without overwriting saved passengers", () => {
  const saved = Array(6).fill(null);
  saved[2] = readCode("ON27-03-2379-C");
  saved[4] = readCode("ON27-05-1114-A");
  const got = bookletChoices(readCode("ON27-03-1155-D"), saved);
  assert.equal(codeFor(got[2]), "ON27-03-1155-D");
  assert.equal(codeFor(saved[2]), "ON27-03-2379-C");
  assert.equal(codeFor(got[4]), "ON27-05-1114-A");
  assert.equal(codeFor(got[0]), "ON27-01-119-A");
});

test("the train is a self-contained download reached from the pad, album and welcome desk", () => {
  const html = railPage();
  assert.doesNotMatch(
    html,
    /\{\{(?:license|styles|vendor|scripts|master|icon|oswald)\}\}|<script [^>]*src=|visits\.js|office-presence\.js/,
  );
  assert.match(html, /data:font\/woff2;base64,/);
  assert.match(html, /og:image" content="https:\/\/officenoun\.xyz\/stamps\/603\/card\.jpg"/);
  assert.match(html, /PDFDocument\.load\("JVBER/);
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 2);
  for (const [, source] of scripts) new Script(source);
  assert.ok(read("public/stamps/603/pocket.pdf").startsWith("%PDF-"));
  assert.ok(portableStampPad().includes('href="https://officenoun.xyz/stamps/603/#ON27-03-1155-D"'));
  assert.ok(read("public/stamps/passport/index.html").includes('href="../603/#ON27-03-1155-D"'));
  assert.ok(read("public/welcome/index.html").includes('href="/stamps/603/"'));
});
