import test from "node:test";
import assert from "node:assert/strict";
import {
  BUFFER_ENDPOINT,
  buildLivePostText,
  bufferGraphQL,
  getStatus,
  stageDraft
} from "../scripts/buffer-broadcast.mjs";

test("buildLivePostText formats a concise lowercase broadcast announcement within 280 chars", () => {
  const text = buildLivePostText(
    {
      title: "everybody gets fifteen seconds, part 7 of 8",
      now: { name: "Adit Saputra", line: "16 minutes. that's more like it." }
    },
    "free 30s commercials open at officenoun.xyz/commercials/"
  );
  assert.ok(text.length <= 280, `expected <= 280 chars, got ${text.length}`);
  assert.match(text, /everybody gets fifteen seconds/);
  assert.match(text, /https:\/\/officenoun\.xyz\/live\//);
  assert.match(text, /scene=broadcast/);
  for (const forbidden of ["buy", "price", "invest"]) {
    assert.ok(!text.toLowerCase().includes(forbidden), `unexpected word: ${forbidden}`);
  }
});

test("bufferGraphQL refuses calls without BUFFER_API_KEY and sends Bearer auth to api.buffer.com", async () => {
  await assert.rejects(() => bufferGraphQL("query { account { id } }", {}, ""), /BUFFER_API_KEY/);

  let seenUrl = "";
  let seenAuth = "";
  const fakeFetch = async (url, init) => {
    seenUrl = url;
    seenAuth = init.headers.Authorization;
    return {
      ok: true,
      json: async () => ({ data: { account: { id: "acc_1", email: "test@example.com", organizations: [{ id: "org_1", name: "Office Noun" }] } } })
    };
  };

  const data = await bufferGraphQL("query { account { id } }", {}, "tok_test_123", fakeFetch);
  assert.equal(seenUrl, BUFFER_ENDPOINT);
  assert.equal(seenAuth, "Bearer tok_test_123");
  assert.equal(data.account.id, "acc_1");
});

test("getStatus lists organizations and channels, and stageDraft always saves as draft", async () => {
  const calls = [];
  const fakeFetch = async (_url, init) => {
    const body = JSON.parse(init.body);
    calls.push(body);
    if (body.query.includes("GetOrganizations")) {
      return { ok: true, json: async () => ({ data: { account: { id: "a1", email: "m@example.com", organizations: [{ id: "o1", name: "Office" }] } } }) };
    }
    if (body.query.includes("GetChannels")) {
      return { ok: true, json: async () => ({ data: { channels: [{ id: "ch_x", name: "@officenoun", service: "twitter" }] } }) };
    }
    if (body.query.includes("CreateDraftPost")) {
      assert.match(body.query, /saveToDraft:\s*true/);
      return { ok: true, json: async () => ({ data: { createPost: { post: { id: "post_42", text: body.variables.text } } } }) };
    }
    throw new Error("unexpected query");
  };

  const status = await getStatus("tok_abc", fakeFetch);
  assert.equal(status.organizations[0].channels[0].name, "@officenoun");

  const draft = await stageDraft({ channelId: "ch_x", text: "on the air.", token: "tok_abc", fetchImpl: fakeFetch });
  assert.equal(draft.id, "post_42");
  assert.equal(calls.length, 3);
});
