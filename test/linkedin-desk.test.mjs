import test from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { assertOfficeSafe, publishViaLinkedIn, sendViaBuffer } from "../scripts/linkedin-desk.mjs";
import { linkedinPage } from "../scripts/linkedin-page.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("all queued LinkedIn posts pass office-safe guardrails and carry attribution", async () => {
  const queue = JSON.parse(await readFile(path.join(root, "data/linkedin-queue.json"), "utf8"));
  assert.equal(queue.posts.length, 5);
  assert.equal(queue.page.url, "https://www.linkedin.com/company/officenoun/");

  for (const post of queue.posts) {
    assert.equal(assertOfficeSafe(post.text), true);
    assert.match(post.text, /approved by a human/i);
    assert.match(post.link, /^https:\/\//);
    assert.match(post.image, /^https:\/\/officenoun\.xyz\/linkedin\/.+\.png$/);
  }
});

test("office-safe guardrail blocks coin tickers, pump.fun links, and Solana contract addresses", () => {
  assert.throws(() => assertOfficeSafe("Buy $OFFICENOUN right now!"), /coin ticker/);
  assert.throws(() => assertOfficeSafe("Trade on pump.fun/coin/abc"), /pump\.fun/);
  assert.throws(() => assertOfficeSafe("Check 8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu"), /contract address/);
  assert.throws(() => assertOfficeSafe("Hit the bonding curve today"), /bonding curve/);
  assert.equal(
    assertOfficeSafe("Read the case study at https://pointcast.xyz/ues/office-noun-froggo-pump — open CC0 art."),
    true
  );
});

test("sendViaBuffer sends office-safe post with image asset and alt text to Buffer GraphQL", async () => {
  const calls = [];
  const fakeFetch = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body), auth: init.headers.Authorization });
    return new Response(
      JSON.stringify({ data: { createPost: { post: { id: "buf_post_1", text: "ok" } } } }),
      { status: 200 }
    );
  };

  const result = await sendViaBuffer({
    channelId: "ch_li_123",
    post: {
      title: "Annual Report",
      text: "Our 2026 Annual Report is live at https://officenoun.xyz/annual-report/",
      image: "https://officenoun.xyz/linkedin/card-annual-report.png",
      alt: "Annual Report poster"
    },
    saveToDraft: true,
    token: "test-buffer-token",
    fetchImpl: fakeFetch
  });

  assert.equal(result.id, "buf_post_1");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.buffer.com");
  assert.equal(calls[0].auth, "Bearer test-buffer-token");
  assert.equal(calls[0].body.variables.channelId, "ch_li_123");
  assert.equal(calls[0].body.variables.saveToDraft, true);
  assert.equal(calls[0].body.variables.assets.images[0].url, "https://officenoun.xyz/linkedin/card-annual-report.png");
});

test("publishViaLinkedIn supports dry-run and uploads image before posting to /rest/posts", async () => {
  const post = {
    title: "Quiet rooms",
    text: "Four quiet rooms opened at https://officenoun.xyz/stitch/ — CC0.",
    image: "https://officenoun.xyz/linkedin/card-quiet-rooms.png",
    alt: "Cross-stitch card"
  };

  const dry = await publishViaLinkedIn({ authorUrn: "urn:li:organization:12345", post, dry: true });
  assert.equal(dry.dry, true);
  assert.equal(dry.wouldUploadImage, true);

  const seen = [];
  const fakeFetch = async (url, init = {}) => {
    seen.push({ url, method: init.method || "GET" });
    if (url.includes("initializeUpload")) {
      return new Response(
        JSON.stringify({ value: { uploadUrl: "https://api.linkedin.com/upload/mock", image: "urn:li:image:999" } }),
        { status: 200 }
      );
    }
    if (url.endsWith("card-quiet-rooms.png")) {
      return new Response(new Uint8Array([137, 80, 78, 71]), {
        status: 200,
        headers: { "content-type": "image/png" }
      });
    }
    if (url.includes("/upload/mock")) {
      return new Response("", { status: 201 });
    }
    if (url.endsWith("/rest/posts")) {
      const payload = JSON.parse(init.body);
      assert.equal(payload.author, "urn:li:organization:12345");
      assert.equal(payload.content.media.id, "urn:li:image:999");
      return new Response("", { status: 201, headers: { "x-restli-id": "urn:li:share:777" } });
    }
    throw new Error(`Unexpected fetch ${url}`);
  };

  const live = await publishViaLinkedIn({
    authorUrn: "urn:li:organization:12345",
    post,
    token: "test-li-token",
    fetchImpl: fakeFetch
  });
  assert.equal(live.ok, true);
  assert.equal(live.postUrn, "urn:li:share:777");
  assert.equal(seen.length, 4);
});

test("linkedinPage renders banner, 5 office-safe cards, and clean inline JS", async () => {
  for (const file of [
    "public/linkedin/banner-1128x191.png",
    "public/linkedin/card-annual-report.png",
    "public/linkedin/card-ues-case-06.png",
    "public/linkedin/card-quiet-rooms.png"
  ]) {
    const info = await stat(path.join(root, file));
    assert.ok(info.size > 5_000, `${file} should be a real PNG`);
  }

  const queue = JSON.parse(await readFile(path.join(root, "data/linkedin-queue.json"), "utf8"));
  const html = linkedinPage(queue, "https://officenoun.xyz");
  assert.match(html, /banner-1128x191\.png/);
  assert.match(html, /2026-12-23-annual-report/);
  assert.match(html, /2026-12-23-ues-case-06/);
  assert.match(html, /2026-12-23-quiet-rooms/);
  const js = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(js);
  assert.doesNotThrow(() => new Function(js[1]));
});
