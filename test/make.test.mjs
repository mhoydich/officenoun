import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const at = (p) => new URL("../public/" + p, import.meta.url), html = readFileSync(at("make/index.html"), "utf8"), js = readFileSync(at("make/make.js"), "utf8");
const asks = [...html.matchAll(/<article id="([a-z]+)" class="ask">([\s\S]*?)<\/article>/g)].map(([, id, body]) => ({ id, body }));

test("twelve things to like making, each with somebody on the shelf and one thing to do", () => {
  const tiles = [...html.matchAll(/<li><a href="#([a-z]+)"><img src="n\/([a-z]+)\.png"/g)];
  assert.equal(asks.length, 12); assert.deepEqual(tiles.map((t) => t[1]), asks.map((a) => a.id));
  for (const { id, body } of asks) {
    assert.ok(existsSync(at(`make/n/${id}.png`)), id); assert.match(body, /<p class="big">[^<]{20,120}<\/p><p>[^<]{20,160}<\/p>/, id);
    assert.match(body, /href="https:\/\/discord\.gg\/QsuQxErkvD"/, id); assert.match(body, /x\.com\/intent\/post\?text=i%20like%20making%20[a-z%0-9]+\.%20%40officenoun"/, id);
  }
});

test("every page it sends people to is there", () => {
  const built = new Set(["links/", "everywhere/"]); // the build writes these two, so they aren't in the repo
  for (const [, href] of html.matchAll(/href="(\/[^"]*)"/g)) {
    const p = href.slice(1).split("#")[0]; if (!p || built.has(p)) continue;
    assert.ok(existsSync(at(p.endsWith("/") ? p + "index.html" : p)) || existsSync(at(p + "/index.html")), href);
  }
});

test("it's straight about money", () => {
  const said = html.replace(/<[^>]+>/g, " ");
  assert.match(said, /A person agrees the piece and the amount with you before you start/); assert.match(said, /We don’t pay for likes, reposts or coin talk, and anything we’ve paid for says so/);
  assert.ok(!/\$\s?\d|\d+ dollars|earn|reward|\$[A-Z]{3,}|pump/i.test(said), "no amounts and no prizes: a person settles those"); // the owner sets amounts one at a time
  assert.ok(!/fetch\(|localStorage|sendBeacon|innerHTML/.test(js));
});
