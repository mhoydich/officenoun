// Office Noun Paid Wire Service & 1981 Media Kit interactivity.
// Zero trackers, zero network calls, createElement/textContent only.

export const ACCENTS = {
  red: { label: "Bristol Red", main: "#d61f19", dark: "#8c100c" },
  gold: { label: "Scoreboard Gold", main: "#b58300", dark: "#6e4e00" },
  blue: { label: "Studio Blue", main: "#2266c2", dark: "#144080" },
  teal: { label: "Signal Teal", main: "#1d8f7d", dark: "#0f594d" },
};

export function safeHttpsUrl(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" || !parsed.hostname || parsed.username || parsed.password || /[\s\\]/.test(raw)) {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

export function utf8Bytes(value) {
  return new TextEncoder().encode(String(value ?? "")).length;
}

export function routeChannels(channels, selectedIds, { coin = false } = {}) {
  const picked = new Set(selectedIds);
  return channels
    .filter((ch) => ["live", "operator"].includes(ch.status))
    .map((ch) => {
      if (ch.status === "restricted") return { ...ch, routeState: "blocked", reason: "Protected room" };
      if (coin && ch.coinPolicy === "non-coin") {
        return { ...ch, routeState: "blocked", reason: "Blocked by wire-and-x coin rule" };
      }
      if (coin && ch.id === "the-floor") {
        return { ...ch, routeState: picked.has(ch.id) ? "manual" : "off", reason: "Operator-controlled pump.fun relay" };
      }
      if (picked.has(ch.id)) return { ...ch, routeState: "on", reason: "Included in brief" };
      return { ...ch, routeState: "off", reason: "Not selected" };
    });
}

export function computeQuote(data, { packageId, addonIds = [], coin = false }) {
  const pkg = data.packages.find((p) => p.id === packageId) ?? data.packages[0];
  const extras = data.addons.filter((a) => addonIds.includes(a.id) && !(coin && a.id === "ticker-bug"));
  const totalUsd = pkg.proposedUsd + extras.reduce((sum, a) => sum + a.proposedUsd, 0);
  const distribution = coin ? "wire-and-x" : "all-eligible";
  const coinWarning = coin && !pkg.coinEligible
    ? `${pkg.name} is non-coin by default; TV break requires separate operator review.`
    : "";
  return { pkg, extras, totalUsd, distribution, coinWarning };
}

export function splitThreadPosts({ sponsor, disclosure, headline, copy, url, coin }) {
  const cleanSponsor = String(sponsor ?? "").trim() || "Your Project";
  const cleanHeadline = String(headline ?? "").trim() || "Headline goes here";
  const cleanCopy = String(copy ?? "").trim() || "Write one plain sentence about what you built.";
  const prefix = `${disclosure} · ${cleanSponsor} · `;
  const riskLine = coin ? " Holdings/fees disclosed. You can lose everything you put in." : "";
  const lead = `${prefix}${cleanHeadline}. ${cleanCopy}`.replace(/\s+/g, " ").trim();
  const second = coin
    ? `Distribution locked to wire-and-x (skips Shortwave, devnet chain, LinkedIn, and The Walls).${riskLine}`
    : `Permanent wire archive at officenoun.xyz/wire/paid/ · sample brief, nothing sent or charged.`;
  const third = url ? `Link: ${url}` : "Add an https:// link to include it in the final reply.";
  return [
    { no: "1/3", role: "Lead + disclosure", text: lead },
    { no: "2/3", role: coin ? "Quarantine + risk" : "Where it runs", text: second },
    { no: "3/3", role: "Destination", text: third },
  ];
}

export function buildBriefText({ config, quote, routed, validatedUrl }) {
  const active = routed.filter((r) => r.routeState === "on" || r.routeState === "manual").map((r) => r.id);
  const lines = [
    `[Paid Wire Brief · ${quote.pkg.id}]`,
    `Status: pilot request only (no checkout or payment accepted yet)`,
    `Sponsor: ${config.sponsor.trim() || "(add sponsor name)"}`,
    `Package: ${quote.pkg.name} ($${quote.totalUsd} USD proposed${quote.extras.length ? " incl. add-on" : ""})`,
    `Coin/token related: ${config.coin ? "yes (locked to wire-and-x)" : "no"}`,
    `Distribution: ${quote.distribution}`,
    `Channels requested: ${active.join(", ") || "none"}`,
    `Disclosure label: ${config.disclosure}`,
    `Headline: ${config.headline.trim() || "(add headline)"}`,
    `Chyron line: ${config.ticker.trim() || "(optional lower-third line)"}`,
    `Wire copy: ${config.copy.trim() || "(add copy)"}`,
    `Link: ${validatedUrl || "(none / invalid URL)"}`,
    `Host Noun: ${config.talent} (${config.accent})`,
    `Note: Public board. Leave out contact details, wallets, keys, and private info.`,
  ];
  return lines.join("\n");
}

export function buildAdSpec({ data, config, quote, routed, validatedUrl }) {
  return {
    schema: "officenoun.paid-wire-brief/v1",
    status: "draft-pilot",
    checkout: null,
    paymentsAccepted: false,
    generatedAt: new Date().toISOString(),
    package: { id: quote.pkg.id, name: quote.pkg.name, proposedUsd: quote.pkg.proposedUsd },
    addons: quote.extras.map((a) => ({ id: a.id, name: a.name, proposedUsd: a.proposedUsd })),
    proposedTotalUsd: quote.totalUsd,
    distribution: quote.distribution,
    coinRelated: Boolean(config.coin),
    disclosure: config.disclosure,
    creative: {
      sponsor: config.sponsor.trim(),
      headline: config.headline.trim(),
      tickerLine: config.ticker.trim(),
      copy: config.copy.trim(),
      link: validatedUrl || null,
      hostNoun: config.talent,
      crtAccent: config.accent,
    },
    channels: routed.map((r) => ({ id: r.id, state: r.routeState, reason: r.reason })),
    guardrails: data.rules,
  };
}

function el(tag, attrs = {}, text = null) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "class") node.className = v;
    else if (v === true) node.setAttribute(k, "");
    else node.setAttribute(k, String(v));
  }
  if (text !== null) node.textContent = String(text);
  return node;
}

function initTicker() {
  const bar = document.querySelector("[data-ticker]");
  const btn = document.querySelector("[data-ticker-toggle]");
  if (!bar || !btn) return;
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  const setPaused = (paused) => {
    bar.dataset.paused = String(paused);
    btn.setAttribute("aria-pressed", String(paused));
    btn.textContent = paused ? "Run ticker" : "Pause";
  };
  setPaused(Boolean(reduced));
  btn.addEventListener("click", () => setPaused(bar.dataset.paused !== "true"));
}

function initPrint() {
  for (const btn of document.querySelectorAll("[data-print-kit]")) {
    btn.hidden = false;
    btn.addEventListener("click", () => window.print());
  }
}

function initChannelFilter() {
  const buttons = [...document.querySelectorAll("[data-ch-filter]")];
  const rows = [...document.querySelectorAll("[data-ch-status]")];
  const counter = document.querySelector("[data-ch-count]");
  if (!buttons.length || !rows.length) return;
  const apply = (mode) => {
    let shown = 0;
    for (const row of rows) {
      const ok = mode === "all" || row.dataset.chStatus === mode;
      row.hidden = !ok;
      if (ok) shown += 1;
    }
    for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset.chFilter === mode));
    if (counter) counter.textContent = `${shown} of ${rows.length} channels shown`;
  };
  for (const b of buttons) b.addEventListener("click", () => apply(b.dataset.chFilter));
  apply("all");
}

function renderThreadNodes(container, posts, talentObj, handle = "@officenoun") {
  container.replaceChildren(...posts.map((p) => {
    const li = el("li", { class: "thread-post" });
    const av = el("div", { class: "thread-avatar" });
    av.append(el("img", { src: talentObj.svg, alt: talentObj.alt, width: 44, height: 44 }));
    const bodyWrap = el("div");
    const meta = el("div", { class: "thread-meta" });
    const who = el("span");
    who.append(el("b", {}, "Office Noun"), document.createTextNode(` ${handle} · ${p.role}`));
    meta.append(who, el("span", {}, p.no));
    const count = el("span", { class: `thread-count${p.text.length > 280 ? " over" : ""}` }, `${p.text.length} / 280 chars${p.text.length > 280 ? " (trim before posting)" : ""}`);
    bodyWrap.append(meta, el("p", { class: "thread-body" }, p.text), count);
    li.append(av, bodyWrap);
    return li;
  }));
}

function renderRouteChips(container, routeMap, channels) {
  const byId = new Map(channels.map((c) => [c.id, c]));
  const items = Object.entries(routeMap).map(([id, state]) => {
    const name = byId.get(id)?.name ?? id;
    const cls = state === "on" ? "pill dark-live" : state === "manual" ? "pill operator" : "pill dark-block";
    const word = state === "on" ? "ON" : state === "manual" ? "MANUAL" : "BLOCKED";
    return el("span", { class: cls }, `${word}: ${name}`);
  });
  container.replaceChildren(...items);
}

function initSpecimens(data) {
  const talentById = new Map(data.talent.map((t) => [t.id, t]));

  const threadBtns = [...document.querySelectorAll("[data-thread-sample]")];
  const threadList = document.querySelector("[data-thread-list]");
  const threadRoutes = document.querySelector("[data-thread-routes]");
  const threadBadge = document.querySelector("[data-thread-badge]");
  if (threadBtns.length && threadList) {
    const showThread = (key) => {
      const sample = data.examples[key];
      if (!sample) return;
      for (const b of threadBtns) b.setAttribute("aria-pressed", String(b.dataset.threadSample === key));
      if (threadBadge) threadBadge.textContent = `SAMPLE · ${sample.distribution.toUpperCase()}`;
      renderThreadNodes(threadList, sample.posts, talentById.get(sample.talent) ?? data.talent[0]);
      if (threadRoutes) renderRouteChips(threadRoutes, sample.routes, data.channels);
    };
    for (const b of threadBtns) b.addEventListener("click", () => showThread(b.dataset.threadSample));
    showThread("nonCoinThread");
  }

  const slateBtns = [...document.querySelectorAll("[data-slate-id]")];
  const screen = document.querySelector("[data-specimen-crt]");
  if (slateBtns.length && screen) {
    const setText = (sel, val) => { const n = screen.querySelector(sel); if (n) n.textContent = val; };
    const showSlate = (id) => {
      const slate = data.examples.liveSlates.find((s) => s.id === id) ?? data.examples.liveSlates[0];
      const talent = talentById.get(slate.talent) ?? data.talent[0];
      for (const b of slateBtns) b.setAttribute("aria-pressed", String(b.dataset.slateId === slate.id));
      setText("[data-crt-bug]", slate.bug);
      setText("[data-crt-tc]", slate.timecode);
      setText("[data-crt-kicker]", slate.kicker);
      setText("[data-crt-headline]", slate.headline);
      setText("[data-crt-line]", slate.line);
      const spec = document.querySelector("[data-specimen-spec]");
      if (spec) spec.textContent = slate.spec;
      const img = screen.querySelector("[data-crt-img]");
      if (img) { img.src = talent.svg; img.alt = talent.alt; }
      const accent = slate.id === "quarantine" ? ACCENTS.gold : slate.id === "break" ? ACCENTS.blue : ACCENTS.red;
      screen.style.setProperty("--crt-accent", accent.main);
      screen.style.setProperty("--crt-accent-dark", accent.dark);
    };
    for (const b of slateBtns) b.addEventListener("click", () => showSlate(b.dataset.slateId));
    showSlate(data.examples.liveSlates[0].id);
  }
}

function initConfigurator(data) {
  const root = document.querySelector("[data-configurator]");
  if (!root) return;
  const q = (sel) => root.querySelector(sel);
  const talentById = new Map(data.talent.map((t) => [t.id, t]));
  const eligibleChannels = data.channels.filter((c) => ["live", "operator"].includes(c.status));

  const state = {
    packageId: data.packages[1].id,
    addonIds: [],
    selectedChannels: new Set(data.packages[1].defaultChannels),
    coin: false,
    sponsor: "Harbor Weather Co-op",
    disclosure: "paid wire",
    headline: "Live fog bell schedule",
    ticker: "Check marine layer visibility at El Segundo pier before walking.",
    copy: "One small page, updated every 15 minutes, no sign-up and no trackers.",
    url: "https://example.org/harbor-bell",
    talent: "phone",
    accent: "red",
  };

  const pkgBtns = [...document.querySelectorAll("[data-pick-package]")];
  const chBoxWrap = q("[data-cfg-channels]");
  const talentWrap = q("[data-cfg-talent]");
  const swatchWrap = q("[data-cfg-swatches]");
  const pkgSelect = q("#cfg-package");
  const addonTicker = q("#cfg-addon-ticker");
  const coinInput = q("#cfg-coin");
  const sponsorInput = q("#cfg-sponsor");
  const discSelect = q("#cfg-disclosure");
  const headInput = q("#cfg-headline");
  const tickInput = q("#cfg-ticker");
  const copyInput = q("#cfg-copy");
  const urlInput = q("#cfg-url");
  const briefOut = q("#cfg-brief");
  const copyBtn = q("#cfg-copy-brief");
  const dlBtn = q("#cfg-download-json");
  const statusEl = q("#cfg-status");
  const crt = q("[data-cfg-crt]");

  const chInputs = new Map();
  chBoxWrap.replaceChildren(...eligibleChannels.map((ch) => {
    const label = el("label", { class: "check-box" });
    const input = el("input", { type: "checkbox", value: ch.id });
    input.checked = state.selectedChannels.has(ch.id);
    input.addEventListener("change", () => {
      if (input.checked) state.selectedChannels.add(ch.id);
      else state.selectedChannels.delete(ch.id);
      update();
    });
    const text = el("span");
    text.append(el("strong", {}, ch.name), el("br"), el("small", { class: "mono" }, ch.coinLabel));
    label.append(input, text);
    chInputs.set(ch.id, { input, label, ch });
    return label;
  }));

  const talentBtns = data.talent.map((t) => {
    const b = el("button", { type: "button", class: "talent-btn", "data-talent": t.id, "aria-pressed": String(t.id === state.talent) });
    b.append(el("img", { src: t.svg, alt: "", width: 26, height: 26 }), document.createTextNode(`${t.name} · ${t.desk}`));
    b.addEventListener("click", () => { state.talent = t.id; update(); });
    return b;
  });
  talentWrap.replaceChildren(...talentBtns);

  const swatchBtns = Object.entries(ACCENTS).map(([id, a]) => {
    const b = el("button", { type: "button", class: "swatch-btn", "data-swatch": id, "aria-pressed": String(id === state.accent) }, a.label);
    b.style.background = a.main;
    b.style.borderColor = a.dark;
    b.addEventListener("click", () => { state.accent = id; update(); });
    return b;
  });
  swatchWrap.replaceChildren(...swatchBtns);

  const setPackage = (id, scrollToConfig = false) => {
    const pkg = data.packages.find((p) => p.id === id);
    if (!pkg) return;
    state.packageId = pkg.id;
    state.selectedChannels = new Set(pkg.defaultChannels);
    pkgSelect.value = pkg.id;
    update();
    if (scrollToConfig) root.scrollIntoView({ behavior: "auto" });
  };

  for (const b of pkgBtns) {
    b.addEventListener("click", () => setPackage(b.dataset.pickPackage, true));
  }
  pkgSelect.addEventListener("change", () => setPackage(pkgSelect.value, false));
  addonTicker.addEventListener("change", () => {
    state.addonIds = addonTicker.checked ? ["ticker-bug"] : [];
    update();
  });
  coinInput.addEventListener("change", () => {
    state.coin = coinInput.checked;
    if (state.coin) {
      state.selectedChannels.add("the-wire");
      state.selectedChannels.add("x-thread");
      if (state.disclosure === "sponsored by") state.disclosure = "#ad · paid wire";
      discSelect.value = state.disclosure;
    }
    update();
  });
  sponsorInput.addEventListener("input", () => { state.sponsor = sponsorInput.value; update(); });
  discSelect.addEventListener("change", () => { state.disclosure = discSelect.value; update(); });
  headInput.addEventListener("input", () => { state.headline = headInput.value; update(); });
  tickInput.addEventListener("input", () => { state.ticker = tickInput.value; update(); });
  copyInput.addEventListener("input", () => { state.copy = copyInput.value; update(); });
  urlInput.addEventListener("input", () => { state.url = urlInput.value; update(); });

  let latestBrief = "";
  let latestSpec = null;

  function update() {
    for (const b of pkgBtns) b.setAttribute("aria-pressed", String(b.dataset.pickPackage === state.packageId));
    for (const b of talentBtns) b.setAttribute("aria-pressed", String(b.dataset.talent === state.talent));
    for (const b of swatchBtns) b.setAttribute("aria-pressed", String(b.dataset.swatch === state.accent));

    addonTicker.disabled = state.coin;
    if (state.coin && addonTicker.checked) {
      addonTicker.checked = false;
      state.addonIds = [];
    }

    const quote = computeQuote(data, { packageId: state.packageId, addonIds: state.addonIds, coin: state.coin });
    const routed = routeChannels(data.channels, [...state.selectedChannels], { coin: state.coin });
    const routedById = new Map(routed.map((r) => [r.id, r]));

    for (const [id, item] of chInputs.entries()) {
      const r = routedById.get(id);
      const blocked = r?.routeState === "blocked";
      item.input.disabled = blocked;
      item.input.checked = !blocked && state.selectedChannels.has(id);
      item.label.classList.toggle("locked", blocked);
    }

    const urlCheck = safeHttpsUrl(state.url);
    const validatedUrl = urlCheck === null ? "" : urlCheck;
    const urlWarn = q("#cfg-url-help");
    if (urlCheck === null) {
      urlWarn.textContent = "Use a full https:// link with no spaces or credentials.";
      urlWarn.className = "field-help warn";
    } else {
      urlWarn.textContent = validatedUrl ? "Valid https:// link included in thread and brief." : "Optional; leave blank if you do not have a link yet.";
      urlWarn.className = "field-help";
    }

    const bytes = utf8Bytes(state.copy);
    q("#cfg-head-count").textContent = `${state.headline.length}/42`;
    q("#cfg-tick-count").textContent = `${state.ticker.length}/90`;
    q("#cfg-copy-count").textContent = `${bytes}/1900 bytes`;

    const accent = ACCENTS[state.accent] ?? ACCENTS.red;
    const talentObj = talentById.get(state.talent) ?? data.talent[0];
    crt.style.setProperty("--crt-accent", accent.main);
    crt.style.setProperty("--crt-accent-dark", accent.dark);
    crt.querySelector("[data-crt-bug]").textContent = state.coin ? "WIRE + X · PREVIEW" : "CH. 1 · PREVIEW";
    crt.querySelector("[data-crt-kicker]").textContent = `${state.disclosure.toUpperCase()} · ${state.sponsor.trim() || "SPONSOR"}`;
    crt.querySelector("[data-crt-headline]").textContent = state.headline.trim() || "YOUR HEADLINE HERE";
    crt.querySelector("[data-crt-line]").textContent = (state.ticker.trim() || state.copy.trim() || "YOUR TICKER LINE").toUpperCase();
    const img = crt.querySelector("[data-crt-img]");
    img.src = talentObj.svg;
    img.alt = talentObj.alt;

    const posts = splitThreadPosts({
      sponsor: state.sponsor,
      disclosure: state.disclosure,
      headline: state.headline,
      copy: state.copy,
      url: validatedUrl,
      coin: state.coin,
    });
    renderThreadNodes(q("[data-cfg-thread]"), posts, talentObj);

    const routeMap = Object.fromEntries(routed.map((r) => [r.id, r.routeState]));
    renderRouteChips(q("[data-cfg-routes]"), routeMap, data.channels);

    q("[data-cfg-total]").textContent = `$${quote.totalUsd}`;
    q("[data-cfg-quote-meta]").textContent = `${quote.pkg.name} · ${quote.distribution} · proposed only (checkout off)`;
    const warn = q("[data-cfg-coin-warn]");
    warn.hidden = !quote.coinWarning;
    warn.textContent = quote.coinWarning;

    latestBrief = buildBriefText({ config: state, quote, routed, validatedUrl });
    latestSpec = buildAdSpec({ data, config: state, quote, routed, validatedUrl });
    briefOut.value = latestBrief;
  }

  copyBtn.hidden = false;
  copyBtn.addEventListener("click", async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("no-clipboard");
      await navigator.clipboard.writeText(latestBrief);
      statusEl.textContent = "Brief copied. Nothing was sent from this page.";
    } catch {
      briefOut.focus();
      briefOut.select();
      statusEl.textContent = "Clipboard blocked. Select and copy the text box manually.";
    }
  });

  dlBtn.hidden = false;
  dlBtn.addEventListener("click", () => {
    if (!latestSpec) return;
    const blob = new Blob([JSON.stringify(latestSpec, null, 2) + "\n"], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "office-noun-paid-wire-brief.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 15_000);
    statusEl.textContent = "Saved office-noun-paid-wire-brief.json locally. Nothing was sent.";
  });

  update();
}

export function verifyReceiptObject(obj) {
  const checks = [];
  const add = (label, ok, detail) => checks.push({ label, ok: Boolean(ok), detail });
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
    add("Valid JSON object", false, "Paste a single JSON receipt object.");
    return { ok: false, checks };
  }
  add("Schema version", obj.schema === "officenoun.paid-wire-receipt/v1", obj.schema || "missing");
  add("Brief SHA-256", typeof obj.briefSha256 === "string" && /^[0-9a-f]{64}$/.test(obj.briefSha256), obj.briefSha256 ? "64-char hex present" : "missing or malformed");
  add("Disclosure label", typeof obj.disclosure === "string" && /paid|sponsor|#ad/i.test(obj.disclosure), obj.disclosure || "missing");
  const channels = Array.isArray(obj.channels) ? obj.channels : [];
  const chMap = new Map(channels.map((c) => [c?.id, c]));
  const wallsBlocked = !chMap.has("the-walls") || chMap.get("the-walls")?.state === "blocked";
  add("The Walls (Ch. 2) protected", wallsBlocked, wallsBlocked ? "blocked or excluded" : "must be blocked");
  if (obj.coinRelated) {
    const locked = ["office-tv-break", "office-tv-chyron", "the-loom", "shortwave", "pointcast-chain", "linkedin"];
    const leaks = locked.filter((id) => chMap.get(id)?.state === "on");
    add("Coin quarantine (wire-and-x)", obj.distribution === "wire-and-x" && leaks.length === 0, leaks.length ? `leaked to ${leaks.join(", ")}` : "locked to wire-and-x");
  } else {
    add("Distribution declared", obj.distribution === "all-eligible" || obj.distribution === "wire-and-x", obj.distribution || "missing");
  }
  const badUrls = channels.filter((c) => c?.proofUrl != null && safeHttpsUrl(c.proofUrl) === null).map((c) => c?.id || "unknown");
  add("Proof URLs are HTTPS", badUrls.length === 0, badUrls.length ? `invalid URL on ${badUrls.join(", ")}` : "all proof URLs valid or null");
  const honestMetrics = obj.audienceMetrics === "not-measured-yet" || obj.audienceMetrics === null || (typeof obj.audienceMetrics === "object" && !Array.isArray(obj.audienceMetrics));
  add("Audience metrics field", honestMetrics, typeof obj.audienceMetrics === "string" ? obj.audienceMetrics : honestMetrics ? "structured object or null" : "unexpected value");
  return { ok: checks.every((c) => c.ok), checks };
}

function initReceiptVerifier() {
  const input = document.querySelector("#rcpt-input");
  const btn = document.querySelector("#rcpt-verify");
  const sampleBtn = document.querySelector("#rcpt-load-sample");
  const list = document.querySelector("#rcpt-results");
  const status = document.querySelector("#rcpt-status");
  if (!input || !btn || !list) return;

  const run = () => {
    let parsed;
    try {
      parsed = JSON.parse(input.value);
    } catch {
      list.replaceChildren(el("li", {}, "FAIL: Invalid JSON. Check commas and quotes."));
      if (status) status.textContent = "Could not parse receipt JSON.";
      return;
    }
    const res = verifyReceiptObject(parsed);
    list.replaceChildren(...res.checks.map((c) => {
      const li = el("li", {});
      li.append(el("span", { class: `pill ${c.ok ? "live" : "restricted"}` }, c.ok ? "PASS" : "FAIL"), document.createTextNode(` ${c.label}: ${c.detail}`));
      return li;
    }));
    if (status) status.textContent = res.ok ? "All receipt checks passed locally. Nothing was sent." : "One or more checks failed. Review the items above.";
  };

  btn.hidden = false;
  btn.addEventListener("click", run);
  if (sampleBtn) {
    const sampleEl = document.getElementById("paid-wire-sample-receipt");
    if (sampleEl) {
      sampleBtn.hidden = false;
      sampleBtn.addEventListener("click", () => {
        try {
          input.value = JSON.stringify(JSON.parse(sampleEl.textContent), null, 2);
        } catch {
          input.value = sampleEl.textContent.trim();
        }
        run();
      });
    }
  }
}

function boot() {
  initTicker();
  initPrint();
  initChannelFilter();
  initReceiptVerifier();
  const payload = document.getElementById("paid-wire-data");
  if (!payload) return;
  try {
    const data = JSON.parse(payload.textContent);
    initSpecimens(data);
    initConfigurator(data);
  } catch {
    const status = document.querySelector("#cfg-status");
    if (status) status.textContent = "Interactive preview unavailable. The static rate card and specs remain usable.";
  }
}

if (typeof document !== "undefined") boot();
