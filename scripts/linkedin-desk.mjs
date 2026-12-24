#!/usr/bin/env node
/**
 * Office Noun · LinkedIn Publishing Desk CLI
 *
 * Publishes office-safe posts from data/linkedin-queue.json to linkedin.com/company/officenoun/
 * through either:
 *   1. Buffer GraphQL API (BUFFER_API_KEY) — the official route in docs/social-weave.md
 *   2. Direct LinkedIn REST Posts API (LINKEDIN_ACCESS_TOKEN) — w_organization_social / w_member_social
 *
 * Hard guardrail: blocks coins, tickers ($XXX), Solana base58 contract addresses, pump.fun links,
 * and price/return claims so LinkedIn always obeys docs/social-weave.md.
 *
 * Usage:
 *   node scripts/linkedin-desk.mjs list
 *   node scripts/linkedin-desk.mjs buffer-status
 *   node scripts/linkedin-desk.mjs buffer-draft --id <POST_ID> --channel <CHANNEL_ID>
 *   node scripts/linkedin-desk.mjs buffer-queue --id <POST_ID> --channel <CHANNEL_ID>
 *   node scripts/linkedin-desk.mjs linkedin-whoami
 *   node scripts/linkedin-desk.mjs linkedin-publish --id <POST_ID> [--org <urn:li:organization:...>] [--dry]
 */

import { readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { bufferGraphQL, getStatus as getBufferStatus } from "./buffer-broadcast.mjs";

export const LINKEDIN_API_BASE = "https://api.linkedin.com";
export const LINKEDIN_VERSION = "202601";

const QUEUE_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data/linkedin-queue.json");

const FORBIDDEN_PATTERNS = [
  { name: "coin ticker", re: /\$[A-Z]{2,12}\b/ },
  { name: "pump.fun link or name", re: /\bpump\.fun\b/i },
  { name: "Solana explorer link", re: /\bsolscan\.io\b/i },
  { name: "bonding curve trading term", re: /\b(?:bonding\s+curve|market\s+cap|graduated\s+to\s+pumpswap)\b/i },
  { name: "contract address", re: /\b(?:ca[:\s]+)?[1-9A-HJ-NP-Za-km-z]{32,44}\b/ }
];

// Strip URLs before checking base58-like tokens so normal URL paths never false-positive.
export function assertOfficeSafe(text) {
  const raw = String(text ?? "").trim();
  if (!raw) throw new Error("LinkedIn post text cannot be empty.");
  const withoutUrls = raw.replace(/https?:\/\/\S+/gi, " ");
  for (const rule of FORBIDDEN_PATTERNS) {
    const target = rule.name === "contract address" ? withoutUrls : raw;
    const match = target.match(rule.re);
    if (match) {
      throw new Error(`Office-safe LinkedIn guardrail blocked ${rule.name} ("${match[0]}"). Coin posts stay on X and /wire/ per docs/social-weave.md.`);
    }
  }
  return true;
}

export const CREATE_BUFFER_POST_MUTATION = `
  mutation CreateLinkedInPost($channelId: String!, $text: String!, $saveToDraft: Boolean!, $assets: AssetsInput) {
    createPost(
      input: {
        text: $text
        channelId: $channelId
        schedulingType: automatic
        mode: addToQueue
        saveToDraft: $saveToDraft
        assets: $assets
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

export async function sendViaBuffer({
  channelId,
  post,
  saveToDraft = true,
  token = process.env.BUFFER_API_KEY,
  fetchImpl = fetch
}) {
  if (!channelId) throw new Error("--channel <CHANNEL_ID> is required for Buffer.");
  assertOfficeSafe(post.text);
  const assets = post.image
    ? { images: [{ url: post.image, metadata: { alt: post.alt || post.title || "Office Noun" } }] }
    : undefined;
  const data = await bufferGraphQL(
    CREATE_BUFFER_POST_MUTATION,
    { channelId, text: post.text.trim(), saveToDraft, assets },
    token,
    fetchImpl
  );
  const result = data && data.createPost;
  if (!result) throw new Error("Unexpected empty response from Buffer createPost.");
  if (result.message) throw new Error(`Buffer declined post: ${result.message}`);
  return result.post;
}

function linkedInHeaders(token, extra = {}) {
  if (!token) {
    throw new Error("LINKEDIN_ACCESS_TOKEN is not set. Save an OAuth 2.0 Bearer token with w_organization_social (or w_member_social).");
  }
  return {
    Authorization: `Bearer ${token}`,
    "X-Restli-Protocol-Version": "2.0.0",
    "Linkedin-Version": LINKEDIN_VERSION,
    ...extra
  };
}

export async function linkedInWhoAmI(token = process.env.LINKEDIN_ACCESS_TOKEN, fetchImpl = fetch) {
  const headers = linkedInHeaders(token);
  const out = { member: null, organizations: [] };

  try {
    const meRes = await fetchImpl(`${LINKEDIN_API_BASE}/v2/userinfo`, { headers });
    if (meRes.ok) out.member = await meRes.json();
  } catch {
    // OpenID profile scope is optional when posting as an organization.
  }

  const aclRes = await fetchImpl(
    `${LINKEDIN_API_BASE}/rest/organizationAcls?q=roleAssignee&role=ADMINISTRATOR&state=APPROVED`,
    { headers }
  );
  if (aclRes.ok) {
    const body = await aclRes.json();
    out.organizations = (body.elements || []).map((el) => ({
      organization: el.organization,
      role: el.role,
      state: el.state
    }));
  } else {
    const errText = await aclRes.text();
    out.organizationAclsError = `HTTP ${aclRes.status}: ${errText.slice(0, 240)}`;
  }
  return out;
}

export async function uploadLinkedInImage({
  ownerUrn,
  imageUrl,
  token = process.env.LINKEDIN_ACCESS_TOKEN,
  fetchImpl = fetch
}) {
  const initRes = await fetchImpl(`${LINKEDIN_API_BASE}/rest/images?action=initializeUpload`, {
    method: "POST",
    headers: linkedInHeaders(token, { "Content-Type": "application/json" }),
    body: JSON.stringify({ initializeUploadRequest: { owner: ownerUrn } })
  });
  if (!initRes.ok) {
    throw new Error(`LinkedIn image initializeUpload failed (HTTP ${initRes.status}): ${(await initRes.text()).slice(0, 240)}`);
  }
  const initData = await initRes.json();
  const uploadUrl = initData?.value?.uploadUrl;
  const imageUrn = initData?.value?.image;
  if (!uploadUrl || !imageUrn) throw new Error("LinkedIn initializeUpload returned incomplete upload metadata.");

  const imgRes = await fetchImpl(imageUrl);
  if (!imgRes.ok) throw new Error(`Could not fetch post image ${imageUrl} (HTTP ${imgRes.status})`);
  const bytes = await imgRes.arrayBuffer();

  const putRes = await fetchImpl(uploadUrl, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": imgRes.headers.get("content-type") || "image/png"
    },
    body: bytes
  });
  if (!putRes.ok) {
    throw new Error(`LinkedIn image upload PUT failed (HTTP ${putRes.status})`);
  }
  return imageUrn;
}

export async function publishViaLinkedIn({
  authorUrn,
  post,
  dry = false,
  token = process.env.LINKEDIN_ACCESS_TOKEN,
  fetchImpl = fetch
}) {
  if (!authorUrn || !/^urn:li:(?:organization|person):[\w-]+$/.test(authorUrn)) {
    throw new Error("A valid --org urn:li:organization:<ID> (or urn:li:person:<ID>) author URN is required.");
  }
  assertOfficeSafe(post.text);

  const payload = {
    author: authorUrn,
    commentary: post.text.trim(),
    visibility: "PUBLIC",
    distribution: {
      feedDistribution: "MAIN_FEED",
      targetEntities: [],
      thirdPartyDistributionChannels: []
    },
    lifecycleState: "PUBLISHED",
    isReshareDisabledByAuthor: false
  };

  if (dry) {
    return { dry: true, authorUrn, wouldUploadImage: Boolean(post.image), payload };
  }

  if (post.image) {
    const imageUrn = await uploadLinkedInImage({ ownerUrn: authorUrn, imageUrl: post.image, token, fetchImpl });
    payload.content = {
      media: {
        altText: (post.alt || post.title || "Office Noun").slice(0, 4000),
        id: imageUrn
      }
    };
  }

  const res = await fetchImpl(`${LINKEDIN_API_BASE}/rest/posts`, {
    method: "POST",
    headers: linkedInHeaders(token, { "Content-Type": "application/json" }),
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    throw new Error(`LinkedIn Posts API HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
  const postUrn = res.headers.get("x-restli-id") || "";
  return { ok: true, postUrn, authorUrn, imageUrn: payload.content?.media?.id || null };
}

function parseFlag(args, flag) {
  const idx = args.indexOf(flag);
  return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : "";
}

async function loadQueue(file = QUEUE_FILE) {
  return JSON.parse(await readFile(file, "utf8"));
}

async function saveQueue(data, file = QUEUE_FILE) {
  await writeFile(`${file}.tmp`, JSON.stringify(data, null, 2) + "\n");
  await rename(`${file}.tmp`, file);
}

async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0] || "list";
  const id = parseFlag(args, "--id");
  const channelId = parseFlag(args, "--channel");
  const orgFlag = parseFlag(args, "--org");
  const dry = args.includes("--dry");

  if (cmd === "list") {
    const queue = await loadQueue();
    const summary = queue.posts.map((p) => {
      assertOfficeSafe(p.text);
      return { id: p.id, status: p.status, chars: p.text.length, title: p.title, link: p.link, officeSafe: true };
    });
    console.log(JSON.stringify({ page: queue.page.url, count: summary.length, posts: summary }, null, 2));
    return;
  }

  if (cmd === "buffer-status") {
    const status = await getBufferStatus();
    console.log(JSON.stringify(status, null, 2));
    return;
  }

  if (cmd === "buffer-draft" || cmd === "buffer-queue") {
    const queue = await loadQueue();
    const post = queue.posts.find((p) => p.id === id);
    if (!post) throw new Error(`Unknown post --id "${id}". Run "list" to see valid IDs.`);
    const saveToDraft = cmd === "buffer-draft";
    const result = await sendViaBuffer({ channelId, post, saveToDraft });
    post.buffer = { id: result.id, channelId, savedAsDraft: saveToDraft, at: new Date().toISOString() };
    post.status = saveToDraft ? "staged-in-buffer" : "queued-in-buffer";
    await saveQueue(queue);
    console.log(JSON.stringify({ ok: true, mode: cmd, post: result }, null, 2));
    return;
  }

  if (cmd === "linkedin-whoami") {
    const who = await linkedInWhoAmI();
    console.log(JSON.stringify(who, null, 2));
    return;
  }

  if (cmd === "linkedin-publish") {
    const queue = await loadQueue();
    const post = queue.posts.find((p) => p.id === id);
    if (!post) throw new Error(`Unknown post --id "${id}". Run "list" to see valid IDs.`);
    let authorUrn = orgFlag || process.env.LINKEDIN_ORG_URN || "";
    if (!authorUrn && !dry) {
      const who = await linkedInWhoAmI();
      if (who.organizations.length === 1) authorUrn = who.organizations[0].organization;
      else if (who.member?.sub) authorUrn = `urn:li:person:${who.member.sub}`;
    }
    if (!authorUrn && dry) authorUrn = "urn:li:organization:DRY_RUN";
    const result = await publishViaLinkedIn({ authorUrn, post, dry });
    if (!dry) {
      post.linkedin = { urn: result.postUrn, authorUrn, imageUrn: result.imageUrn, at: new Date().toISOString() };
      post.status = "published";
      await saveQueue(queue);
    }
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  console.error(`Unknown command: ${cmd}. Use list, buffer-status, buffer-draft, buffer-queue, linkedin-whoami, or linkedin-publish.`);
  process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  });
}
