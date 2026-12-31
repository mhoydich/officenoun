/* Office Cast · Interactive Office Frames (Farcaster-style safe mini-apps inside casts) · CC0
   Strictly DOM-only (createElement and textContent only, no raw HTML insertion). */

import { safeHttpsUrl, safeMediaUrl, yardUrl, DEVNET_NET } from "./protocol.js";

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

const KNOWN_CONTRACTS = {
  KT1QUWUbYFM7f47ZyUtXjxJVUv7GmeboUA6p: "Office Noun FA2 (81 lots)",
  KT1S3BkgEQsW62vqkuatueUhzcTqkTfb4EXs: "PointCast Profile Objects",
  KT19DHCY5S9x48npRyAhUCM2SyLWZMNh3yQ1: "PointCast Soulbound Seals",
  KT1UVn9CDToAbyoxARLPfNtVkvKgzCwuroy3: "PointCast Seals v2",
  KT1LP1oTBuudRubAYQDErH7i7mSwazVdohxh: "PointCast Visit Nouns",
  KT1JWNAKyiWVsbfNrHBQuuBDaGRBYqfehwdq: "PointCast Kennel Club",
};

/**
 * Render an interactive Office Frame card for a cast.
 * handlers: { myDid, onVote(castHash, optionIndex), fetchTezosToken(contract, tokenId), verifyDevnetTx(tx) }
 */
export function renderFrame(cast, handlers = {}) {
  const frame = cast?.frame;
  if (!frame || typeof frame !== "object") return null;

  if (frame.kind === "poll") return renderPollFrame(cast, handlers);
  if (frame.kind === "desk") return renderDeskFrame(frame);
  if (frame.kind === "tezos") return renderTezosFrame(frame, handlers);
  if (frame.kind === "chain") return renderChainFrame(frame, handlers);
  if (frame.kind === "link") return renderLinkFrame(frame);
  if (frame.kind === "game") return renderGameFrame(frame, handlers);
  return null;
}

function renderPollFrame(cast, handlers) {
  const poll = cast.poll || {
    question: cast.frame.question,
    options: cast.frame.options,
    counts: cast.frame.options.map(() => 0),
    total: 0,
    voters: new Map(),
  };
  const myVote = handlers.myDid ? poll.voters.get(handlers.myDid) : undefined;

  const card = el("div", "oc-frame oc-frame-poll");
  const head = el("div", "oc-frame-head");
  head.append(el("span", "oc-frame-kicker", "OFFICE FRAME · SIGNED POLL"));
  head.append(el("span", "oc-frame-meta", poll.total === 1 ? "1 signed vote" : `${poll.total} signed votes`));
  card.append(head);
  card.append(el("p", "oc-frame-title", poll.question));

  const list = el("div", "oc-poll-opts");
  poll.options.forEach((label, idx) => {
    const count = poll.counts[idx] || 0;
    const pct = poll.total > 0 ? Math.round((count / poll.total) * 100) : 0;
    const btn = el("button", "oc-poll-opt" + (myVote === idx ? " voted" : ""));
    btn.type = "button";
    btn.setAttribute("aria-pressed", myVote === idx ? "true" : "false");

    const bar = el("span", "oc-poll-bar");
    bar.style.width = pct + "%";
    const textWrap = el("span", "oc-poll-label", label);
    const stat = el("span", "oc-poll-pct", poll.total > 0 ? `${pct}% (${count})` : "vote");
    btn.append(bar, textWrap, stat);

    btn.addEventListener("click", () => {
      if (typeof handlers.onVote === "function") handlers.onVote(cast.hash, idx, btn);
    });
    list.append(btn);
  });

  card.append(list);
  const foot = el(
    "p",
    "oc-frame-foot",
    myVote !== undefined
      ? `your badge voted for “${poll.options[myVote]}”. 1 did:key = 1 vote (LWW).`
      : "tap an option to sign a vote with your badge. 1 did:key = 1 vote."
  );
  card.append(foot);
  return card;
}

function renderDeskFrame(frame) {
  const card = el("div", "oc-frame oc-frame-desk");
  const head = el("div", "oc-frame-head");
  head.append(el("span", "oc-frame-kicker", "OFFICE FRAME · OPEN DESK"));
  head.append(el("span", "oc-frame-meta", "/open/"));
  card.append(head);

  card.append(el("p", "oc-frame-title", `Desk open for: ${frame.job}`));
  if (frame.note) card.append(el("p", "oc-frame-summary", frame.note));

  const row = el("div", "oc-frame-actions");
  const a = el("a", "oc-btn oc-btn-sun", `take a desk · ${frame.job} →`);
  a.href = `/open/#desk=${encodeURIComponent(frame.job)}`;
  row.append(a);
  card.append(row);
  card.append(el("p", "oc-frame-foot", "link carries only the job name. you choose when to sit down."));
  return card;
}

function renderTezosFrame(frame, handlers) {
  const card = el("div", "oc-frame oc-frame-tezos");
  const head = el("div", "oc-frame-head");
  head.append(el("span", "oc-frame-kicker", "OFFICE FRAME · TEZOS MAINNET"));
  head.append(el("span", "oc-frame-meta", KNOWN_CONTRACTS[frame.contract] || frame.contract.slice(0, 10) + "…"));
  card.append(head);

  const body = el("div", "oc-tezos-body");
  const thumb = el("div", "oc-tezos-thumb");
  thumb.append(el("span", "oc-tezos-token-id", "#" + frame.tokenId));
  const info = el("div", "oc-tezos-info");
  const titleEl = el("p", "oc-frame-title", frame.label || `Token #${frame.tokenId}`);
  const metaEl = el("p", "oc-frame-summary", `${frame.contract.slice(0, 12)}…${frame.contract.slice(-6)} · token ${frame.tokenId}`);
  info.append(titleEl, metaEl);
  body.append(thumb, info);
  card.append(body);

  const actions = el("div", "oc-frame-actions");
  const inspectBtn = el("button", "oc-btn oc-btn-plain", "read on-chain metadata");
  inspectBtn.type = "button";
  const objkt = el("a", "oc-btn oc-btn-plain", "objkt ↗");
  objkt.href = `https://objkt.com/tokens/${encodeURIComponent(frame.contract)}/${encodeURIComponent(frame.tokenId)}`;
  objkt.target = "_blank";
  objkt.rel = "noopener noreferrer";
  const tzkt = el("a", "oc-btn oc-btn-plain", "tzkt ↗");
  tzkt.href = `https://tzkt.io/${encodeURIComponent(frame.contract)}/tokens/${encodeURIComponent(frame.tokenId)}`;
  tzkt.target = "_blank";
  tzkt.rel = "noopener noreferrer";
  actions.append(inspectBtn, objkt, tzkt);
  card.append(actions);

  const status = el("p", "oc-frame-foot", "read-only TzKT check. moves nothing and requests no wallet.");
  card.append(status);

  inspectBtn.addEventListener("click", async () => {
    if (typeof handlers.fetchTezosToken !== "function") return;
    inspectBtn.disabled = true;
    status.textContent = "checking api.tzkt.io…";
    try {
      const data = await handlers.fetchTezosToken(frame.contract, frame.tokenId);
      if (!data) {
        status.textContent = "token not found on TzKT right now.";
        inspectBtn.disabled = false;
        return;
      }
      if (data.name) titleEl.textContent = data.name;
      const bits = [];
      if (data.holdersCount != null) bits.push(`${data.holdersCount} holders`);
      if (data.totalSupply != null) bits.push(`supply ${data.totalSupply}`);
      if (data.description) bits.push(data.description.slice(0, 100));
      if (bits.length) metaEl.textContent = bits.join(" · ");
      const imgUrl = safeMediaUrl(data.image);
      if (imgUrl) {
        thumb.textContent = "";
        const img = document.createElement("img");
        img.src = imgUrl;
        img.alt = data.name || `Tezos token #${frame.tokenId}`;
        img.loading = "lazy";
        img.decoding = "async";
        thumb.append(img);
      }
      status.textContent = "verified read from Tezos mainnet (TzKT).";
      inspectBtn.textContent = "checked ✓";
    } catch {
      status.textContent = "TzKT didn't answer. try again in a moment.";
      inspectBtn.disabled = false;
    }
  });

  return card;
}

function renderChainFrame(frame, handlers) {
  const isDevnet = frame.network === DEVNET_NET;
  const card = el("div", "oc-frame oc-frame-chain");
  const head = el("div", "oc-frame-head");
  head.append(el("span", "oc-frame-kicker", isDevnet ? "OFFICE FRAME · POINTCAST DEVNET-2" : "OFFICE FRAME · PAPER CHAIN"));
  if (frame.block != null) head.append(el("span", "oc-frame-meta", `block ${frame.block.toLocaleString("en-US")}`));
  else if (frame.strip != null) head.append(el("span", "oc-frame-meta", `strip #${frame.strip}`));
  card.append(head);

  card.append(
    el(
      "p",
      "oc-frame-title",
      frame.label || (isDevnet ? `Devnet-2 transaction ${frame.tx ? frame.tx.slice(0, 12) + "…" : ""}` : `Paper Chain strip #${frame.strip}`)
    )
  );
  if (frame.tx) card.append(el("p", "oc-frame-mono", frame.tx));

  const actions = el("div", "oc-frame-actions");
  if (isDevnet && frame.tx) {
    const checkBtn = el("button", "oc-btn oc-btn-plain", "verify on devnet");
    checkBtn.type = "button";
    const yard = el("a", "oc-btn oc-btn-plain", "open Block Yard ↗");
    yard.href = yardUrl(frame.tx);
    yard.target = "_blank";
    yard.rel = "noopener noreferrer";
    actions.append(checkBtn, yard);

    const status = el("p", "oc-frame-foot", "test network · no value · may reset.");
    card.append(actions, status);

    checkBtn.addEventListener("click", async () => {
      if (typeof handlers.verifyDevnetTx !== "function") return;
      checkBtn.disabled = true;
      status.textContent = "asking pointcast-devnet…";
      try {
        const res = await handlers.verifyDevnetTx(frame.tx);
        if (res?.ok) {
          status.textContent = `included at block ${res.height?.toLocaleString("en-US") ?? "?"} (${res.status || "confirmed"}).`;
          checkBtn.textContent = "verified ✓";
        } else {
          status.textContent = res?.reason || "tx not found on current devnet state (devnets may reset).";
          checkBtn.disabled = false;
        }
      } catch {
        status.textContent = "devnet did not answer.";
        checkBtn.disabled = false;
      }
    });
    return card;
  }

  const pcLink = el("a", "oc-btn oc-btn-plain", "open the paper chain →");
  pcLink.href = "/paper-chain/";
  actions.append(pcLink);
  card.append(actions, el("p", "oc-frame-foot", "SHA-256 hash-linked strips verified in your browser."));
  return card;
}

function renderLinkFrame(frame) {
  const url = safeHttpsUrl(frame.url);
  if (!url) return null;
  const host = new URL(url).hostname;
  const card = el("div", "oc-frame oc-frame-link");
  const head = el("div", "oc-frame-head");
  head.append(el("span", "oc-frame-kicker", "OFFICE FRAME · LINK"));
  head.append(el("span", "oc-frame-meta", host));
  card.append(head);

  const a = el("a", "oc-frame-title oc-frame-link-a", frame.title);
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  card.append(a);
  if (frame.summary) card.append(el("p", "oc-frame-summary", frame.summary));
  return card;
}

const GAME_META = {
  sweep: { title: "Sweep the Sidewalk", tag: "FREE · NEW YEAR'S SHIFT", vault: false },
  midnights: { title: "Midnight Countdown Catch", tag: "FREE · 37 MIDNIGHTS", vault: false },
  cannon: { title: "Billion-Piece Confetti Cannon", tag: "CONFETTI HOLDER VAULT", vault: true },
  "crew-shift": { title: "Confetti Crew Night Shift", tag: "CONFETTI HOLDER VAULT", vault: true },
};

function renderGameFrame(frame, handlers) {
  const meta = GAME_META[frame.game] || { title: frame.game, tag: "OFFICE ARCADE", vault: false };
  const card = el("div", "oc-frame oc-frame-game" + (meta.vault ? " is-vault" : ""));
  const head = el("div", "oc-frame-head");
  head.append(el("span", "oc-frame-kicker", `OFFICE FRAME · ${meta.tag}`));
  if (meta.vault) head.append(el("span", "oc-pill", "holder vault game"));
  card.append(head);

  card.append(el("p", "oc-frame-title", `${frame.label || meta.title} — ${Number(frame.score).toLocaleString("en-US")} pts`));
  if (frame.detail) card.append(el("p", "oc-frame-summary", frame.detail));
  if (frame.wallet) {
    card.append(el("p", "oc-frame-mono", `Solana wallet: ${frame.wallet.slice(0, 6)}…${frame.wallet.slice(-6)}`));
  }

  const actions = el("div", "oc-frame-actions");
  const playBtn = el("button", "oc-btn oc-btn-sun oc-btn-sm", meta.vault ? "open holder game →" : "play this game →");
  playBtn.type = "button";
  playBtn.addEventListener("click", () => {
    if (typeof handlers.onPlayGame === "function") handlers.onPlayGame(frame.game);
  });
  actions.append(playBtn);

  const foot = el(
    "p",
    "oc-frame-foot",
    meta.vault
      ? "Score is self-reported by this badge. Playing unlocks only after verifying ≥ 1 CONFETTI (FGynw1…7GpR) on Solana."
      : "Open New Year's game — play right inside Office Cast and stamp your own score."
  );

  if (frame.wallet && typeof handlers.fetchConfettiBalance === "function") {
    const checkBtn = el("button", "oc-btn oc-btn-plain oc-btn-sm", "check CONFETTI on Solana");
    checkBtn.type = "button";
    checkBtn.addEventListener("click", async () => {
      checkBtn.disabled = true;
      foot.textContent = "checking Solana mainnet balance…";
      try {
        const res = await handlers.fetchConfettiBalance(frame.wallet);
        foot.textContent = res?.eligible
          ? `Read-only Solana check: holds ${Math.floor(res.balance).toLocaleString("en-US")} CONFETTI right now.`
          : "Read-only Solana check: 0 CONFETTI in this wallet right now.";
        checkBtn.textContent = "checked ✓";
      } catch {
        foot.textContent = "Solana check didn't answer. Try again in a moment.";
        checkBtn.disabled = false;
      }
    });
    actions.append(checkBtn);
  }

  card.append(actions, foot);
  return card;
}
