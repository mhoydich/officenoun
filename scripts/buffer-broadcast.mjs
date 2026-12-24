#!/usr/bin/env node
/**
 * Office Noun · Buffer GraphQL Broadcast Desk CLI
 *
 * Connects to Buffer's official GraphQL API (https://api.buffer.com) via BUFFER_API_KEY
 * to inspect connected channels and stage live broadcast drafts (saveToDraft: true by default).
 *
 * Usage:
 *   node scripts/buffer-broadcast.mjs preview [--note "extra line"]
 *   node scripts/buffer-broadcast.mjs status
 *   node scripts/buffer-broadcast.mjs draft-live --channel <CHANNEL_ID> [--note "extra line"]
 */

import { fileURLToPath } from "node:url";

export const BUFFER_ENDPOINT = "https://api.buffer.com";
export const LIVE_NOW_URL = "https://live.officenoun.pages.dev/live/now";

export const ORGANIZATIONS_QUERY = `
  query GetOrganizations {
    account {
      id
      email
      organizations {
        id
        name
      }
    }
  }
`;

export const CHANNELS_QUERY = `
  query GetChannels($orgId: String!) {
    channels(input: { organizationId: $orgId }) {
      id
      name
      service
    }
  }
`;

export const CREATE_DRAFT_MUTATION = `
  mutation CreateDraftPost($channelId: String!, $text: String!) {
    createPost(
      input: {
        text: $text
        channelId: $channelId
        schedulingType: automatic
        mode: addToQueue
        saveToDraft: true
      }
    ) {
      ... on PostActionSuccess {
        post {
          id
          text
        }
      }
      ... on MutationError {
        message
      }
    }
  }
`;

export function buildLivePostText(liveNow, extraNote = "") {
  const title = String((liveNow && liveNow.title) || "the office channel").trim();
  const spotlight = liveNow && liveNow.now && liveNow.now.name ? String(liveNow.now.name).trim() : "";
  const lines = [
    `on the air: ${title}.`,
    spotlight ? `in lights right now: ${spotlight}.` : "around the clock, six minutes on a loop.",
    extraNote ? String(extraNote).trim() : "",
    "watch live: https://officenoun.xyz/live/",
    "inside the building: https://officenoun.xyz/loom/observatory/?scene=broadcast"
  ].filter(Boolean);

  let text = lines.join("\n");
  if (text.length > 275) {
    text = [
      `on the air: ${title}.`,
      "watch: https://officenoun.xyz/live/",
      "the window: https://officenoun.xyz/loom/observatory/?scene=broadcast"
    ].join("\n");
  }
  return text;
}

export async function bufferGraphQL(query, variables = {}, token = process.env.BUFFER_API_KEY, fetchImpl = fetch) {
  if (!token) {
    throw new Error("BUFFER_API_KEY is not set. Create a personal API key at https://publish.buffer.com/settings/api");
  }
  const res = await fetchImpl(BUFFER_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ query, variables })
  });
  if (!res.ok) {
    throw new Error(`Buffer HTTP ${res.status}`);
  }
  const payload = await res.json();
  if (Array.isArray(payload.errors) && payload.errors.length) {
    throw new Error(`Buffer GraphQL error: ${payload.errors.map((e) => e.message).join("; ")}`);
  }
  return payload.data;
}

export async function getStatus(token = process.env.BUFFER_API_KEY, fetchImpl = fetch) {
  const orgData = await bufferGraphQL(ORGANIZATIONS_QUERY, {}, token, fetchImpl);
  const account = (orgData && orgData.account) || {};
  const orgs = Array.isArray(account.organizations) ? account.organizations : [];
  const results = [];
  for (const org of orgs) {
    const chData = await bufferGraphQL(CHANNELS_QUERY, { orgId: org.id }, token, fetchImpl);
    results.push({
      id: org.id,
      name: org.name,
      channels: (chData && chData.channels) || []
    });
  }
  return { account: { id: account.id, email: account.email }, organizations: results };
}

export async function stageDraft({ channelId, text, token = process.env.BUFFER_API_KEY, fetchImpl = fetch }) {
  if (!channelId) throw new Error("--channel <CHANNEL_ID> is required to save a Buffer draft.");
  if (!text || !text.trim()) throw new Error("Draft text cannot be empty.");
  const data = await bufferGraphQL(CREATE_DRAFT_MUTATION, { channelId, text: text.trim() }, token, fetchImpl);
  const result = data && data.createPost;
  if (!result) throw new Error("Unexpected empty response from Buffer createPost.");
  if (result.message) throw new Error(`Buffer declined draft: ${result.message}`);
  return result.post;
}

async function fetchLiveNow(fetchImpl = fetch) {
  const res = await fetchImpl(LIVE_NOW_URL);
  if (!res.ok) throw new Error(`Could not read ${LIVE_NOW_URL} (HTTP ${res.status})`);
  return res.json();
}

function parseFlag(args, flag) {
  const idx = args.indexOf(flag);
  return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : "";
}

async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0] || "preview";
  const note = parseFlag(args, "--note");

  if (cmd === "preview") {
    const liveNow = await fetchLiveNow();
    const text = buildLivePostText(liveNow, note);
    console.log(JSON.stringify({ mode: "preview", chars: text.length, title: liveNow.title, text }, null, 2));
    return;
  }

  if (cmd === "status") {
    const status = await getStatus();
    console.log(JSON.stringify(status, null, 2));
    return;
  }

  if (cmd === "draft-live") {
    const channelId = parseFlag(args, "--channel");
    const liveNow = await fetchLiveNow();
    const text = buildLivePostText(liveNow, note);
    const post = await stageDraft({ channelId, text });
    console.log(JSON.stringify({ ok: true, savedAsDraft: true, post }, null, 2));
    return;
  }

  console.error(`Unknown command: ${cmd}. Use preview, status, or draft-live.`);
  process.exitCode = 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  });
}
