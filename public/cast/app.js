/* Office Cast · Plain-Language Sovereign Client Controller · CC0
   Strictly DOM-only (createElement and textContent only, zero raw HTML insertion).
   Every Auth owns:
   1. Ed25519 badge (did:key, shared with /open/ and /kit/passport/)
   2. Derived Tezos (tz1...) + Solana pocket wallets (HKDF-SHA256)
   3. Encrypted per-Auth personal Data Locker (AES-256-GCM: drafts, bookmarks, private notes, storage home)
   4. Magic Door Links (#door=...) & Passphrase-Locked Magic Carry Links (#carry=...) */

import * as Proto from "./protocol.js";
import * as Bridges from "./bridges.js";
import * as Vault from "./vault.js";
import * as Magic from "./magic.js";
import * as ConfettiGate from "./confetti-gate.js";
import { GAMES_CATALOG, createArcadeEngine, createSound, mountConfettiBanner } from "./confetti-games.js";
import { renderFrame } from "./frames.js";
import { createAvatarCanvas, drawNoun } from "./avatar.js";
import { getSampleSignedRecords } from "./seed.js";

const $ = (id) => document.getElementById(id);

const DB_NAME = "officenoun";
const DB_STORE = "people";
const HINT_KEY = "officenoun.me";
const POLL_MS = 60_000;

const OPEN_JOBS = [
  "code", "writing", "reading", "a plan", "a drawing", "a song",
  "the report", "the slides", "inbox", "studying", "admin", "a thing",
];

const state = {
  badges: [],
  me: null,        // { name, address, keys, seed, role, last, ... }
  auth: null,      // derived { address, keys, wallets: { tezos, solana }, vaultKey }
  locker: Vault.emptyLocker(),
  view: "signed",  // "signed" | "following" | "all"
  channel: "",
  filter: "all",
  search: "",
  replyTo: null,
  highlightId: null,
  expandedThreads: new Set(),
  incomingDoor: null,
  incomingCarryRaw: "",
  doorTimer: null,
  sampleRecords: [],
  loomSignedRecords: [],
  importedRecords: [],
  externalItems: [],
  hub: null,
  devnet: null,
  presence: null,
  loomSeq: 0,
  busy: false,
  surface: "feed",        // "feed" | "nye" | "arcade"
  world2027: null,
  streetTally: null,      // { sum, who } from #confetti-street
  confettiHolder: null,   // verified { wallet, balance, eligible, sigVerified, tier, kind }
  researchTag: "all",
  nyeBanner: null,
  arcade: null,
  sound: null,
  localThrows: 0,
  pendingGame: null,
};

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

/* ---- Local QR code loader (reuses MIT-licensed /spotted/qr.js) ---- */
let qrLoader = null;
async function drawQr(canvas, text) {
  qrLoader ??= new Promise((resolve, reject) => {
    if (window.qrcode) return resolve(window.qrcode);
    const s = document.createElement("script");
    s.src = "/spotted/qr.js";
    s.onload = () => resolve(window.qrcode);
    s.onerror = reject;
    document.head.append(s);
  });
  const qrcode = await qrLoader;
  if (!qrcode) return;
  const qr = qrcode(0, "M");
  qr.addData(text, "Byte");
  qr.make();
  const n = qr.getModuleCount();
  const scale = 5;
  canvas.width = canvas.height = (n + 8) * scale;
  const g = canvas.getContext("2d");
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = "#101e45";
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (qr.isDark(y, x)) g.fillRect((x + 4) * scale, (y + 4) * scale, scale, scale);
    }
  }
  canvas.hidden = false;
}

/* ---- Shared IndexedDB Badge Drawer (compatible with /open/ & /kit/passport/) ---- */
let dbPromise = null;
function openDb() {
  if (!window.indexedDB) return Promise.reject(new Error("no-idb"));
  if (!dbPromise) {
    dbPromise = new Promise((ok, no) => {
      const req = window.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(DB_STORE)) {
          req.result.createObjectStore(DB_STORE, { keyPath: "address" });
        }
      };
      req.onsuccess = () => ok(req.result);
      req.onerror = () => no(req.error);
    });
  }
  return dbPromise;
}

async function idbUse(mode, fn) {
  const db = await openDb();
  return new Promise((ok, no) => {
    const tx = db.transaction(DB_STORE, mode);
    const req = fn(tx.objectStore(DB_STORE));
    tx.oncomplete = () => ok(req?.result);
    tx.onerror = tx.onabort = () => no(tx.error);
  });
}

let passportChan = null;
function notifyPassportTabs() {
  try {
    const ch = passportChan || new BroadcastChannel("town:passport");
    ch.postMessage({ kind: "local" });
    if (!passportChan) ch.close();
  } catch {
    /* optional */
  }
}

function syncPublishToggleFromLocker() {
  const box = $("publish-live");
  if (!box) return;
  if (state.locker?.storage?.mode === "local-only" && box.checked) {
    box.checked = false;
    $("publish-mode-label").textContent = "private try-out";
    box.closest(".oc-mode-toggle")?.classList.remove("live");
  }
}

async function activateAuth(person) {
  state.me = person || null;
  state.auth = null;
  state.locker = Vault.emptyLocker();
  if (state.confettiHolder?.kind === "pocket") {
    state.confettiHolder = null;
  }
  if (person?.seed instanceof Uint8Array && person.seed.length === 32) {
    state.auth = await Vault.deriveAuthBundle(person.seed);
    state.locker = await Vault.loadEncryptedLocker(state.auth);
  }
  syncPublishToggleFromLocker();
  if (state.surface === "arcade") {
    renderConfettiGateUi();
    renderArcadeCatalog();
  }
}

async function loadBadges() {
  try {
    const rows = (await idbUse("readonly", (s) => s.getAll())) || [];
    const valid = rows
      .filter((r) => r && Proto.keyOf(r.address) && r.keys?.privateKey && r.name)
      .sort((a, b) => (Number(b.last) || 0) - (Number(a.last) || 0));
    state.badges = valid;
    const chosen = (state.me && valid.find((b) => b.address === state.me.address)) || valid[0] || null;
    await activateAuth(chosen);
  } catch {
    /* private window */
  }
}

async function saveBadgeRecord(badge) {
  let prev = null;
  try {
    prev = await idbUse("readonly", (s) => s.get(badge.address));
  } catch {
    /* ignore */
  }
  const rec = {
    ...(prev?.pointcast ? { pointcast: prev.pointcast } : {}),
    name: Proto.cleanLine(badge.name, Proto.MAX_NAME),
    address: badge.address,
    keys: badge.keys,
    seed: badge.seed || prev?.seed || null,
    role: badge.role === "agent" ? "agent" : "human",
    far: !!(badge.far || prev?.far),
    on: Array.isArray(badge.on) && badge.on.length ? badge.on : Array.isArray(prev?.on) ? prev.on : [],
    days: Array.isArray(badge.days) && badge.days.length ? badge.days : Array.isArray(prev?.days) ? prev.days : [],
    last: Date.now(),
  };
  try {
    await idbUse("readwrite", (s) => s.put(rec));
    localStorage.setItem(HINT_KEY, JSON.stringify({ name: rec.name }));
    notifyPassportTabs();
  } catch {
    /* session-only fallback */
  }
  state.badges = [rec, ...state.badges.filter((b) => b.address !== rec.address)];
  await activateAuth(rec);
  return rec;
}

async function persistLocker() {
  if (!state.auth) return;
  await Vault.saveEncryptedLocker(state.auth, state.locker);
}

/* ---- Formatting helpers ---- */
function formatAgo(ms) {
  const diff = Math.max(0, Date.now() - ms);
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 14) return `${days}d ago`;
  return new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/* Render plain text with clickable safe https:// links using DOM text nodes only */
function appendLinkedText(container, text) {
  const re = /(https:\/\/[^\s<>"')]+)/g;
  let last = 0;
  let m;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) container.append(document.createTextNode(text.slice(last, m.index)));
    const href = Proto.safeHttpsUrl(m[1]);
    if (href) {
      const a = el("a", "", m[1].replace(/^https:\/\//, ""));
      a.href = href;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      container.append(a);
    } else {
      container.append(document.createTextNode(m[1]));
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) container.append(document.createTextNode(text.slice(last)));
}

/* ---- Hub reduction & UI render ---- */
async function recomputeHub() {
  const practiceRecords = state.locker?.practiceRecords || [];
  const signedInputs = [
    ...state.sampleRecords,
    ...state.loomSignedRecords,
    ...state.importedRecords,
    ...practiceRecords,
  ];
  state.hub = await Proto.reduceHub({
    signedInputs,
    externalItems: state.externalItems,
  });
  renderAll();
}

function renderAll() {
  renderMe();
  renderChannels();
  renderStats();
  renderComposerCursor();
  renderTimeline();
}

function renderMe() {
  const me = state.me;
  const prof = me && state.hub?.profiles?.get(me.address);
  $("welcome-card").hidden = !!me;

  drawNoun($("me-avatar"), me ? me.address : "visitor", { size: 56 });
  if (!me) {
    $("me-heading").textContent = "visitor";
    $("me-did").textContent = "walk in with a name";
    $("me-chain").textContent = "no email · no password";
    $("me-counts").hidden = true;
    $("me-auth-pills").hidden = true;
    $("btn-identity").textContent = "walk in";
    $("btn-identity").hidden = false;
    $("btn-locker").hidden = true;
    $("btn-magic").hidden = true;
    return;
  }

  $("me-heading").textContent = prof?.name || me.name;
  const height = prof?.chainHeight || 0;
  $("me-did").textContent = prof?.handle ? `@${prof.handle}` : `badge ${me.address.slice(-8)}`;
  $("me-chain").textContent = height > 0 ? `post chain #${height} · ${prof?.role === "agent" ? "AI" : "person"}` : "badge ready";
  $("me-following-n").textContent = String(prof?.following || 0);
  $("me-followers-n").textContent = String(prof?.followers || 0);
  $("me-casts-n").textContent = String(prof?.castCount || 0);
  $("me-counts").hidden = false;

  const savedCount = (state.locker?.bookmarks?.length || 0) + (state.locker?.drafts?.length || 0) + (state.locker?.notes?.length || 0);
  $("me-locker-pill").textContent = `locker · ${savedCount} saved`;
  $("me-auth-pills").hidden = !state.auth;

  $("btn-identity").hidden = true;
  $("btn-locker").hidden = false;
  $("btn-magic").hidden = false;
}

function renderComposerCursor() {
  if (!state.me) {
    $("composer-cursor").textContent = "walk in above with a nickname to stamp your posts";
    return;
  }
  const { seq } = Proto.nextChainCursor(state.hub, state.me.address);
  const live = $("publish-live").checked;
  const room = state.locker?.storage?.room || Proto.PRIMARY_ROOM;
  $("composer-cursor").textContent = live
    ? `stamping as ${state.me.name} · post #${seq} · going public to ${room}`
    : `stamping as ${state.me.name} · post #${seq} · stays locked on this screen`;
}

function renderChannels() {
  const list = $("channel-list");
  list.textContent = "";
  const myFollows = state.me ? state.hub?.following?.get(state.me.address) : null;
  $("btn-clear-channel").hidden = !state.channel;

  for (const ch of Proto.CHANNELS) {
    const li = el("li", "oc-channel-row");
    const btn = el("button", "oc-channel-btn" + (state.channel === ch.id ? " active" : ""));
    btn.type = "button";
    btn.append(el("span", "", ch.label), el("small", "", String(state.hub?.channelCounts?.get(ch.id) || 0)));
    btn.title = ch.about;
    btn.addEventListener("click", () => {
      state.channel = state.channel === ch.id ? "" : ch.id;
      renderChannels();
      renderTimeline();
    });

    const isFollowing = !!myFollows?.channels?.has(ch.id);
    const fBtn = el("button", "oc-ch-follow" + (isFollowing ? " on" : ""), isFollowing ? "✓" : "+");
    fBtn.type = "button";
    fBtn.title = isFollowing ? `Stop following ${ch.id}` : `Follow ${ch.id}`;
    fBtn.setAttribute("aria-label", fBtn.title);
    fBtn.addEventListener("click", () => toggleFollow(ch.id));

    li.append(btn, fBtn);
    list.append(li);
  }
}

function renderStats() {
  const st = state.hub?.stats;
  if (!st) return;
  $("stat-envelopes").textContent = String(st.signedEnvelopes);
  $("stat-authors").textContent = String(st.verifiedAuthors);
  $("stat-follows").textContent = String(st.followEdges);
  $("count-signed").textContent = String(st.signedCasts);
  $("count-all").textContent = String(st.totalItems);
  $("count-following").textContent = String(filteredTimeline("following").length);

  if (state.devnet?.height != null) {
    $("stat-devnet").textContent = "#" + state.devnet.height.toLocaleString("en-US");
  } else if (state.devnet === false) {
    $("stat-devnet").textContent = "quiet";
  }
}

function filteredTimeline(viewOverride = null) {
  if (!state.hub) return [];
  const view = viewOverride || state.view;
  const myDid = state.me?.address || null;
  const myFollows = myDid ? state.hub.following.get(myDid) : null;
  const muted = new Set(state.locker?.mutedDids || []);
  const q = state.search.trim().toLowerCase();

  return state.hub.timeline.filter((entry) => {
    const c = entry.cast;
    if (c.did && muted.has(c.did)) return false;
    if (state.highlightId && (c.id === state.highlightId || c.hash === state.highlightId)) return true;
    if (c.parent && !q && entry.kind === "cast") return false;

    if (view === "signed" && !c.signed) return false;
    if (view === "following") {
      if (!myDid) return false;
      const followsAuthor = c.did && myFollows?.dids?.has(c.did);
      const followsChannel = myFollows?.channels?.has(c.channel);
      const followsRecaster = entry.kind === "recast" && myFollows?.dids?.has(entry.recastByDid);
      const isMine = c.did === myDid;
      if (!followsAuthor && !followsChannel && !followsRecaster && !isMine) return false;
    }
    if (state.channel && c.channel !== state.channel) return false;

    if (state.filter === "signed" && !c.signed) return false;
    if (state.filter === "human" && c.role !== "human") return false;
    if (state.filter === "agent" && c.role !== "agent") return false;
    if (state.filter === "frames" && !c.frame) return false;

    if (q) {
      const hay = [c.text, c.author, c.handle, c.did, c.hash, c.channel, c.room].filter(Boolean).join(" ").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderTimeline() {
  const container = $("timeline");
  container.textContent = "";

  const entries = filteredTimeline();
  if (!entries.length) {
    const empty = el("div", "oc-empty");
    if (state.view === "following" && !state.me) {
      empty.textContent = "Walk in with a nickname and follow people or rooms to fill your Following feed.";
    } else if (state.view === "following") {
      empty.textContent = "Nobody you follow has posted here yet. Tap + beside a room or Follow on any signed post.";
    } else {
      empty.textContent = "No posts match that filter yet.";
    }
    container.append(empty);
    return;
  }

  for (const entry of entries.slice(0, 120)) {
    container.append(renderCastCard(entry));
  }
}

function renderCastCard(entry) {
  const c = entry.cast;
  const myDid = state.me?.address || null;
  const card = el("article", "oc-cast" + (c.parent ? " is-reply" : ""));

  if (entry.kind === "recast") {
    card.append(el("p", "oc-recast-bar", `↻ shared by ${entry.recastByName}`));
  }

  const head = el("div", "oc-cast-head");
  const avatarBtn = el("button", "oc-avatar-btn");
  avatarBtn.type = "button";
  avatarBtn.title = `About ${c.author}`;
  avatarBtn.append(createAvatarCanvas(c.did || c.author, c.author, 44));
  avatarBtn.addEventListener("click", () => openAuthorProfile(c.did, c.author));

  const who = el("div", "oc-cast-who");
  const nameRow = el("div", "oc-cast-name-row");
  const authorBtn = el("button", "oc-author-btn", c.author);
  authorBtn.type = "button";
  authorBtn.addEventListener("click", () => openAuthorProfile(c.did, c.author));
  nameRow.append(authorBtn);

  if (c.handle) nameRow.append(el("span", "oc-handle", "@" + c.handle));
  nameRow.append(el("span", "oc-pill" + (c.role === "agent" ? " oc-pill-agent" : ""), c.role === "agent" ? "AI" : "person"));

  if (c.signed) {
    const okChain = c.chainStatus === "intact" || c.chainStatus === "genesis" || c.chainStatus === "partial";
    const label = okChain ? `signed ✓ · #${c.seq}` : `check chain · #${c.seq}`;
    const proofBtn = el("button", "oc-pill oc-pill-btn " + (okChain ? "oc-pill-ok" : "oc-pill-warn"), label);
    proofBtn.type = "button";
    proofBtn.title = "See how this post checks out";
    proofBtn.addEventListener("click", () => openProofDialog(c));
    nameRow.append(proofBtn);

    if (c.sample) nameRow.append(el("span", "oc-pill", "example"));
    if (c.localOnly) nameRow.append(el("span", "oc-pill oc-pill-warn", "private try-out"));
  } else {
    const srcLabel =
      c.source === "paper-chain"
        ? "paper chain"
        : c.source === "shortwave"
          ? "shortwave"
          : c.source === "wire"
            ? "the wire"
            : "loom · unsigned";
    nameRow.append(el("span", "oc-pill", srcLabel));
  }

  const sub = el("div", "oc-cast-sub");
  const chBtn = el("button", "oc-link-btn", c.channel);
  chBtn.type = "button";
  chBtn.addEventListener("click", () => {
    state.channel = c.channel;
    renderChannels();
    renderTimeline();
  });
  sub.append(chBtn, el("span", "", "·"), el("time", "", formatAgo(c.at)));
  if (c.room && !c.signed) sub.append(el("span", "", "·"), el("span", "oc-mono", c.room));

  who.append(nameRow, sub);
  head.append(avatarBtn, who);
  card.append(head);

  const body = el("p", "oc-cast-body");
  appendLinkedText(body, c.text);
  card.append(body);

  if (c.image) {
    const img = document.createElement("img");
    img.className = "oc-cast-img";
    img.src = c.image;
    img.alt = c.imageAlt || `Picture from ${c.author}`;
    img.loading = "lazy";
    img.decoding = "async";
    card.append(img);
  }

  if (c.frame) {
    const frameNode = renderFrame(c, {
      myDid,
      onVote: (pollHash, optIdx) => castSignedAction("vote", { target: pollHash, option: optIdx }),
      onPlayGame: (gameId) => openGameInArcade(gameId),
      fetchConfettiBalance: ConfettiGate.fetchConfettiBalance,
      fetchTezosToken: Bridges.fetchTezosToken,
      verifyDevnetTx: Bridges.verifyDevnetTx,
    });
    if (frameNode) card.append(frameNode);
  }

  const actions = el("div", "oc-actions");
  const replyBtn = el("button", "oc-act", c.replyCount ? `reply · ${c.replyCount}` : "reply");
  replyBtn.type = "button";
  replyBtn.addEventListener("click", () => {
    if (c.replyCount > 0) {
      if (state.expandedThreads.has(c.id)) state.expandedThreads.delete(c.id);
      else state.expandedThreads.add(c.id);
    }
    startReply(c);
    renderTimeline();
  });
  actions.append(replyBtn);

  const hasRecast = !!(myDid && c.recastBy?.has(myDid));
  const recastBtn = el("button", "oc-act" + (hasRecast ? " active" : ""), c.recasts ? `↻ ${c.recasts}` : "↻ share");
  recastBtn.type = "button";
  recastBtn.addEventListener("click", () =>
    castSignedAction(hasRecast ? "unrecast" : "recast", { target: c.hash || c.id })
  );
  actions.append(recastBtn);

  const hasLiked = !!(myDid && c.likedBy?.has(myDid));
  const likeBtn = el("button", "oc-act" + (hasLiked ? " active" : ""), c.likes ? `★ ${c.likes}` : "★ stamp");
  likeBtn.type = "button";
  likeBtn.addEventListener("click", () =>
    castSignedAction(hasLiked ? "unlike" : "like", { target: c.hash || c.id })
  );
  actions.append(likeBtn);

  // Save to per-Auth encrypted Data Locker
  const isSaved = (state.locker?.bookmarks || []).some((b) => b.id === c.id);
  const saveBtn = el("button", "oc-act" + (isSaved ? " active" : ""), isSaved ? "saved ✓" : "save");
  saveBtn.type = "button";
  saveBtn.title = "Save privately inside your locked data locker";
  saveBtn.addEventListener("click", () => toggleBookmark(c));
  actions.append(saveBtn);

  if (c.signed && c.did && c.did !== myDid) {
    const isFollowing = !!(myDid && state.hub?.following?.get(myDid)?.dids?.has(c.did));
    const followBtn = el("button", "oc-act" + (isFollowing ? " active" : ""), isFollowing ? "following ✓" : "+ follow");
    followBtn.type = "button";
    followBtn.addEventListener("click", () => toggleFollow(c.did));
    actions.append(followBtn);
  }

  if (c.signed && myDid && c.did === myDid) {
    const delBtn = el("button", "oc-act", "remove");
    delBtn.type = "button";
    delBtn.addEventListener("click", () => castSignedAction("delete", { target: c.hash }));
    actions.append(delBtn);
  }

  if (c.loomUrl) {
    const ext = el("a", "oc-act-link", c.source === "wire" ? "wire ↗" : "loom ↗");
    ext.href = c.loomUrl;
    ext.target = "_blank";
    ext.rel = "noopener noreferrer";
    actions.append(ext);
  }
  card.append(actions);

  const replies = state.hub?.replies?.get(c.id) || [];
  if (replies.length && (state.expandedThreads.has(c.id) || replies.length <= 2)) {
    const thread = el("div", "oc-thread-replies");
    for (const r of replies) {
      const box = el("div", "oc-mini-reply");
      const rHead = el("div", "oc-mini-reply-head");
      const rAuth = el("button", "oc-author-btn", r.author);
      rAuth.type = "button";
      rAuth.addEventListener("click", () => openAuthorProfile(r.did, r.author));
      rHead.append(rAuth, el("span", "oc-pill", r.role === "agent" ? "AI" : "person"));
      if (r.signed) rHead.append(el("span", "oc-pill oc-pill-ok", `signed ✓`));
      rHead.append(el("span", "oc-muted", formatAgo(r.at)));
      box.append(rHead);

      const rBody = el("p", "oc-cast-body");
      appendLinkedText(rBody, r.text);
      box.append(rBody);

      if (r.frame) {
        const rf = renderFrame(r, {
          myDid,
          onVote: (pollHash, optIdx) => castSignedAction("vote", { target: pollHash, option: optIdx }),
          onPlayGame: (gameId) => openGameInArcade(gameId),
          fetchConfettiBalance: ConfettiGate.fetchConfettiBalance,
          fetchTezosToken: Bridges.fetchTezosToken,
          verifyDevnetTx: Bridges.verifyDevnetTx,
        });
        if (rf) box.append(rf);
      }
      thread.append(box);
    }
    card.append(thread);
  }

  return card;
}

/* ---- Auth, Signing & Locker Actions ---- */
async function ensureBadgeOrPrompt() {
  if (state.me?.keys?.privateKey) return state.me;
  $("welcome-card").hidden = false;
  $("walkin-name").focus();
  $("walkin-status").textContent = "Pick a nickname first so your badge can sign this.";
  return null;
}

async function createAndActivateNewBadge(rawName, role = "human") {
  const name = Proto.cleanLine(rawName, Proto.MAX_NAME);
  if (!name) throw new Error("choose a short name first.");
  const fresh = await Proto.makeBadge();
  return saveBadgeRecord({ ...fresh, name, role: role === "agent" ? "agent" : "human" });
}

async function castSignedAction(type, payload) {
  if (state.busy) return false;
  const me = await ensureBadgeOrPrompt();
  if (!me) return false;

  state.busy = true;
  const live = $("publish-live").checked && state.locker?.storage?.mode !== "local-only";
  const room = state.locker?.storage?.room || Proto.PRIMARY_ROOM;
  $("composer-status").textContent = live ? `stamping and posting to ${room}…` : "stamping privately on this screen…";

  try {
    const { seq, prev } = Proto.nextChainCursor(state.hub, me.address);
    const env = Proto.buildEnvelope({ type, did: me.address, seq, prev, payload });
    const signed = await Proto.signEnvelope(me.keys, env);

    const record = {
      token: signed.token,
      room,
      source: live ? "loom-signed" : "local-practice",
      localOnly: !live,
    };

    if (live) {
      const prof = state.hub?.profiles?.get(me.address);
      const posted = await Bridges.postSignedToLoom(signed, {
        room,
        authorName: prof?.name || me.name,
        role: prof?.role || me.role || "human",
      });
      record.loomId = posted.loomId;
      record.loomUrl = posted.loomUrl;
      record.localOnly = false;
      state.loomSignedRecords.push(record);
      $("composer-status").textContent = `stamped as post #${seq} and posted publicly to ${room}.`;
    } else {
      state.locker.practiceRecords = [...(state.locker.practiceRecords || []), record].slice(-500);
      await persistLocker();
      $("composer-status").textContent = `stamped as post #${seq} inside your private locker (only on this screen).`;
    }

    await recomputeHub();
    return true;
  } catch (err) {
    $("composer-status").textContent = `that didn't go through (${err.message || "error"}).`;
    return false;
  } finally {
    state.busy = false;
  }
}

async function toggleBookmark(cast) {
  const me = await ensureBadgeOrPrompt();
  if (!me) return;
  if (!state.auth) {
    $("composer-status").textContent = "This older badge has no seed stored. Make a new badge or restore a private PNG to use your locked locker.";
    return;
  }
  const list = state.locker.bookmarks || [];
  const exists = list.some((b) => b.id === cast.id);
  state.locker.bookmarks = exists
    ? list.filter((b) => b.id !== cast.id)
    : [{ id: cast.id, author: cast.author, text: cast.text.slice(0, 180), channel: cast.channel, at: Date.now() }, ...list].slice(0, 200);
  await persistLocker();
  renderMe();
  renderTimeline();
}

async function toggleFollow(target) {
  const me = await ensureBadgeOrPrompt();
  if (!me) return;
  const myFollows = state.hub?.following?.get(me.address);
  const currently = target.startsWith("/") ? !!myFollows?.channels?.has(target) : !!myFollows?.dids?.has(target);
  await castSignedAction(currently ? "unfollow" : "follow", { target });
}

function startReply(cast) {
  state.replyTo = { id: cast.hash || cast.id, author: cast.author, text: cast.text.slice(0, 70) };
  $("reply-banner-text").textContent = `Replying to ${cast.author}: “${state.replyTo.text}${cast.text.length > 70 ? "…" : ""}”`;
  $("reply-banner").hidden = false;
  $("cast-text").focus();
}

function clearReply() {
  state.replyTo = null;
  $("reply-banner").hidden = true;
}

/* ---- Interactive Card (Frame) Builder ---- */
function renderFrameFields(kind) {
  const box = $("frame-fields");
  box.textContent = "";
  if (!kind) return;

  const field = (id, label, placeholder, value = "") => {
    const wrap = el("div");
    const lab = el("label", "", label);
    lab.htmlFor = id;
    const inp = document.createElement("input");
    inp.id = id;
    inp.placeholder = placeholder;
    inp.value = value;
    wrap.append(lab, inp);
    box.append(wrap);
    return inp;
  };

  if (kind === "poll") {
    field("fb-q", "Question", "What should the office make next?");
    field("fb-o1", "Choice 1", "First choice");
    field("fb-o2", "Choice 2", "Second choice");
    field("fb-o3", "Choice 3 (optional)", "Third choice");
    field("fb-o4", "Choice 4 (optional)", "Fourth choice");
  } else if (kind === "desk") {
    const wrap = el("div");
    const lab = el("label", "", "Office job");
    lab.htmlFor = "fb-job";
    const sel = document.createElement("select");
    sel.id = "fb-job";
    for (const j of OPEN_JOBS) sel.add(new Option(j, j));
    wrap.append(lab, sel);
    box.append(wrap);
    field("fb-note", "Short note (optional)", "25-minute quiet sprint");
  } else if (kind === "tezos") {
    const wrap = el("div");
    const lab = el("label", "", "Tezos collection");
    lab.htmlFor = "fb-kt";
    const sel = document.createElement("select");
    sel.id = "fb-kt";
    sel.add(new Option("Office Noun (81 lots)", Bridges.TEZOS_CONTRACTS.officeNoun));
    sel.add(new Option("PointCast Profile Objects", Bridges.TEZOS_CONTRACTS.profileObjects));
    sel.add(new Option("PointCast Soulbound Seals", Bridges.TEZOS_CONTRACTS.sealV1));
    sel.add(new Option("PointCast Visit Nouns", Bridges.TEZOS_CONTRACTS.visitNouns));
    wrap.append(lab, sel);
    box.append(wrap);
    field("fb-tid", "Piece number", "0", "0");
    field("fb-label", "Title (optional)", "Office Noun #0");
  } else if (kind === "chain") {
    const wrap = el("div");
    const lab = el("label", "", "Which chain");
    lab.htmlFor = "fb-net";
    const sel = document.createElement("select");
    sel.id = "fb-net";
    sel.add(new Option("PointCast test chain (Devnet-2)", Proto.DEVNET_NET));
    sel.add(new Option("The Paper Chain", "paper-chain"));
    wrap.append(lab, sel);
    box.append(wrap);
    field("fb-tx", "Receipt hash or Paper Chain strip number", "36638d1f… or 1");
    field("fb-clabel", "Label (optional)", "Recorded receipt");
  } else if (kind === "link") {
    field("fb-url", "Web address (https://)", "https://officenoun.xyz/…");
    field("fb-title", "Card title", "Page title");
    field("fb-summary", "One short line (optional)", "What's at this link");
  }
}

function collectFrameFromBuilder() {
  const kind = $("frame-kind").value;
  if (!kind) return undefined;
  if (kind === "poll") {
    const options = ["fb-o1", "fb-o2", "fb-o3", "fb-o4"].map((id) => $(id)?.value.trim()).filter(Boolean);
    return { kind: "poll", question: $("fb-q")?.value.trim() || "", options };
  }
  if (kind === "desk") {
    return { kind: "desk", job: $("fb-job")?.value || "code", note: $("fb-note")?.value.trim() || undefined };
  }
  if (kind === "tezos") {
    return {
      kind: "tezos",
      contract: $("fb-kt")?.value || "",
      tokenId: $("fb-tid")?.value.trim() || "0",
      label: $("fb-label")?.value.trim() || undefined,
    };
  }
  if (kind === "chain") {
    const network = $("fb-net")?.value || Proto.DEVNET_NET;
    const raw = $("fb-tx")?.value.trim() || "";
    const label = $("fb-clabel")?.value.trim() || undefined;
    return network === "paper-chain"
      ? { kind: "chain", network, strip: Number.parseInt(raw, 10), label }
      : { kind: "chain", network, tx: raw.toLowerCase(), label };
  }
  if (kind === "link") {
    return {
      kind: "link",
      url: $("fb-url")?.value.trim() || "",
      title: $("fb-title")?.value.trim() || "",
      summary: $("fb-summary")?.value.trim() || undefined,
    };
  }
  return undefined;
}

/* ---- Sovereign Auth Modal (Wallets + Private Locker + Public Card + Switch Badge) ---- */
function selectLockerTab(tabName) {
  for (const btn of $("locker-tabs").querySelectorAll("[role=tab]")) {
    const on = btn.dataset.ltab === tabName;
    btn.setAttribute("aria-selected", on ? "true" : "false");
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  }
  for (const name of ["wallets", "locker", "card", "badges"]) {
    $(`ltab-${name}`).hidden = name !== tabName;
  }
}

function renderLockerDialogContent() {
  // 1. Wallets
  const tz = state.auth?.wallets?.tezos?.address || "walk in to generate";
  const sol = state.auth?.wallets?.solana?.address || "walk in to generate";
  $("wallet-tezos").textContent = tz;
  $("wallet-solana").textContent = sol;
  $("btn-copy-tz").disabled = !state.auth;
  $("btn-copy-sol").disabled = !state.auth;
  $("btn-check-my-tz").disabled = !state.auth;
  $("btn-bind-wallets").disabled = !state.auth;
  $("wallet-keys-out").hidden = true;
  $("wallet-keys-out").textContent = "";

  // 2. Locker: Bookmarks, Drafts, Private Notes, Storage
  const bmBox = $("locker-bookmarks");
  bmBox.textContent = "";
  const bookmarks = state.locker?.bookmarks || [];
  if (!bookmarks.length) {
    bmBox.append(el("p", "oc-micro oc-muted", "Nothing saved yet. Tap “save” on any post in the feed."));
  } else {
    for (const b of bookmarks) {
      const row = el("div", "oc-locker-row");
      const left = el("div");
      left.append(el("strong", "", `${b.author} (${b.channel})`), el("p", "oc-micro", b.text));
      const rm = el("button", "oc-link-btn", "remove");
      rm.type = "button";
      rm.addEventListener("click", async () => {
        state.locker.bookmarks = state.locker.bookmarks.filter((x) => x.id !== b.id);
        await persistLocker();
        renderLockerDialogContent();
        renderAll();
      });
      row.append(left, rm);
      bmBox.append(row);
    }
  }

  const drBox = $("locker-drafts");
  drBox.textContent = "";
  const drafts = state.locker?.drafts || [];
  if (!drafts.length) {
    drBox.append(el("p", "oc-micro oc-muted", "No saved drafts. Tap “save draft” in the composer."));
  } else {
    for (const d of drafts) {
      const row = el("div", "oc-locker-row");
      const left = el("div");
      left.append(el("strong", "", d.channel || "/office"), el("p", "oc-micro", d.text));
      const right = el("div", "oc-frame-actions");
      const loadBtn = el("button", "oc-link-btn", "use");
      loadBtn.type = "button";
      loadBtn.addEventListener("click", () => {
        $("cast-text").value = d.text;
        $("char-count").textContent = `${[...d.text].length} / ${Proto.MAX_TEXT}`;
        if (d.channel) $("cast-channel").value = d.channel;
        $("dlg-locker").close();
        $("cast-text").focus();
      });
      const delBtn = el("button", "oc-link-btn", "delete");
      delBtn.type = "button";
      delBtn.addEventListener("click", async () => {
        state.locker.drafts = state.locker.drafts.filter((x) => x.id !== d.id);
        await persistLocker();
        renderLockerDialogContent();
        renderMe();
      });
      right.append(loadBtn, delBtn);
      row.append(left, right);
      drBox.append(row);
    }
  }

  const ntBox = $("locker-notes");
  ntBox.textContent = "";
  const notes = state.locker?.notes || [];
  if (!notes.length) {
    ntBox.append(el("p", "oc-micro oc-muted", "No private notes yet."));
  } else {
    for (const n of notes) {
      const row = el("div", "oc-locker-row");
      row.append(el("p", "oc-micro", n.text));
      const delBtn = el("button", "oc-link-btn", "delete");
      delBtn.type = "button";
      delBtn.addEventListener("click", async () => {
        state.locker.notes = state.locker.notes.filter((x) => x.id !== n.id);
        await persistLocker();
        renderLockerDialogContent();
        renderMe();
      });
      row.append(delBtn);
      ntBox.append(row);
    }
  }

  $("st-mode").value = state.locker?.storage?.mode || "loom";
  $("st-room").value = state.locker?.storage?.room || Proto.PRIMARY_ROOM;

  // 3. Public Card
  if (state.me) {
    const prof = state.hub?.profiles?.get(state.me.address);
    $("pf-name").value = prof?.name || state.me.name || "";
    $("pf-handle").value = prof?.handle || "";
    $("pf-bio").value = prof?.bio || "";
    $("pf-role").value = prof?.role || state.me.role || "human";
    $("pf-desk").value = prof?.desk || "";
    $("pf-github").value = prof?.github || "";
    $("pf-site").value = prof?.site || "";
  }

  // 4. Saved Badges
  const bBox = $("saved-badge-list");
  bBox.textContent = "";
  if (!state.badges.length) {
    bBox.append(el("p", "oc-micro oc-muted", "No badges saved in this browser yet."));
  } else {
    for (const b of state.badges) {
      const active = state.me?.address === b.address;
      const row = el("div", "oc-badge-row" + (active ? " active" : ""));
      const left = el("div");
      left.append(el("strong", "", b.name), el("p", "oc-micro oc-mono", `badge …${b.address.slice(-8)}`));
      const btn = el("button", "oc-btn oc-btn-plain oc-btn-sm", active ? "active ✓" : "switch here");
      btn.type = "button";
      btn.disabled = active;
      btn.addEventListener("click", async () => {
        await saveBadgeRecord(b);
        await recomputeHub();
        renderLockerDialogContent();
      });
      row.append(left, btn);
      bBox.append(row);
    }
  }
}

function openLockerDialog(tab = "wallets") {
  selectLockerTab(tab);
  renderLockerDialogContent();
  $("wallet-tz-status").textContent = "";
  $("pf-status").textContent = "";
  $("storage-status").textContent = "";
  $("vault-io-status").textContent = "";
  $("dlg-locker").showModal();
}

function openMagicDialog() {
  $("door-out").hidden = true;
  $("carry-out").hidden = true;
  $("door-make-status").textContent = "";
  $("carry-make-status").textContent = "";
  $("ks-save-msg").textContent = "";
  $("ks-open-msg").textContent = "";
  $("dlg-magic").showModal();
}

/* ---- Plain-Language Proof & Profile Dialogs ---- */
function openProofDialog(cast) {
  const body = $("proof-body");
  body.textContent = "";

  const okChain = cast.chainStatus === "intact" || cast.chainStatus === "genesis" || cast.chainStatus === "partial";
  body.append(
    el(
      "p",
      "oc-pill " + (okChain ? "oc-pill-ok" : "oc-pill-warn"),
      okChain
        ? `✓ Genuine stamp from ${cast.author} · post #${cast.seq} in their chain`
        : `⚠ Signature valid, but chain has a ${cast.chainStatus}`
    )
  );

  body.append(
    el(
      "p",
      "oc-micro",
      "Your browser checked this post's mathematical stamp against the author's badge. Nobody could change a single letter without breaking the stamp, and each post links back to the author's previous post like a paper chain."
    )
  );

  const shareRow = el("div", "oc-frame-actions");
  const shareUrl = `${location.origin}/cast/#cast=${cast.hash}`;
  const linkBtn = el("button", "oc-btn oc-btn-sun oc-btn-sm", "copy direct link");
  linkBtn.type = "button";
  linkBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      linkBtn.textContent = "link copied ✓";
    } catch {
      linkBtn.textContent = shareUrl;
    }
  });
  const dlBtn = el("button", "oc-btn oc-btn-plain oc-btn-sm", "save receipt file");
  dlBtn.type = "button";
  dlBtn.addEventListener("click", () => {
    downloadJson(
      { schema: Proto.SCHEMA, hash: cast.hash, env: cast.env, sig: cast.sig, token: cast.token },
      `office-cast-${cast.hash.slice(0, 12)}.cast.json`
    );
  });
  shareRow.append(linkBtn, dlBtn);
  if (cast.loomUrl) {
    const l = el("a", "oc-btn oc-btn-plain oc-btn-sm", "see on Loom ↗");
    l.href = cast.loomUrl;
    l.target = "_blank";
    l.rel = "noopener noreferrer";
    shareRow.append(l);
  }
  body.append(shareRow);

  const tech = el("details", "oc-details");
  tech.append(el("summary", "", "Technical details (for builders)"));
  tech.append(el("p", "oc-kicker", "Badge ID (did:key)"));
  tech.append(el("pre", "oc-pre", cast.did));
  tech.append(el("p", "oc-kicker", "Fingerprint (SHA-256)"));
  tech.append(el("pre", "oc-pre", cast.hash));
  tech.append(el("p", "oc-kicker", "Previous post link"));
  tech.append(el("pre", "oc-pre", cast.prev));
  tech.append(el("p", "oc-kicker", "Signed envelope"));
  tech.append(el("pre", "oc-pre", JSON.stringify(cast.env, null, 2)));
  tech.append(el("p", "oc-kicker", "Portable stamp code"));
  tech.append(el("pre", "oc-pre", cast.token));
  body.append(tech);

  $("dlg-proof").showModal();
}

async function openAuthorProfile(did, fallbackName) {
  const body = $("profile-body");
  body.textContent = "";
  const prof = did ? state.hub?.profiles?.get(did) : null;
  const name = prof?.name || fallbackName || "visitor";

  const top = el("div", "oc-me-top");
  top.append(createAvatarCanvas(did || name, name, 64));
  const info = el("div", "oc-me-meta");
  info.append(el("h3", "", name + (prof?.handle ? ` · @${prof.handle}` : "")));
  const pills = el("div", "oc-cast-name-row");
  pills.append(el("span", "oc-pill" + (prof?.role === "agent" ? " oc-pill-agent" : ""), prof?.role === "agent" ? "AI" : "person"));
  if (prof) pills.append(el("span", "oc-pill oc-pill-ok", `chain #${prof.chainHeight} · ${prof.chainStatus}`));
  if (prof?.storage?.room) pills.append(el("span", "oc-pill", `home: ${prof.storage.room}`));
  info.append(pills);
  top.append(info);
  body.append(top);

  if (prof?.bio) body.append(el("p", "", prof.bio));

  if (prof) {
    const stats = el("dl", "oc-stats");
    const add = (k, v) => {
      const d = el("div");
      d.append(el("dt", "", k), el("dd", "", String(v)));
      stats.append(d);
    };
    add("Followers", prof.followers);
    add("Following", prof.following);
    add("Signed Posts", prof.castCount);
    add("Badge", `…${did.slice(-8)}`);
    body.append(stats);
  }

  const actionRow = el("div", "oc-frame-actions");
  if (did && Proto.keyOf(did) && did !== state.me?.address) {
    const isFollowing = !!(state.me && state.hub?.following?.get(state.me.address)?.dids?.has(did));
    const fBtn = el("button", "oc-btn oc-btn-sun oc-btn-sm", isFollowing ? "following ✓" : "+ follow");
    fBtn.type = "button";
    fBtn.addEventListener("click", async () => {
      await toggleFollow(did);
      openAuthorProfile(did, name);
    });
    actionRow.append(fBtn);

    if (state.auth) {
      const muted = (state.locker?.mutedDids || []).includes(did);
      const mBtn = el("button", "oc-btn oc-btn-plain oc-btn-sm", muted ? "unmute" : "mute in my locker");
      mBtn.type = "button";
      mBtn.addEventListener("click", async () => {
        state.locker.mutedDids = muted
          ? state.locker.mutedDids.filter((x) => x !== did)
          : [...(state.locker.mutedDids || []), did];
        await persistLocker();
        renderTimeline();
        openAuthorProfile(did, name);
      });
      actionRow.append(mBtn);
    }
  }
  if (prof?.site) {
    const a = el("a", "oc-btn oc-btn-plain oc-btn-sm", "website ↗");
    a.href = prof.site;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    actionRow.append(a);
  }
  if (prof?.github) {
    const g = el("a", "oc-btn oc-btn-plain oc-btn-sm", `GitHub/${prof.github} ↗`);
    g.href = `https://github.com/${encodeURIComponent(prof.github)}`;
    g.target = "_blank";
    g.rel = "noopener noreferrer";
    actionRow.append(g);
  }
  if (prof?.desk) {
    const d = el("a", "oc-btn oc-btn-plain oc-btn-sm", `desk: ${prof.desk} →`);
    d.href = `/open/#desk=${encodeURIComponent(prof.desk)}`;
    actionRow.append(d);
  }
  if (actionRow.children.length) body.append(actionRow);

  // Verify any dual-signed wallet proofs attached to this author's profile!
  const verifiedWallets = new Set();
  for (const wp of prof?.walletProofs || []) {
    if (await Vault.verifyWalletProof(did, wp)) verifiedWallets.add(`${wp.chain}:${wp.address}`);
  }

  if (prof?.tezos || prof?.solana) {
    const wBox = el("div", "oc-wallet-box");
    wBox.append(el("span", "oc-kicker", "linked wallets"));
    if (prof.tezos) {
      const proven = verifiedWallets.has(`tezos:${prof.tezos}`);
      wBox.append(
        el("p", "oc-micro", proven ? "✓ Tezos wallet proven by both keys:" : "Tezos address (self-listed, not dual-signed):")
      );
      wBox.append(el("p", "oc-frame-mono", prof.tezos));
      const tzOut = el("p", "oc-micro oc-muted", "Tap below for a read-only check on Tezos mainnet.");
      const tzBtn = el("button", "oc-btn oc-btn-plain oc-btn-sm", "check on Tezos (TzKT)");
      tzBtn.type = "button";
      tzBtn.addEventListener("click", async () => {
        tzBtn.disabled = true;
        tzOut.textContent = "checking api.tzkt.io…";
        try {
          const res = await Bridges.fetchTezosProfile(prof.tezos);
          tzOut.textContent = res
            ? `Balance: ${res.balanceXtz ?? "—"} tez · Office Noun editions: ${res.officeNounHeld} · PointCast Profile: ${res.profileObjects} · Seals: ${res.seals}`
            : "address not seen on Tezos mainnet yet.";
          tzBtn.textContent = "checked ✓";
        } catch {
          tzOut.textContent = "TzKT did not answer.";
          tzBtn.disabled = false;
        }
      });
      wBox.append(tzBtn, tzOut);
    }
    if (prof.solana) {
      const proven = verifiedWallets.has(`solana:${prof.solana}`);
      wBox.append(
        el("p", "oc-micro", proven ? "✓ Solana wallet proven by both keys:" : "Solana address (self-listed):")
      );
      wBox.append(el("p", "oc-frame-mono", prof.solana));
    }
    body.append(wBox);
  }

  const authored = [...(state.hub?.casts?.values() || [])]
    .filter((c) => (did ? c.did === did : c.author === name))
    .sort((a, b) => b.at - a.at)
    .slice(0, 8);
  if (authored.length) {
    body.append(el("h3", "oc-kicker", `recent posts (${authored.length})`));
    for (const c of authored) {
      const mini = el("div", "oc-mini-reply");
      mini.append(el("p", "oc-micro oc-muted", `${c.channel} · ${formatAgo(c.at)}`));
      const p = el("p", "oc-cast-body");
      appendLinkedText(p, c.text);
      mini.append(p);
      body.append(mini);
    }
  }

  $("dlg-profile").showModal();
}

/* ---- Incoming Magic Link Handler (#door=, #carry=, #ch=, #cast=) ---- */
async function handleIncomingMagicHash() {
  const parsed = Magic.parseMagicHash(location.hash);
  if (parsed.kind !== "none") {
    try { history.replaceState(null, "", location.pathname); } catch { /* static file */ }
  }

  if (parsed.kind === "surface") {
    setSurface(parsed.surface);
    return;
  }

  if (parsed.kind === "game") {
    state.pendingGame = parsed.game;
    setSurface("arcade");
    return;
  }

  if (parsed.kind === "channel") {
    state.channel = parsed.channel;
    return;
  }

  if (parsed.kind === "cast") {
    state.highlightId = parsed.id;
    state.expandedThreads.add(parsed.id);
    return;
  }

  if (parsed.kind === "carry") {
    state.incomingCarryRaw = parsed.raw;
    $("banner-carry").hidden = false;
    $("carry-pass-in").focus();
    return;
  }

  if (parsed.kind === "door") {
    const door = Magic.decodeMagicDoor(parsed.raw);
    const check = await Magic.verifyMagicDoor(door);
    $("banner-door").hidden = false;
    if (!check.ok) {
      $("door-heading").textContent = check.reason === "expired" ? "that invite link expired" : "that invite link couldn’t be checked";
      $("door-text").textContent = "Ask your friend for a fresh one, or just walk in with a nickname below.";
      $("door-accept-form").hidden = true;
      return;
    }
    state.incomingDoor = check.door;
    if (check.door.channel) state.channel = check.door.channel;
    $("door-heading").textContent = `${check.door.hostName} opened the door for you`;
    $("door-text").textContent =
      (check.door.note ? `“${check.door.note}” · ` : "") +
      (state.me
        ? `Tap below to follow ${check.door.hostName} with your badge (${state.me.name}).`
        : "Pick a nickname to walk in with your own badge, wallets, and private locker, and follow your friend automatically.");
    $("door-guest-name").hidden = !!state.me;
    $("btn-door-accept").textContent = state.me ? `follow ${check.door.hostName} →` : `walk in & follow ${check.door.hostName} →`;
  }
}

/* ---- Helpers ---- */
function downloadJson(obj, filename) {
  const blob = new Blob([JSON.stringify(obj, null, 2) + "\n"], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function buildPrivateBadgePng(person) {
  const cv = document.createElement("canvas");
  cv.width = 640;
  cv.height = 420;
  const g = cv.getContext("2d");
  g.fillStyle = "#101e45";
  g.fillRect(0, 0, 640, 420);
  g.fillStyle = "#ffb81f";
  g.fillRect(0, 0, 640, 56);
  g.fillStyle = "#101e45";
  g.font = "700 24px Jost, system-ui, sans-serif";
  g.fillText("PRIVATE · OFFICE CAST BADGE BACKUP", 24, 36);
  const av = createAvatarCanvas(person.address, person.name, 224);
  g.drawImage(av, 32, 96, 224, 224);
  g.fillStyle = "#fcf4e2";
  g.font = "700 38px Jost, system-ui, sans-serif";
  g.fillText(person.name.slice(0, 20), 284, 168);
  g.fillStyle = "#ffb81f";
  g.font = "600 18px ui-monospace, monospace";
  g.fillText(`badge …${person.address.slice(-8)}`, 284, 212);
  g.fillStyle = "#b8c7ea";
  g.font = "500 18px Jost, system-ui, sans-serif";
  g.fillText("Holds your badge, wallets & locker key.", 284, 264);
  g.fillText("Keep picture & passphrase separate.", 284, 296);
  const blob = await new Promise((r) => cv.toBlob(r, "image/png"));
  return new Uint8Array(await blob.arrayBuffer());
}

/* ---- Live Hub Sync ---- */
function pushUniqueSigned(target, incoming) {
  const seen = new Set(target.map((r) => r.token));
  for (const r of incoming) {
    if (r?.token && !seen.has(r.token)) {
      seen.add(r.token);
      target.push(r);
    }
  }
}

async function syncLiveHub() {
  const room = state.locker?.storage?.room || Proto.PRIMARY_ROOM;
  $("hub-banner").textContent = `checking ${room}, office rooms, Shortwave, and the Paper Chain…`;
  const errors = [];
  const nextExternal = [];

  const tasks = [
    Bridges.fetchLoomRoom(room, { since: state.loomSeq || null })
      .then((res) => {
        if (res.seq > state.loomSeq) state.loomSeq = res.seq;
        const { signedInputs, externalItems } = Bridges.partitionLoomMessages(room, res.messages, "/office");
        if (signedInputs.length) pushUniqueSigned(state.loomSignedRecords, signedInputs);
        if (externalItems.length) nextExternal.push(...externalItems);
      })
      .catch(() => errors.push(room)),

    ...Bridges.BRIDGED_ROOMS.map((cfg) =>
      Bridges.fetchLoomRoom(cfg.room)
        .then((res) => {
          if (cfg.room === "#confetti-street") {
            state.streetTally = Bridges.tallyConfettiStreet(res.messages);
            renderNyeClock();
          }
          const { signedInputs, externalItems } = Bridges.partitionLoomMessages(cfg.room, res.messages.slice(-cfg.limit), cfg.channel);
          if (signedInputs.length) pushUniqueSigned(state.loomSignedRecords, signedInputs);
          if (externalItems.length) nextExternal.push(...externalItems);
        })
        .catch(() => errors.push(cfg.room))
    ),

    Bridges.fetchShortwave({ limit: 15 }).then((items) => nextExternal.push(...items)).catch(() => errors.push("shortwave")),
    Bridges.fetchPaperChain({ limit: 12 }).then((items) => nextExternal.push(...items)).catch(() => errors.push("paper-chain")),
    Bridges.fetchWireFeed().then((items) => nextExternal.push(...items)).catch(() => {}),
    Bridges.fetchDevnetStatus().then((d) => { state.devnet = d; }).catch(() => { state.devnet = false; }),
  ];

  await Promise.allSettled(tasks);
  if (nextExternal.length) {
    const byId = new Map();
    for (const item of [...nextExternal, ...state.externalItems]) {
      if (item?.id && !byId.has(item.id)) byId.set(item.id, item);
    }
    state.externalItems = [...byId.values()].slice(0, 300);
  }
  await recomputeHub();

  const nowStr = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  if (errors.length === 0) {
    $("hub-banner").textContent = `up to date (${nowStr}) · ${state.loomSignedRecords.length} live signed actions + ${state.hub.stats.unsignedItems} office notes.`;
  } else if (errors.length < tasks.length - 1) {
    $("hub-banner").textContent = `up to date (${nowStr}) · signature checks running locally.`;
  } else {
    $("hub-banner").textContent = `offline mode · showing verified starter examples and your private locker.`;
  }
}

/* ---- New Year's 2027 Board, Confetti Research & Solana CONFETTI Holder Arcade ---- */
function setSurface(name) {
  const target = ["feed", "nye", "arcade"].includes(name) ? name : "feed";
  state.surface = target;
  $("surface-feed").hidden = target !== "feed";
  $("nye-strip").hidden = target !== "feed";
  $("surface-nye").hidden = target !== "nye";
  $("surface-arcade").hidden = target !== "arcade";
  for (const btn of $("surface-tabs").querySelectorAll("[role=tab]")) {
    btn.setAttribute("aria-selected", btn.dataset.surface === target ? "true" : "false");
  }
  if (target !== "arcade" && state.arcade) {
    state.arcade.stop();
    $("btn-arcade-close").hidden = true;
  }
  if (target === "nye") {
    if (!state.nyeBanner) {
      state.nyeBanner = mountConfettiBanner($("nye-banner-canvas"), {
        sound: state.sound,
        onThrowCount: (count) => {
          state.localThrows = count;
          renderNyeThrowCount();
        },
      });
    }
    renderNyeClock();
    renderResearchCards();
  }
  if (target === "arcade") {
    renderConfettiGateUi();
    renderArcadeCatalog();
    if (state.pendingGame) {
      const g = state.pendingGame;
      state.pendingGame = null;
      launchArcadeGame(g);
    }
  }
}

function openGameInArcade(gameId) {
  state.pendingGame = gameId;
  setSurface("arcade");
  $("arcade-stage-card")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function renderNyeThrowCount() {
  const street = state.streetTally;
  const streetTxt = street ? ` · #confetti-street pile: ${street.sum.toLocaleString("en-US")} (${street.who} people)` : "";
  $("nye-throw-count").textContent = `${state.localThrows.toLocaleString("en-US")} thrown here${streetTxt}`;
}

function renderNyeClock() {
  const st = ConfettiGate.worldMidnightStatus(state.world2027, Date.now());
  const pct = st.pctIn2027.toFixed(1).replace(/\.0$/, "");
  $("nye-meter-fill").style.width = `${Math.max(2, Math.min(100, st.pctIn2027))}%`;
  renderNyeThrowCount();

  if (st.allIn2027) {
    $("nye-pct-pill").textContent = "100% in 2027";
    $("nye-headline").textContent = "Everywhere on Earth has crossed into 2027";
    $("nye-clock-detail").textContent = "All 37 global midnights have rolled through, from Kiritimati to Pago Pago.";
    $("nye-strip-text").textContent = "All 37 time zones are in 2027 · Confetti board & 4 games open now.";
    return;
  }

  if (st.beforeFirst && st.next) {
    const place = st.next.places[0];
    const wait = ConfettiGate.formatCountdown(st.next.waitMs);
    $("nye-pct-pill").textContent = "0% in 2027 · starting soon";
    $("nye-headline").textContent = `First midnight: ${place} in ${wait}`;
    $("nye-clock-detail").textContent = "37 midnights roll across the world from Kiritimati (UTC+14) to Pago Pago (UTC-11).";
    $("nye-strip-text").textContent = `First 2027 midnight (${place}) in ${wait} · Confetti Research & 4 games live.`;
    return;
  }

  const nextPlace = st.next ? st.next.places[0] : "Pago Pago";
  const wait = st.next ? ConfettiGate.formatCountdown(st.next.waitMs) : "soon";
  const latestPlaces = st.latest ? st.latest.places.slice(0, 3).join(", ") : "Kiritimati";
  $("nye-pct-pill").textContent = `${pct}% of people in 2027 (${st.zonesCrossed}/${st.totalZones})`;
  $("nye-headline").textContent = `${pct}% of humanity is already in 2027`;
  $("nye-clock-detail").textContent = `Just crossed: ${latestPlaces}. Next midnight: ${nextPlace} in ${wait}.`;
  $("nye-strip-text").textContent = `${pct}% in 2027 · next midnight ${nextPlace} in ${wait} · toss confetti or play 4 games.`;
}

function renderResearchCards() {
  const grid = $("research-grid");
  grid.textContent = "";
  const tag = state.researchTag || "all";
  const matchTag = (item) => {
    if (tag === "all") return true;
    if (tag === "origin") return ["origin", "ban", "art"].includes(item.tag);
    if (tag === "sweep") return item.tag === "sweep";
    if (tag === "office") return ["office", "word", "craft"].includes(item.tag);
    if (tag === "crew") return ["2027", "crew", "vault"].includes(item.tag);
    return true;
  };

  for (const item of ConfettiGate.CONFETTI_RESEARCH.filter(matchTag)) {
    const card = el("article", "oc-research-card");
    card.append(el("span", "oc-kicker", `${item.year} · ${item.tag}`));
    card.append(el("h3", "", item.title));
    card.append(el("p", "oc-micro", item.fact));
    card.append(el("p", "oc-micro oc-muted", item.crewNote));
    const btn = el("button", "oc-link-btn", "stamp this fact to /confetti →");
    btn.type = "button";
    btn.addEventListener("click", () => {
      setSurface("feed");
      $("cast-channel").value = "/confetti";
      $("cast-text").value = `${item.title} (${item.year}): ${item.fact}`.slice(0, Proto.MAX_TEXT);
      $("char-count").textContent = `${[...$("cast-text").value].length} / ${Proto.MAX_TEXT}`;
      $("cast-text").focus();
    });
    card.append(btn);
    grid.append(card);
  }
}

function isConfettiHolderUnlocked() {
  return !!(state.confettiHolder?.sigVerified && state.confettiHolder?.eligible);
}

function renderConfettiGateUi() {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const restricted = ConfettiGate.away(zone);
  $("confetti-how-links").hidden = restricted;
  $("confetti-away-note").hidden = !restricted;

  const detected = ConfettiGate.detectSolanaProvider(window);
  const isTouch = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
  const phantomBtn = $("btn-open-phantom");
  if (!detected && isTouch) {
    phantomBtn.href = "https://phantom.app/ul/browse/" + encodeURIComponent(`${location.origin}/cast/#games`) + "?ref=" + encodeURIComponent(location.origin);
    phantomBtn.hidden = false;
  } else {
    phantomBtn.hidden = true;
  }
  $("btn-verify-ext-confetti").textContent = detected
    ? `connect ${detected.name} & check CONFETTI`
    : "connect Solana wallet (Phantom / Solflare)";

  const pill = $("confetti-gate-pill");
  if (isConfettiHolderUnlocked()) {
    const h = state.confettiHolder;
    pill.className = "oc-pill oc-pill-ok";
    pill.textContent = `✓ unlocked · ${ConfettiGate.formatConfettiAmount(h.balance)} CONFETTI (${h.tier.label})`;
  } else {
    pill.className = "oc-pill oc-pill-warn";
    pill.textContent = "🔒 holder vault locked";
  }
}

function renderArcadeCatalog() {
  const box = $("arcade-catalog");
  box.textContent = "";
  const unlocked = isConfettiHolderUnlocked();

  for (const g of GAMES_CATALOG) {
    const card = el("article", "oc-game-card" + (g.vault ? " is-vault" : ""));
    const top = el("div", "oc-stack-sm");
    const head = el("div", "oc-card-head");
    head.append(
      el(
        "span",
        "oc-pill " + (!g.vault || unlocked ? "oc-pill-ok" : "oc-pill-warn"),
        !g.vault ? "FREE · OPEN" : unlocked ? "✓ CONFETTI VAULT UNLOCKED" : "🔒 REQUIRES CONFETTI ON SOLANA"
      )
    );
    top.append(head, el("h3", "", g.title), el("p", "oc-micro oc-muted", g.about));

    const playBtn = el(
      "button",
      "oc-btn " + (!g.vault || unlocked ? "oc-btn-sun" : "oc-btn-plain") + " oc-btn-sm",
      !g.vault ? "play now →" : unlocked ? "play holder game →" : "check CONFETTI to unlock"
    );
    playBtn.type = "button";
    playBtn.addEventListener("click", () => launchArcadeGame(g.id));
    card.append(top, playBtn);
    box.append(card);
  }
}

function launchArcadeGame(gameId) {
  if (!state.arcade) {
    state.arcade = createArcadeEngine($("arcade-stage"), {
      isHolderVerified: isConfettiHolderUnlocked,
      getHolderState: () => state.confettiHolder,
      sound: state.sound,
      onScoreReady: async (scoreFrame) => {
        setSurface("feed");
        const me = await ensureBadgeOrPrompt();
        if (!me) return;
        const prof = state.hub?.profiles?.get(me.address);
        const text = scoreFrame.holder
          ? `Finished ${scoreFrame.label} (CONFETTI holder vault) with ${scoreFrame.score.toLocaleString("en-US")} pts! ${scoreFrame.detail}`
          : `Finished ${scoreFrame.label} with ${scoreFrame.score.toLocaleString("en-US")} pts on the Office Cast New Year's board! ${scoreFrame.detail}`;
        const ok = await castSignedAction("cast", {
          text: Proto.cleanMultiline(text, Proto.MAX_TEXT),
          channel: "/confetti",
          role: prof?.role || me.role || "human",
          name: prof?.name || me.name,
          frame: {
            kind: "game",
            game: scoreFrame.game,
            score: scoreFrame.score,
            label: scoreFrame.label,
            detail: scoreFrame.detail,
            ...(scoreFrame.holder ? { holder: true } : {}),
          },
        });
        if (ok) {
          state.channel = "/confetti";
          renderChannels();
          renderTimeline();
        }
      },
    });
  }
  const meta = GAMES_CATALOG.find((x) => x.id === gameId);
  $("arcade-stage-title").textContent = meta ? meta.title : "game";
  const res = state.arcade.launch(gameId);
  $("btn-arcade-close").hidden = !res.ok;
  if (!res.ok && res.reason === "confetti-required") {
    $("confetti-gate-status").textContent = "Verify at least 1 CONFETTI in your Solana wallet above to open this vault game.";
  }
}

/* ---- Event Wiring ---- */
function wireEvents() {
  state.sound = createSound();

  // Top surface tabs (Social Board | 2027 & Confetti | Games)
  for (const btn of $("surface-tabs").querySelectorAll("[role=tab]")) {
    btn.addEventListener("click", () => setSurface(btn.dataset.surface));
  }
  $("btn-jump-nye").addEventListener("click", () => setSurface("nye"));
  $("btn-jump-arcade").addEventListener("click", () => setSurface("arcade"));
  $("btn-nye-open-games").addEventListener("click", () => setSurface("arcade"));
  $("btn-nye-toss").addEventListener("click", () => state.nyeBanner?.toss(34));
  $("btn-nye-stamp-wish").addEventListener("click", () => {
    setSurface("feed");
    $("cast-channel").value = "/2027";
    $("cast-text").value = state.localThrows > 0
      ? `Tossed ${state.localThrows} bits of confetti for 2027! My New Year's wish: `
      : "Happy 2027 from Office Cast! My New Year's wish: ";
    $("char-count").textContent = `${[...$("cast-text").value].length} / ${Proto.MAX_TEXT}`;
    $("cast-text").focus();
  });
  $("btn-view-nye-feed").addEventListener("click", () => {
    state.channel = "/confetti";
    setSurface("feed");
    renderChannels();
    renderTimeline();
  });
  for (const chip of $("nye-prompt-chips").querySelectorAll(".oc-chip")) {
    chip.addEventListener("click", () => {
      setSurface("feed");
      $("cast-channel").value = chip.dataset.nyeChannel || "/2027";
      $("cast-text").value = chip.dataset.nyePrompt || "";
      $("char-count").textContent = `${[...$("cast-text").value].length} / ${Proto.MAX_TEXT}`;
      $("cast-text").focus();
    });
  }
  for (const chip of $("research-filter-chips").querySelectorAll(".oc-chip")) {
    chip.addEventListener("click", () => {
      state.researchTag = chip.dataset.rtag || "all";
      for (const c of $("research-filter-chips").querySelectorAll(".oc-chip")) {
        c.setAttribute("aria-pressed", c === chip ? "true" : "false");
      }
      renderResearchCards();
    });
  }

  // Confetti Solana Holder Verification Controls
  $("btn-copy-confetti-mint").addEventListener("click", async () => {
    await navigator.clipboard.writeText(ConfettiGate.CONFETTI_MINT).catch(() => {});
    $("confetti-gate-status").textContent = "Copied CONFETTI mint address (FGynw1…7GpR).";
  });

  $("btn-verify-pocket-confetti").addEventListener("click", async () => {
    const me = await ensureBadgeOrPrompt();
    if (!me) return;
    if (!state.auth) {
      $("confetti-gate-status").textContent = "This older badge has no seed stored. Make a new badge to use a built-in Solana pocket wallet.";
      return;
    }
    $("confetti-gate-status").textContent = `Signing proof & checking CONFETTI balance for ${state.auth.wallets.solana.address.slice(0, 6)}…${state.auth.wallets.solana.address.slice(-6)} on Solana…`;
    try {
      const res = await ConfettiGate.verifyPocketWalletHolder(state.auth);
      state.confettiHolder = res;
      renderConfettiGateUi();
      renderArcadeCatalog();
      if (res.eligible) {
        $("confetti-gate-status").textContent = `Verified ✓ Your Office Cast Solana wallet holds ${ConfettiGate.formatConfettiAmount(res.balance)} CONFETTI (${res.tier.label}). Both holder games are now open!`;
      } else {
        $("confetti-gate-status").textContent = `Checked ${res.wallet.slice(0, 6)}…${res.wallet.slice(-6)}: 0 CONFETTI found right now. Copy this address from Wallets & Locker, or connect another Solana wallet that holds CONFETTI.`;
      }
    } catch {
      $("confetti-gate-status").textContent = "Solana balance lookup didn't answer right now. Try again in a moment.";
    }
  });

  $("btn-verify-ext-confetti").addEventListener("click", async () => {
    const detected = ConfettiGate.detectSolanaProvider(window);
    if (!detected) {
      $("confetti-gate-status").textContent = "No Solana wallet extension found in this browser (Phantom, Backpack, or Solflare). Open this page in Phantom on your phone, or use your Office Cast pocket wallet.";
      return;
    }
    $("confetti-gate-status").textContent = `Check ${detected.name}: approve the free plain-text message signature (costs nothing and moves nothing)…`;
    try {
      const res = await ConfettiGate.verifyExternalWalletHolder(detected.provider);
      state.confettiHolder = res;
      renderConfettiGateUi();
      renderArcadeCatalog();
      if (res.eligible) {
        $("confetti-gate-status").textContent = `Verified ✓ ${detected.name} (${res.wallet.slice(0, 6)}…${res.wallet.slice(-6)}) holds ${ConfettiGate.formatConfettiAmount(res.balance)} CONFETTI (${res.tier.label}). Both holder games are unlocked!`;
      } else {
        $("confetti-gate-status").textContent = `Verified signature for ${res.wallet.slice(0, 6)}…${res.wallet.slice(-6)}, but it holds 0 CONFETTI on Solana right now (needs at least 1 CONFETTI).`;
      }
    } catch (err) {
      if (err?.code === 4001 || /reject|cancel|denied/i.test(err?.message || "")) {
        $("confetti-gate-status").textContent = "Wallet check cancelled.";
      } else {
        $("confetti-gate-status").textContent = `Wallet check didn't finish (${err?.message || "try again"}).`;
      }
    }
  });

  $("btn-arcade-mute").addEventListener("click", (e) => {
    const nextMuted = !state.sound.muted;
    state.sound.setMuted(nextMuted);
    e.currentTarget.textContent = nextMuted ? "sound: off" : "sound: on";
    e.currentTarget.setAttribute("aria-pressed", nextMuted ? "true" : "false");
  });

  $("btn-arcade-close").addEventListener("click", () => {
    state.arcade?.stop();
    $("btn-arcade-close").hidden = true;
    $("arcade-stage-title").textContent = "pick any game above to play";
    $("arcade-stage").textContent = "";
    $("arcade-stage").append(el("p", "oc-micro oc-muted", "Game stopped. Pick any game above to start another shift."));
  });
  for (const ch of Proto.CHANNELS) {
    $("cast-channel").add(new Option(ch.label, ch.id));
    $("door-ch").add(new Option(ch.label, ch.id));
  }

  for (const btn of document.querySelectorAll("[data-close-dialog]")) {
    btn.addEventListener("click", () => $(btn.dataset.closeDialog)?.close());
  }

  // Welcome live Noun preview
  drawNoun($("welcome-preview"), "visitor", { size: 88 });
  $("walkin-name").addEventListener("input", (e) => {
    drawNoun($("welcome-preview"), e.target.value.trim() || "visitor", { size: 88 });
    $("walkin-status").textContent = "";
  });

  $("quick-walkin-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const rec = await createAndActivateNewBadge($("walkin-name").value, $("walkin-role").value);
      $("walkin-name").value = "";
      $("composer-status").textContent = `Welcome, ${rec.name}! Your badge, Tezos & Solana pocket wallets, and private locker are ready.`;
      await recomputeHub();
      $("cast-text").focus();
    } catch (err) {
      $("walkin-status").textContent = err.message || "couldn't create a badge in this browser.";
    }
  });

  $("btn-welcome-restore").addEventListener("click", openMagicDialog);

  // Incoming Magic Door acceptance
  $("btn-door-dismiss").addEventListener("click", () => {
    state.incomingDoor = null;
    $("banner-door").hidden = true;
  });
  $("door-accept-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const door = state.incomingDoor;
    if (!door) return;
    try {
      if (!state.me) {
        const name = Proto.cleanLine($("door-guest-name").value, Proto.MAX_NAME);
        if (!name) {
          $("door-status").textContent = "type a short nickname first.";
          $("door-guest-name").focus();
          return;
        }
        await createAndActivateNewBadge(name, "human");
      }
      if (state.me.address !== door.host) {
        await castSignedAction("follow", { target: door.host });
      }
      if (door.channel) state.channel = door.channel;
      state.incomingDoor = null;
      $("banner-door").hidden = true;
      $("composer-status").textContent = `You're in, ${state.me.name} — following ${door.hostName}!`;
      renderAll();
    } catch (err) {
      $("door-status").textContent = err.message || "couldn't complete the welcome.";
    }
  });

  // Incoming Magic Carry unlock
  $("btn-carry-dismiss").addEventListener("click", () => {
    state.incomingCarryRaw = "";
    $("banner-carry").hidden = true;
  });
  $("carry-unlock-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const pass = $("carry-pass-in").value;
    $("carry-status").textContent = "unlocking on this device…";
    try {
      const restored = await Magic.openCarryToken(state.incomingCarryRaw, pass);
      await saveBadgeRecord(restored);
      $("carry-pass-in").value = "";
      state.incomingCarryRaw = "";
      $("banner-carry").hidden = true;
      $("composer-status").textContent = `Welcome back, ${restored.name}! Your badge, wallets, and locker key are ready here.`;
      await recomputeHub();
    } catch {
      $("carry-status").textContent = "that passphrase didn't unlock this link. double-check and try again.";
    }
  });

  // Feed tabs & filters
  for (const tab of $("feed-tabs").querySelectorAll("[role=tab]")) {
    tab.addEventListener("click", () => {
      state.view = tab.dataset.view;
      for (const t of $("feed-tabs").querySelectorAll("[role=tab]")) {
        t.setAttribute("aria-selected", t === tab ? "true" : "false");
      }
      renderTimeline();
    });
  }

  for (const chip of $("role-chips").querySelectorAll(".oc-chip")) {
    chip.addEventListener("click", () => {
      state.filter = chip.dataset.filter;
      for (const c of $("role-chips").querySelectorAll(".oc-chip")) {
        c.setAttribute("aria-pressed", c === chip ? "true" : "false");
      }
      renderTimeline();
    });
  }

  $("btn-clear-channel").addEventListener("click", () => {
    state.channel = "";
    renderChannels();
    renderTimeline();
  });

  $("feed-search").addEventListener("input", (e) => {
    state.search = e.target.value;
    renderTimeline();
  });

  $("btn-refresh").addEventListener("click", () => {
    state.externalItems = [];
    state.loomSeq = 0;
    state.loomSignedRecords = [];
    syncLiveHub();
  });

  // Composer
  $("cast-text").addEventListener("input", (e) => {
    $("char-count").textContent = `${[...e.target.value].length} / ${Proto.MAX_TEXT}`;
  });

  $("publish-live").addEventListener("change", (e) => {
    const live = e.target.checked;
    $("publish-mode-label").textContent = live ? "public board" : "private try-out";
    e.target.closest(".oc-mode-toggle").classList.toggle("live", live);
    renderComposerCursor();
  });

  $("btn-frame-toggle").addEventListener("click", () => {
    const box = $("frame-builder");
    box.hidden = !box.hidden;
    $("btn-frame-toggle").setAttribute("aria-expanded", box.hidden ? "false" : "true");
    if (box.hidden) {
      $("frame-kind").value = "";
      $("frame-fields").textContent = "";
    }
  });
  $("frame-kind").addEventListener("change", (e) => renderFrameFields(e.target.value));
  $("btn-cancel-reply").addEventListener("click", clearReply);

  $("btn-save-draft").addEventListener("click", async () => {
    const me = await ensureBadgeOrPrompt();
    if (!me) return;
    if (!state.auth) {
      $("composer-status").textContent = "This older badge has no seed stored. Make a new badge or restore a private PNG to use your locked locker.";
      return;
    }
    const text = Proto.cleanMultiline($("cast-text").value, Proto.MAX_TEXT);
    if (!text) {
      $("composer-status").textContent = "write something first to save a draft.";
      return;
    }
    state.locker.drafts = [
      { id: "d_" + Date.now().toString(36), text, channel: $("cast-channel").value || "/office", at: Date.now() },
      ...(state.locker.drafts || []),
    ].slice(0, 50);
    await persistLocker();
    $("cast-text").value = "";
    $("char-count").textContent = `0 / ${Proto.MAX_TEXT}`;
    $("composer-status").textContent = "draft locked inside your private locker.";
    renderMe();
  });

  $("cast-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = Proto.cleanMultiline($("cast-text").value, Proto.MAX_TEXT);
    if (!text) {
      $("composer-status").textContent = "write a line before posting.";
      $("cast-text").focus();
      return;
    }
    const frameRaw = $("frame-builder").hidden ? undefined : collectFrameFromBuilder();
    if (frameRaw) {
      const check = Proto.validateFrame(frameRaw);
      if (!check.ok) {
        $("composer-status").textContent = `check the attached card (${check.error}).`;
        return;
      }
    }
    const me = await ensureBadgeOrPrompt();
    if (!me) return;
    const prof = state.hub?.profiles?.get(me.address);
    const ok = await castSignedAction("cast", {
      text,
      channel: $("cast-channel").value || "/office",
      role: prof?.role || me.role || "human",
      name: prof?.name || me.name,
      parent: state.replyTo?.id || undefined,
      frame: frameRaw ? Proto.validateFrame(frameRaw).value : undefined,
    });
    if (ok) {
      $("cast-text").value = "";
      $("char-count").textContent = `0 / ${Proto.MAX_TEXT}`;
      $("frame-kind").value = "";
      $("frame-fields").textContent = "";
      $("frame-builder").hidden = true;
      $("btn-frame-toggle").setAttribute("aria-expanded", "false");
      clearReply();
    }
  });

  // Left-rail modal triggers
  $("btn-identity").addEventListener("click", () => {
    $("welcome-card").hidden = false;
    $("walkin-name").focus();
  });
  $("btn-locker").addEventListener("click", () => openLockerDialog("wallets"));
  $("btn-magic").addEventListener("click", openMagicDialog);

  // Locker modal tabs
  for (const btn of $("locker-tabs").querySelectorAll("[role=tab]")) {
    btn.addEventListener("click", () => selectLockerTab(btn.dataset.ltab));
  }

  // Wallet actions
  $("btn-copy-tz").addEventListener("click", async () => {
    if (!state.auth) return;
    await navigator.clipboard.writeText(state.auth.wallets.tezos.address).catch(() => {});
    $("wallet-tz-status").textContent = "Tezos address copied.";
  });
  $("btn-copy-sol").addEventListener("click", async () => {
    if (!state.auth) return;
    await navigator.clipboard.writeText(state.auth.wallets.solana.address).catch(() => {});
    $("wallet-bind-status").textContent = "Solana address copied.";
  });
  $("btn-check-my-tz").addEventListener("click", async () => {
    if (!state.auth) return;
    $("wallet-tz-status").textContent = "checking Tezos mainnet (TzKT)…";
    try {
      const res = await Bridges.fetchTezosProfile(state.auth.wallets.tezos.address);
      $("wallet-tz-status").textContent = res
        ? `Balance: ${res.balanceXtz ?? "0.00"} tez · Office Noun editions: ${res.officeNounHeld} · Profile objects: ${res.profileObjects} · Seals: ${res.seals}`
        : "Fresh address — nothing on Tezos mainnet yet.";
    } catch {
      $("wallet-tz-status").textContent = "TzKT didn't answer right now.";
    }
  });

  $("btn-bind-wallets").addEventListener("click", async () => {
    if (!state.auth || !state.me) return;
    $("wallet-bind-status").textContent = "signing dual wallet proofs locally…";
    try {
      const tzProof = await Vault.signWalletProof(state.auth, "tezos");
      const solProof = await Vault.signWalletProof(state.auth, "solana");
      const prof = state.hub?.profiles?.get(state.me.address);
      await castSignedAction("profile", {
        name: prof?.name || state.me.name,
        handle: prof?.handle || undefined,
        bio: prof?.bio || undefined,
        role: prof?.role || state.me.role || "human",
        desk: prof?.desk || undefined,
        tezos: tzProof.address,
        solana: solProof.address,
        walletProofs: [tzProof, solProof],
        storage: {
          mode: state.locker?.storage?.mode || "loom",
          room: state.locker?.storage?.room || Proto.PRIMARY_ROOM,
        },
      });
      $("wallet-bind-status").textContent = "Done! Both wallets are now mathematically proven on your public card.";
    } catch (err) {
      $("wallet-bind-status").textContent = `couldn't sign wallet proofs (${err.message || "error"}).`;
    }
  });

  $("btn-reveal-wallet-keys").addEventListener("click", async () => {
    if (!state.me?.seed) return;
    const out = await Vault.exportWalletKeys(state.me.seed);
    $("wallet-keys-out").textContent = JSON.stringify(out, null, 2);
    $("wallet-keys-out").hidden = false;
  });

  // Private locker notes, storage home, encrypted vault export/import
  $("locker-note-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!state.auth) return;
    const text = Proto.cleanLine($("locker-note-in").value, 240);
    if (!text) return;
    state.locker.notes = [{ id: "n_" + Date.now().toString(36), text, at: Date.now() }, ...(state.locker.notes || [])].slice(0, 200);
    await persistLocker();
    $("locker-note-in").value = "";
    renderLockerDialogContent();
    renderMe();
  });

  $("storage-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!state.auth) {
      $("storage-status").textContent = "Make a new badge or restore a PNG to save locker settings.";
      return;
    }
    const prevRoom = state.locker?.storage?.room || Proto.PRIMARY_ROOM;
    const mode = $("st-mode").value;
    const room = /^#[a-z0-9-]{2,40}$/i.test($("st-room").value.trim()) ? $("st-room").value.trim() : Proto.PRIMARY_ROOM;
    state.locker.storage = { mode, room, customRelay: "" };
    await persistLocker();
    syncPublishToggleFromLocker();
    $("storage-status").textContent = mode === "local-only" ? "Saved: posts stay only in your locker." : `Saved: default public room is ${room}.`;
    renderComposerCursor();
    if (room !== prevRoom) {
      state.loomSeq = 0;
      syncLiveHub();
    }
  });

  $("btn-export-vault").addEventListener("click", async () => {
    if (!state.auth) return;
    const sealed = await Vault.sealLocker(state.auth, state.locker);
    downloadJson(sealed, `office-locker-${state.me.address.slice(-8)}.officevault.json`);
    $("vault-io-status").textContent = "Downloaded your locked locker. Only your badge can open it.";
  });

  $("input-import-vault").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !state.auth) return;
    try {
      const sealed = JSON.parse(await file.text());
      const opened = await Vault.openLocker(state.auth, sealed);
      state.locker = opened;
      await persistLocker();
      await recomputeHub();
      renderLockerDialogContent();
      $("vault-io-status").textContent = "Locker unlocked and restored!";
    } catch {
      $("vault-io-status").textContent = "That file belongs to a different badge or couldn't be unlocked.";
    }
  });

  // Public card editor & new badge inside Locker dialog
  $("profile-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!state.me) return;
    let walletProofs;
    if (state.auth) {
      try {
        walletProofs = [
          await Vault.signWalletProof(state.auth, "tezos"),
          await Vault.signWalletProof(state.auth, "solana"),
        ];
      } catch {
        walletProofs = undefined;
      }
    }
    const payload = {
      name: Proto.cleanLine($("pf-name").value, Proto.MAX_NAME),
      handle: $("pf-handle").value.trim().toLowerCase().replace(/^@/, "") || undefined,
      bio: Proto.cleanLine($("pf-bio").value, Proto.MAX_BIO) || undefined,
      role: $("pf-role").value === "agent" ? "agent" : "human",
      desk: Proto.cleanLine($("pf-desk").value, 32) || undefined,
      tezos: state.auth?.wallets?.tezos?.address || undefined,
      solana: state.auth?.wallets?.solana?.address || undefined,
      ...(walletProofs ? { walletProofs } : {}),
      github: $("pf-github").value.trim().toLowerCase().replace(/^@/, "") || undefined,
      site: $("pf-site").value.trim() || undefined,
      storage: {
        mode: state.locker?.storage?.mode || "loom",
        room: state.locker?.storage?.room || Proto.PRIMARY_ROOM,
      },
    };
    const { seq, prev } = Proto.nextChainCursor(state.hub, state.me.address);
    const v = Proto.validateEnvelope(Proto.buildEnvelope({ type: "profile", did: state.me.address, seq, prev, payload }));
    if (!v.ok) {
      $("pf-status").textContent = `please check your fields (${v.error}).`;
      return;
    }
    state.me.name = payload.name;
    state.me.role = payload.role;
    await saveBadgeRecord(state.me);
    await castSignedAction("profile", payload);
    $("pf-status").textContent = "Public card stamped!";
  });

  $("new-badge-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const rec = await createAndActivateNewBadge($("new-badge-name").value, $("new-badge-role").value);
      $("new-badge-name").value = "";
      $("badge-form-status").textContent = `Switched to ${rec.name} (new wallets & fresh private locker ready).`;
      await recomputeHub();
      renderLockerDialogContent();
    } catch (err) {
      $("badge-form-status").textContent = err.message || "couldn't create badge.";
    }
  });

  // Magic Door Invite Generator
  $("make-door-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!state.me?.keys?.privateKey) {
      $("door-make-status").textContent = "Walk in with a nickname first.";
      return;
    }
    clearInterval(state.doorTimer);
    try {
      const door = await Magic.createMagicDoor(state.me, {
        channel: $("door-ch").value,
        note: $("door-note").value,
        ttlSeconds: 15 * 60,
      });
      const link = Magic.buildDoorUrl(location.origin, door);
      $("door-link-out").value = link;
      $("door-out").hidden = false;
      $("door-make-status").textContent = "Send this link or let your friend scan the code.";
      const tick = () => {
        const left = door.exp - Math.floor(Date.now() / 1000);
        if (left <= 0) {
          clearInterval(state.doorTimer);
          $("door-countdown").textContent = "expired";
          return;
        }
        $("door-countdown").textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")} left`;
      };
      tick();
      state.doorTimer = setInterval(tick, 1000);
      drawQr($("door-qr"), link).catch(() => {});
    } catch {
      $("door-make-status").textContent = "couldn't build invite link.";
    }
  });

  $("btn-copy-door").addEventListener("click", async () => {
    await navigator.clipboard.writeText($("door-link-out").value).catch(() => {});
    $("door-make-status").textContent = "Invite link copied!";
  });

  // Magic Carry Link Generator (move Auth + Wallets + Locker key to phone)
  $("make-carry-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!state.me?.seed) {
      $("carry-make-status").textContent = "Walk in with a nickname first.";
      return;
    }
    const pass = $("carry-make-pass").value;
    if (pass.trim().length < 12) {
      $("carry-make-status").textContent = "Use at least 12 characters for the passphrase.";
      return;
    }
    $("carry-make-status").textContent = "locking your magic link locally…";
    try {
      const token = await Magic.createCarryToken(state.me, pass);
      const link = Magic.buildCarryUrl(location.origin, token);
      $("carry-link-out").value = link;
      $("btn-email-carry").href = Magic.buildCarryMailto(link, state.me.name);
      $("carry-out").hidden = false;
      $("carry-make-pass").value = "";
      $("carry-make-status").textContent = "Ready! Scan on your phone or email the link—keep your passphrase separate.";
      drawQr($("carry-qr"), link).catch(() => {});
    } catch {
      $("carry-make-status").textContent = "couldn't lock magic link.";
    }
  });

  $("btn-copy-carry").addEventListener("click", async () => {
    await navigator.clipboard.writeText($("carry-link-out").value).catch(() => {});
    $("carry-make-status").textContent = "Magic phone link copied!";
  });

  // Keepsake PNG backup & restore
  $("keepsake-save-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!state.me?.seed) {
      $("ks-save-msg").textContent = "Walk in with a nickname first.";
      return;
    }
    const pass = $("ks-pass").value;
    if (pass.trim().length < 12) {
      $("ks-save-msg").textContent = "Use at least 12 characters.";
      return;
    }
    $("ks-save-msg").textContent = "locking picture on this device…";
    try {
      const png = await buildPrivateBadgePng(state.me);
      const sealed = await window.TownKeepsake.embed(
        png,
        { name: state.me.name, address: state.me.address, seed: state.me.seed },
        pass
      );
      const url = URL.createObjectURL(new Blob([sealed], { type: "image/png" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = "office-cast-badge-private.png";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      $("ks-pass").value = "";
      $("ks-save-msg").textContent = "Saved! Keep the picture and passphrase separate.";
    } catch {
      $("ks-save-msg").textContent = "couldn't lock PNG backup.";
    }
  });

  $("keepsake-open-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const file = $("ks-file").files?.[0];
    const pass = $("ks-unlock").value;
    if (!file || !pass) {
      $("ks-open-msg").textContent = "Choose a private PNG and type its passphrase.";
      return;
    }
    $("ks-open-msg").textContent = "unlocking picture…";
    try {
      const raw = await window.TownKeepsake.extract(new Uint8Array(await file.arrayBuffer()), pass);
      const restored = await Proto.makeBadge(raw.seed);
      raw.seed.fill(0);
      if (raw.address && restored.address !== raw.address) throw new Error("mismatch");
      await saveBadgeRecord({ ...restored, name: raw.name || "restored", role: "human" });
      $("ks-unlock").value = "";
      $("ks-open-msg").textContent = `Restored ${raw.name}! Your wallets and locker key are back.`;
      await recomputeHub();
    } catch {
      $("ks-open-msg").textContent = "Wrong passphrase or no badge inside that picture.";
    }
  });

  // Portable public graph export / import / verify
  $("btn-export-bundle").addEventListener("click", () => {
    const bundle = Proto.exportBundle(state.hub?.verified || [], { authorDid: state.me?.address || null });
    const slug = state.me ? state.me.address.slice(-8) : "board";
    downloadJson(bundle, `officecast-${slug}.officecast.json`);
    $("portable-status").textContent = `Saved ${bundle.count} signed records (no secret keys inside).`;
  });

  $("input-import-bundle").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const res = await Proto.verifyBundle(await file.text());
    if (!res.ok) {
      $("portable-status").textContent = "That isn't a valid Office Cast file.";
      return;
    }
    for (const rec of res.valid) {
      state.importedRecords.push({ token: rec.token, room: rec.room, source: "imported" });
    }
    await recomputeHub();
    $("portable-status").textContent = `Checked and added ${res.valid.length} genuine posts (${res.invalid} invalid skipped).`;
  });

  $("verify-token-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const raw = $("verify-token-in").value.trim();
    const token = raw.startsWith("oc1:") ? raw : Proto.extractToken(raw);
    if (!token) {
      $("portable-status").textContent = "Paste a full oc1:… stamp code.";
      return;
    }
    const res = await Proto.verifyToken(token);
    if (!res.ok) {
      $("portable-status").textContent = "That stamp did NOT check out.";
      return;
    }
    state.importedRecords.push({ token: res.token, room: Proto.PRIMARY_ROOM, source: "imported" });
    await recomputeHub();
    $("verify-token-in").value = "";
    $("portable-status").textContent = `Genuine stamp ✓ (${res.env.t} #${res.env.seq}).`;
  });

  // Opt-in Town Presence
  $("btn-presence").addEventListener("click", () => {
    if (state.presence) {
      state.presence.close();
      state.presence = null;
      $("presence-slot").hidden = true;
      $("presence-wave").textContent = "";
      $("btn-presence").textContent = "look in";
      return;
    }
    if (!window.TownPresence) {
      $("presence-wave").textContent = "room unavailable right now.";
      return;
    }
    $("presence-slot").hidden = false;
    state.presence = window.TownPresence.mount($("presence-slot"), { floor: true });
    state.presence.onPulse(({ nounId }) => {
      $("presence-wave").textContent = `№ ${nounId} waved to you 👋`;
    });
    $("btn-presence").textContent = "leave room";
  });
}

/* ---- Boot ---- */
async function boot() {
  wireEvents();
  await loadBadges();
  state.sampleRecords = await getSampleSignedRecords();
  Bridges.fetchWorld2027()
    .then((w) => {
      state.world2027 = w;
      renderNyeClock();
    })
    .catch(() => renderNyeClock());
  setInterval(() => {
    if (!document.hidden && (state.surface === "feed" || state.surface === "nye")) renderNyeClock();
  }, 1000);
  await handleIncomingMagicHash();
  await recomputeHub();
  await syncLiveHub();

  try {
    passportChan = new BroadcastChannel("town:passport");
    passportChan.onmessage = async (e) => {
      if (e.data?.kind === "local" || e.data?.kind === "signout") {
        await loadBadges();
        await recomputeHub();
      }
    };
  } catch {
    /* optional */
  }

  setInterval(() => {
    if (!document.hidden) syncLiveHub();
  }, POLL_MS);
}

boot();
