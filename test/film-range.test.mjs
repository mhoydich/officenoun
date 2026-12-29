import test from "node:test";
import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { onRequestGet as feature } from "../functions/live/clips/five-doors-full.mp4.js";
import { onRequestGet as short } from "../functions/live/clips/five-doors.mp4.js";
import { onRequestGet as roll } from "../functions/live/clips/roll-call.mp4.js";

const movie = "0123456789abcdef";
const type = { "content-length": String(movie.length), "content-type": "video/mp4", etag: '"film"' };
const plain = () => new Response(movie, { headers: type });

async function serve(range, { handler = feature, validator, asset = plain } = {}) {
  const headers = {};
  if (range) headers.range = range;
  if (validator) headers["if-range"] = validator;
  const request = new Request("https://watch.test/live/clips/five-doors-full.mp4", { headers });
  let next = 0, fetches = 0, pending = [];
  const response = await handler({
    request,
    next() { next++; return plain(); },
    waitUntil(p) { pending.push(p); },
    env: { ASSETS: { fetch(req) {
      assert.equal(req.url, request.url);
      assert.equal(req.headers.has("range") || req.headers.has("if-range"), false);
      assert.equal(req.headers.get("accept-encoding"), "identity");
      fetches++;
      return asset();
    } } },
  });
  const body = await response.text();
  await Promise.all(pending);
  assert.equal(next + fetches, 1);
  return { response, body, next };
}

test("the two MP4s serve exact single ranges across stream chunks and stop reading early", async t => {
  // Cloudflare sets Content-Length from this stream. Assert the byte count in Node.
  let size, stopped = 0;
  globalThis.FixedLengthStream = class extends TransformStream {
    constructor(length) { super(); size = length; }
  };
  t.after(() => { delete globalThis.FixedLengthStream; });
  function asset() {
    let i = 0;
    return new Response(new ReadableStream({
      pull(controller) {
        if (i >= movie.length) return controller.close();
        controller.enqueue(new TextEncoder().encode(movie.slice(i, i + 3)));
        i += 3;
      },
      cancel() { stopped++; },
    }), { headers: type });
  }
  for (const [range, first, last] of [
    ["bytes=0-1", 0, 1], ["bytes=2-6", 2, 6], ["bytes=0-", 0, 15],
    ["bytes=8-", 8, 15], ["bytes=13-99", 13, 15], ["bytes=-5", 11, 15], ["bytes=-80", 0, 15],
  ]) {
    for (const handler of [feature, short]) {
      const { response, body } = await serve(range, { handler, asset, validator: '"film"' });
      assert.equal(response.status, 206);
      assert.equal(response.headers.get("accept-ranges"), "bytes");
      assert.equal(response.headers.get("content-range"), "bytes " + first + "-" + last + "/16");
      assert.equal(response.headers.get("content-type"), "video/mp4");
      assert.equal(response.headers.get("etag"), '"film"');
      assert.equal(size, last - first + 1);
      assert.equal(body, movie.slice(first, last + 1));
    }
  }
  assert.ok(stopped >= 4);
});

test("when Pages omits Content-Length, each route knows the actual size without reading the entire movie", async () => {
  for (const [name, handler] of [["five-doors-full", feature], ["five-doors", short], ["roll-call", roll]]) {
    const size = statSync(new URL("../public/live/clips/" + name + ".mp4", import.meta.url)).size;
    const asset = () => new Response("unused", { headers: { "content-type": "video/mp4" } });
    const { response } = await serve("bytes=999999999-", { handler, asset });
    assert.equal(response.status, 416);
    assert.equal(response.headers.get("content-range"), "bytes */" + size);
  }
});

test("out-of-bounds ranges report the size and malformed or multiple ranges fall back to the asset", async () => {
  for (const input of ["bytes=16-", "bytes=50-54", "bytes=-0", "bytes=7-2"]) {
    const { response, body } = await serve(input);
    assert.equal(response.status, 416);
    assert.equal(response.headers.get("content-range"), "bytes */16");
    assert.equal(body, "");
  }
  for (const input of ["", "bytes=-", "bytes=0-2,4-8", "items=0-1", "bytes=0x10-"]) {
    const { response, body, next } = await serve(input);
    assert.equal(response.status, 200);
    assert.equal(body, movie);
    assert.equal(next, 1);
  }
});

test("a changed validator, a missing file or a non-video response never becomes a partial film", async () => {
  for (const validator of ['"old"', 'W/"film"']) {
    const { response, body } = await serve("bytes=1-4", { validator });
    assert.equal(response.status, 200);
    assert.equal(body, movie);
  }
  for (const status of [200, 304, 404, 500]) {
    const asset = () => new Response(status === 304 ? null : "err", { status, headers: { "content-type": "text/html", "content-length": "3" } });
    const { response } = await serve("bytes=0-1", { asset });
    assert.equal(response.status, status);
    assert.equal(response.headers.has("content-range"), false);
  }
});
