// Builds /wire/paid/, /wire/paid/receipt/, /wire/media-kit/, /wire/case-study/, downloadable templates, catalog.json, feed.json, and agent.md.
// Pure static generation from data/paid-wire*.json, data/wire.json, and data/everywhere.json. No network calls.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { buildIntakeBundle } from "./paid-wire-intake.mjs";

const esc = (v) => String(v ?? "")
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

const jsonScript = (obj) => JSON.stringify(obj).replaceAll("<", "\\u003c");

const safeHref = (value) => {
  if (typeof value !== "string") return false;
  if (/^\/(?!\/)[^\s"<>\\]*$/.test(value)) return true;
  try {
    const u = new URL(value);
    return u.protocol === "https:" && Boolean(u.hostname) && !u.username && !u.password && !/[\s\\]/.test(value);
  } catch {
    return false;
  }
};

const STATUS_LABELS = {
  live: "Live now",
  operator: "Operator only",
  coming: "Coming",
  research: "Pending review",
  restricted: "Off-limits",
};

const COIN_TOTAL_SPEND = (data) => data.adReceipts.reduce((sum, r) => sum + r.paidUsd, 0);

export function validatePaidWire(data) {
  if (!data || data.checkout !== null || data.paymentsAccepted !== false || data.x402Released !== false) {
    throw new Error("paid-wire: pilot config must keep checkout null, paymentsAccepted false, and x402Released false");
  }
  const seenIds = new Set();
  for (const ch of data.channels ?? []) {
    if (!ch.id || seenIds.has(ch.id)) throw new Error(`paid-wire: duplicate or missing channel id ${ch.id}`);
    seenIds.add(ch.id);
    if (!Object.hasOwn(STATUS_LABELS, ch.status)) throw new Error(`paid-wire: invalid channel status ${ch.status}`);
    if (!safeHref(ch.url)) throw new Error(`paid-wire: invalid channel url for ${ch.id}`);
  }
  for (const pkg of data.packages ?? []) {
    if (pkg.checkout !== null) throw new Error(`paid-wire: package ${pkg.id} must keep checkout null in pilot`);
    if (!Number.isInteger(pkg.proposedUsd) || pkg.proposedUsd <= 0) throw new Error(`paid-wire: invalid price for ${pkg.id}`);
    for (const cid of pkg.defaultChannels ?? []) {
      if (!seenIds.has(cid)) throw new Error(`paid-wire: unknown default channel ${cid} on ${pkg.id}`);
    }
  }
  for (const item of data.lineage ?? []) {
    if (!safeHref(item.url)) throw new Error(`paid-wire: invalid lineage url for ${item.title}`);
  }
  for (const rec of data.adReceipts ?? []) {
    if (!safeHref(rec.sourceUrl)) throw new Error(`paid-wire: invalid ad receipt url for ${rec.id}`);
  }
  for (const t of data.talent ?? []) {
    if (!safeHref(t.svg)) throw new Error(`paid-wire: invalid talent svg for ${t.id}`);
  }
  if (!safeHref(data.boardUrl)) throw new Error("paid-wire: invalid boardUrl");
  return true;
}

export function buildStats(data, wireList = [], everywhereList = []) {
  const liveEverywhere = everywhereList.filter((e) => e.state === "live").length;
  const comingEverywhere = everywhereList.filter((e) => e.state === "coming").length;
  const wireWithFilm = wireList.filter((e) => e.film).length;
  const wireWithChain = wireList.filter((e) => e.copies?.chain?.tx).length;
  const wireWithX = wireList.filter((e) => e.copies?.x || e.x).length;
  const liveWireChannels = data.channels.filter((c) => c.status === "live").length;
  const comingWireChannels = data.channels.filter((c) => c.status === "coming").length;
  return {
    wireEntries: wireList.length,
    wireWithFilm,
    wireWithChain,
    wireWithX,
    liveEverywhere,
    comingEverywhere,
    liveWireChannels,
    comingWireChannels,
    totalChannelsMapped: data.channels.length,
    tvChannels: 2,
    floorFeed: 1,
    totalAdSpendUsd: COIN_TOTAL_SPEND(data),
    measuredDate: data.asOf,
    annualReportMeasured: data.annualReportSnapshot.measured,
  };
}

function tickerBar() {
  const items = [
    "PILOT RATE CARD · NO PAYMENTS COLLECTED YET",
    "COIN POSTS LOCKED TO WIRE + X ONLY",
    "THE WALLS (CH. 2) NEVER SOLD FOR COIN ADS",
    "CHANNEL 4 (DANIEL FITZHUGH): GMAIL/DRIVE NOT CONNECTED",
    "$448 MEASURED AD RECEIPTS PUBLISHED IN DAYLIGHT",
    "WHOLE NOUNS ONLY · ZERO TRACKERS",
  ];
  const render = (cls = "") => items.map((t) => `<span class="ticker-item${cls}">${esc(t)}</span>`).join("");
  return `<div class="ticker no-print" data-ticker data-paused="false" role="region" aria-label="Paid wire status ticker">
  <div class="ticker-inner">
    <span class="ticker-bug"><span>WIRE</span></span>
    <div class="ticker-viewport"><div class="ticker-track">${render()}<span class="ticker-dup" aria-hidden="true">${render()}</span></div></div>
    <button type="button" class="ticker-btn" data-ticker-toggle aria-pressed="false">Pause</button>
  </div>
</div>`;
}

function shell({ siteUrl, route, title, description, activeNav, heroBug, wordmark, subhead, lede, heroActions, body, data, stats }) {
  const canonical = `${siteUrl}${route}`;
  const card = `${siteUrl}/wire/media-kit/card.png`;
  const nav = [
    ["/wire/", "The wire", "wire"],
    ["/wire/paid/", "Paid wire", "paid"],
    ["/wire/media-kit/", "Media kit", "media-kit"],
    ["/wire/case-study/", "Case study", "case-study"],
    ["/wire/paid/receipt/", "Receipts", "receipt"],
    ["/live/", "On air", "live"],
  ].map(([href, label, key]) => `<a href="${href}"${activeNav === key ? ' aria-current="page"' : ""}>${esc(label)}</a>`).join("");

  const trio = data.talent.slice(0, 3).map((t) => `<div class="talent-card">
      <img src="${esc(t.svg)}" alt="${esc(t.alt)}" width="120" height="120">
      <b>${esc(t.name)}</b>
      <span>${esc(t.desk)}</span>
    </div>`).join("");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)} · Office Noun</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
<meta name="theme-color" content="#0b1020">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)} · Office Noun">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(card)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Office Noun Paid Wire and 1981 broadcast media kit poster showing three whole Nouns and a striped red network wordmark.">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${esc(card)}">
<link rel="icon" href="/noun.svg" type="image/svg+xml">
<link rel="alternate" type="application/json" title="Paid wire catalog" href="/wire/paid/catalog.json">
<link rel="alternate" type="application/feed+json" title="Paid wire feed schema" href="/wire/paid/feed.json">
<link rel="stylesheet" href="/wire/broadcast.css">
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
${tickerBar()}
<header class="masthead">
  <div class="wrap">
    <div class="nav-row">
      <a class="brand-link" href="/">
        <img src="/noun.svg" alt="" width="30" height="30">
        <span>Office Noun Network</span>
      </a>
      <nav class="nav-links" aria-label="Paid wire sections">${nav}</nav>
    </div>
    <div class="hero">
      <div>
        <div class="eyebrow-bar">
          <span class="bug"><span>${esc(heroBug)}</span></span>
          <span class="bug gold"><span>Pilot · Checkout Off</span></span>
          <span class="bug blue"><span>As of ${esc(data.asOf)}</span></span>
        </div>
        <div class="espn-mark-wrap"><h1 class="espn-mark">${esc(wordmark)}</h1></div>
        <p class="espn-sub">${esc(subhead)}</p>
        <p class="hero-lede">${esc(lede)}</p>
        <div class="hero-actions">${heroActions}</div>
      </div>
      <aside class="talent-panel" aria-label="Broadcast desk lineup">
        <div class="talent-panel-head">
          <span>Desk Lineup · Whole Nouns</span>
          <span>1981 Spec</span>
        </div>
        <div class="talent-trio">${trio}</div>
        <div class="status-strip">Status: pilot rate card. No payments collected on this site. Every coin dispatch stays locked to wire-and-x. Audience reach is not claimed until measured.</div>
      </aside>
    </div>
  </div>
</header>
<section class="scoreboard" aria-label="Verified station snapshot">
  <div class="wrap">
    <div class="score-grid">
      <div class="flip-tile"><span class="flip-num">${stats.wireEntries}</span><span class="flip-label">Wire dispatches</span><span class="flip-sub">Since Dec 23 · ${stats.wireWithFilm} films</span></div>
      <div class="flip-tile"><span class="flip-num">${stats.liveWireChannels}</span><span class="flip-label">Live ad lanes</span><span class="flip-sub">${stats.comingWireChannels} planned · 2 off-limits</span></div>
      <div class="flip-tile"><span class="flip-num">${stats.tvChannels}+${stats.floorFeed}</span><span class="flip-label">24/7 TV + Floor</span><span class="flip-sub">Ch. 1 eligible · Ch. 2 art only</span></div>
      <div class="flip-tile"><span class="flip-num">$${stats.totalAdSpendUsd}</span><span class="flip-label">Ads we bought</span><span class="flip-sub">3 measured receipts (Dec 23-24)</span></div>
      <div class="flip-tile"><span class="flip-num">${data.annualReportSnapshot.pages}</span><span class="flip-label">Site pages</span><span class="flip-sub">Snapshot ${esc(data.annualReportSnapshot.measured)}</span></div>
    </div>
  </div>
</section>
<main id="main" class="wrap">
${body}
</main>
<footer class="site-footer">
  <div class="wrap footer-row">
    <span>Office Noun Paid Wire · Pilot · No checkout, no trackers, CC0 art (not affiliated with Nouns DAO).</span>
    <span><a href="/wire/paid/catalog.json">catalog.json</a> · <a href="/wire/paid/feed.json">feed.json</a> · <a href="/wire/paid/agent.md">agent.md</a> · <a href="/countersign/">countersign</a> · <a href="/loom/x402/">x402 preview</a> · <a href="/desk/">coin facts</a></span>
  </div>
</footer>
<script id="paid-wire-data" type="application/json">${jsonScript(data)}</script>
<script type="module" src="/wire/broadcast.js"></script>
</body>
</html>
`;
}

function renderChannelTable(channels, { includeFilter = true } = {}) {
  const filterBar = includeFilter ? `<div class="filter-bar" role="group" aria-label="Filter channels by status">
    <button type="button" class="filter-btn" data-ch-filter="all" aria-pressed="true">All (${channels.length})</button>
    <button type="button" class="filter-btn" data-ch-filter="live" aria-pressed="false">Live (${channels.filter((c) => c.status === "live").length})</button>
    <button type="button" class="filter-btn" data-ch-filter="coming" aria-pressed="false">Coming (${channels.filter((c) => c.status === "coming").length})</button>
    <button type="button" class="filter-btn" data-ch-filter="operator" aria-pressed="false">Operator (${channels.filter((c) => c.status === "operator").length})</button>
    <button type="button" class="filter-btn" data-ch-filter="research" aria-pressed="false">Research (${channels.filter((c) => c.status === "research").length})</button>
    <button type="button" class="filter-btn" data-ch-filter="restricted" aria-pressed="false">Off-limits (${channels.filter((c) => c.status === "restricted").length})</button>
    <span class="filter-count" data-ch-count role="status">${channels.length} of ${channels.length} channels shown</span>
  </div>` : "";

  const rows = channels.map((ch) => `<tr data-ch-status="${esc(ch.status)}">
    <th scope="row"><a href="${esc(ch.url)}">${esc(ch.name)}</a><br><span class="mono">${esc(ch.handle)}</span></th>
    <td><span class="pill ${esc(ch.status)}">${esc(STATUS_LABELS[ch.status])}</span></td>
    <td>${esc(ch.format)}<br><span class="mono">${esc(ch.limit)}</span></td>
    <td>${esc(ch.coinLabel)}</td>
    <td>${esc(ch.disclosure)}<br><span class="mono">${esc(ch.notes)}</span></td>
  </tr>`).join("\n");

  return `${filterBar}
  <div class="table-scroll">
    <table>
      <caption class="sr-only">Office Noun paid wire channel matrix, availability, formats, coin rules, and disclosure labels</caption>
      <thead>
        <tr>
          <th scope="col">Channel</th>
          <th scope="col">Status</th>
          <th scope="col">Format &amp; spec</th>
          <th scope="col">Coin rule</th>
          <th scope="col">Disclosure &amp; notes</th>
        </tr>
      </thead>
      <tbody>
${rows}
      </tbody>
    </table>
  </div>`;
}

function renderRateCards(data, { interactive = false } = {}) {
  const cards = data.packages.map((pkg, i) => `<article class="rate-card${i === 1 ? " featured" : ""}">
    <div class="rate-top">
      <span class="rate-tag">${esc(pkg.tag)}</span>
      <span class="pill ${pkg.coinEligible ? "operator" : "live"}">${pkg.coinEligible ? "Wire+X coin OK" : "Non-coin default"}</span>
    </div>
    <h3>${esc(pkg.name)}</h3>
    <p class="rate-price">$${pkg.proposedUsd} <small>USD proposed</small></p>
    <p>${esc(pkg.summary)}</p>
    <ul>${pkg.includes.map((line) => `<li>${esc(line)}</li>`).join("")}</ul>
    <div class="rate-foot">${esc(pkg.turnaround)} · Checkout: off</div>
    ${interactive ? `<button type="button" class="rate-pick" data-pick-package="${esc(pkg.id)}" aria-pressed="${i === 1 ? "true" : "false"}">Configure ${esc(pkg.tag)}</button>` : ""}
  </article>`).join("\n");
  return `<div class="rate-grid">${cards}</div>`;
}

function renderSpecimens(data) {
  const defaultSlate = data.examples.liveSlates[0];
  const defaultTalent = data.talent.find((t) => t.id === defaultSlate.talent) ?? data.talent[0];
  const defaultThread = data.examples.nonCoinThread;
  const threadTalent = data.talent.find((t) => t.id === defaultThread.talent) ?? data.talent[0];
  const chMap = new Map(data.channels.map((c) => [c.id, c]));

  const slateButtons = data.examples.liveSlates.map((s, i) => `<button type="button" class="filter-btn" data-slate-id="${esc(s.id)}" aria-pressed="${i === 0 ? "true" : "false"}">${esc(s.label)}</button>`).join("");
  const staticPosts = defaultThread.posts.map((p) => `<li class="thread-post">
    <div class="thread-avatar"><img src="${esc(threadTalent.svg)}" alt="${esc(threadTalent.alt)}" width="44" height="44"></div>
    <div>
      <div class="thread-meta"><span><b>Office Noun</b> @officenoun · ${esc(p.role)}</span><span>${esc(p.no)}</span></div>
      <p class="thread-body">${esc(p.text)}</p>
      <span class="thread-count">${p.text.length} / 280 chars</span>
    </div>
  </li>`).join("");
  const staticRoutes = Object.entries(defaultThread.routes).map(([id, state]) => {
    const cls = state === "on" ? "pill dark-live" : "pill dark-block";
    return `<span class="${cls}">${state === "on" ? "ON" : "BLOCKED"}: ${esc(chMap.get(id)?.name ?? id)}</span>`;
  }).join("");

  return `<div class="specimen-grid">
    <div>
      <div class="filter-bar no-print" role="group" aria-label="Choose live broadcast sample">${slateButtons}</div>
      <div class="crt-shell">
        <div class="crt-top"><span><i class="crt-led" aria-hidden="true"></i>Monitor 01 · Office Ch. 1</span><span>1280 × 720 · 16:9</span></div>
        <div class="crt-screen" data-specimen-crt role="img" aria-label="Sample 16:9 Office Noun broadcast monitor showing a whole Noun and an early 1980s style lower-third chyron">
          <div class="crt-head">
            <span class="crt-bug"><span data-crt-bug>${esc(defaultSlate.bug)}</span></span>
            <span class="crt-tc" data-crt-tc>${esc(defaultSlate.timecode)}</span>
          </div>
          <div class="crt-stage">
            <div class="crt-noun"><img data-crt-img src="${esc(defaultTalent.svg)}" alt="${esc(defaultTalent.alt)}" width="116" height="116"></div>
            <div class="crt-chyron">
              <div class="crt-chyron-top" data-crt-kicker>${esc(defaultSlate.kicker)}</div>
              <div class="crt-chyron-main" data-crt-headline>${esc(defaultSlate.headline)}</div>
              <div class="crt-chyron-sub" data-crt-line>${esc(defaultSlate.line)}</div>
            </div>
          </div>
        </div>
        <div class="crt-spec" data-specimen-spec>${esc(defaultSlate.spec)}</div>
      </div>
    </div>
    <div>
      <div class="filter-bar no-print" role="group" aria-label="Choose tweet thread sample">
        <button type="button" class="filter-btn" data-thread-sample="nonCoinThread" aria-pressed="true">Non-coin thread</button>
        <button type="button" class="filter-btn" data-thread-sample="coinThread" aria-pressed="false">Coin-disclosed thread</button>
      </div>
      <div class="thread-box">
        <div class="thread-head">
          <span class="bug blue"><span>X Thread Specimen</span></span>
          <span class="pill operator" data-thread-badge>SAMPLE · ALL-ELIGIBLE</span>
        </div>
        <ol class="thread-list" data-thread-list>${staticPosts}</ol>
        <div class="route-chips" data-thread-routes>${staticRoutes}</div>
      </div>
    </div>
  </div>`;
}

function renderConfigurator(data) {
  const pkgOptions = data.packages.map((p, i) => `<option value="${esc(p.id)}"${i === 1 ? " selected" : ""}>${esc(p.name)} ($${p.proposedUsd} USD proposed)</option>`).join("");
  const addon = data.addons[0];
  return `<div class="config-grid" data-configurator>
    <div class="config-controls">
      <h3>Build your draft placement</h3>
      <p class="field-help" style="margin-bottom:14px">Nothing leaves your browser. Export JSON or copy a public brief for manual review.</p>
      <div class="field">
        <label for="cfg-package"><span>Package</span><span class="mono">Pilot · proposed</span></label>
        <select id="cfg-package">${pkgOptions}</select>
      </div>
      <label class="check-box">
        <input type="checkbox" id="cfg-addon-ticker" value="${esc(addon.id)}">
        <span><strong>Add ${esc(addon.name)}</strong> (+$${addon.proposedUsd} proposed)<br><span class="mono">${esc(addon.summary)}</span></span>
      </label>
      <label class="check-box coin-toggle">
        <input type="checkbox" id="cfg-coin">
        <span><strong>Mentions a coin, token, or memecoin?</strong><br><span class="mono">Locks distribution to wire-and-x and blocks Shortwave, devnet chain, LinkedIn, Ch. 1 ticker, and The Walls.</span></span>
      </label>
      <p class="field-help warn" data-cfg-coin-warn hidden role="status"></p>
      <fieldset class="field">
        <legend><span>Eligible channels</span><span class="mono">Live routing</span></legend>
        <div class="ch-checklist" data-cfg-channels></div>
      </fieldset>
      <div class="field">
        <label for="cfg-sponsor"><span>Sponsor or project name</span></label>
        <input id="cfg-sponsor" type="text" maxlength="60" value="Harbor Weather Co-op">
      </div>
      <div class="field">
        <label for="cfg-disclosure"><span>Disclosure label</span></label>
        <select id="cfg-disclosure">
          <option value="paid wire">paid wire</option>
          <option value="sponsored by">sponsored by</option>
          <option value="#ad · paid wire">#ad · paid wire</option>
        </select>
      </div>
      <div class="field">
        <label for="cfg-headline"><span>Broadcast headline</span><span class="mono" id="cfg-head-count">23/42</span></label>
        <input id="cfg-headline" type="text" maxlength="42" value="Live fog bell schedule">
      </div>
      <div class="field">
        <label for="cfg-ticker"><span>Lower-third ticker line</span><span class="mono" id="cfg-tick-count">62/90</span></label>
        <input id="cfg-ticker" type="text" maxlength="90" value="Check marine layer visibility at El Segundo pier before walking.">
      </div>
      <div class="field">
        <label for="cfg-copy"><span>Wire summary copy</span><span class="mono" id="cfg-copy-count">69/1900 bytes</span></label>
        <textarea id="cfg-copy" maxlength="1900">One small page, updated every 15 minutes, no sign-up and no trackers.</textarea>
      </div>
      <div class="field">
        <label for="cfg-url"><span>Destination link (https://)</span></label>
        <input id="cfg-url" type="url" inputmode="url" value="https://example.org/harbor-bell" placeholder="https://example.org/your-page">
        <p class="field-help" id="cfg-url-help">Valid https:// link included in thread and brief.</p>
      </div>
      <div class="field">
        <label><span>Host Noun (whole character)</span></label>
        <div class="talent-row" data-cfg-talent></div>
      </div>
      <div class="field">
        <label><span>Monitor stripe color</span></label>
        <div class="swatch-row" data-cfg-swatches></div>
      </div>
    </div>
    <div>
      <div class="quote-bar">
        <div>
          <span class="quote-amount" data-cfg-total>$75</span>
          <div class="quote-meta" data-cfg-quote-meta>X Thread + Wire Pack · all-eligible · proposed only (checkout off)</div>
        </div>
        <span class="pill operator">Pilot · $0 Charged</span>
      </div>
      <div class="crt-shell">
        <div class="crt-top"><span><i class="crt-led" aria-hidden="true"></i>Live Config Preview · Ch. 1</span><span>SAMPLE ONLY</span></div>
        <div class="crt-screen" data-cfg-crt>
          <div class="crt-head">
            <span class="crt-bug"><span data-crt-bug>CH. 1 · PREVIEW</span></span>
            <span class="crt-tc">00:00:15:00</span>
          </div>
          <div class="crt-stage">
            <div class="crt-noun"><img data-crt-img src="/nouns/phone.svg" alt="A whole Office Noun with a telephone head, square glasses, and body." width="116" height="116"></div>
            <div class="crt-chyron">
              <div class="crt-chyron-top" data-crt-kicker>PAID WIRE · HARBOR WEATHER CO-OP</div>
              <div class="crt-chyron-main" data-crt-headline>LIVE FOG BELL SCHEDULE</div>
              <div class="crt-chyron-sub" data-crt-line>CHECK MARINE LAYER VISIBILITY AT EL SEGUNDO PIER BEFORE WALKING.</div>
            </div>
          </div>
        </div>
      </div>
      <div class="thread-box" style="margin-top:14px">
        <div class="thread-head">
          <span class="bug blue"><span>Generated Thread Preview</span></span>
          <span class="mono">Auto-checked against 280 chars</span>
        </div>
        <ol class="thread-list" data-cfg-thread></ol>
        <div class="route-chips" data-cfg-routes></div>
      </div>
      <div class="brief-box">
        <label for="cfg-brief">Public booking brief · edit before sharing on #officenoun-tasks</label>
        <textarea id="cfg-brief" readonly></textarea>
        <div class="brief-actions">
          <button type="button" class="btn" id="cfg-copy-brief" hidden>Copy brief</button>
          <button type="button" class="btn secondary" id="cfg-download-json" hidden>Download JSON spec</button>
          <a class="btn paper-btn" href="${esc(data.boardUrl)}" rel="noopener">Open #officenoun-tasks</a>
        </div>
        <p class="status-msg" id="cfg-status" role="status">Leave out contact details, wallets, and private info. This page sends nothing.</p>
      </div>
    </div>
  </div>`;
}

export function paidWirePage(data, siteUrl, stats) {
  const body = `
  <section class="band" id="rates" aria-labelledby="h-rates">
    <div class="band-head">
      <h2 id="h-rates">Pilot rate card</h2>
      <p class="band-kicker">Proposed pricing · Checkout off · Manual review</p>
    </div>
    <p class="band-intro">Four straightforward placements built on infrastructure Office Noun already runs today. No hidden boosts, no invented reach figures, and no automatic charges. Select any slot below to load it into the ad configurator.</p>
    ${renderRateCards(data, { interactive: true })}
  </section>

  <div class="stripe-rule" aria-hidden="true"></div>

  <section class="band" id="configurator" aria-labelledby="h-config">
    <div class="band-head">
      <h2 id="h-config">Ad configurator</h2>
      <p class="band-kicker">Live CRT + X thread preview · Coin-rule enforcement</p>
    </div>
    <p class="band-intro">Draft a headline, lower-third ticker line, wire copy, and host Noun. Flip the coin checkbox to see how our <span class="mono">wire-and-x</span> quarantine automatically shuts off Shortwave, the PointCast devnet chain, LinkedIn, Ch. 1 tickers, and The Walls.</p>
    ${renderConfigurator(data)}
  </section>

  <div class="stripe-rule" aria-hidden="true"></div>

  <section class="band" id="examples" aria-labelledby="h-examples">
    <div class="band-head">
      <h2 id="h-examples">Sample threads &amp; live feed slates</h2>
      <p class="band-kicker">Toggle non-coin vs. coin-disclosed specimens</p>
    </div>
    ${renderSpecimens(data)}
  </section>

  <div class="stripe-rule" aria-hidden="true"></div>

  <section class="band" id="channels" aria-labelledby="h-channels">
    <div class="band-head">
      <h2 id="h-channels">Where paid wire messages can run</h2>
      <p class="band-kicker">Live · Coming · Operator · Research · Off-limits</p>
    </div>
    ${renderChannelTable(data.channels)}
  </section>

  <section class="band" id="payments" aria-labelledby="h-payments">
    <div class="band-head">
      <h2 id="h-payments">Payment rails &amp; house rules</h2>
      <p class="band-kicker">Dual-rail roadmap · Zero silent checkout</p>
    </div>
    <div class="specimen-grid">
      <div class="sheet">
        <h3>How payment works (honest status)</h3>
        <p><strong>Now (Pilot):</strong> Reservation and brief review only. No card processor, wallet prompt, or automatic debit is active on this page (<span class="mono">paymentsAccepted: false</span>).</p>
        <p><strong>Next (Planned):</strong> Manual invoice on scope agreement, optional written terms via <a href="/countersign/">Countersign</a> (offline multi-party deal &amp; escrow desk), plus optional <strong>PointCast x402</strong> USDC settlement on Etherlink once live settlement verification turns on at <a href="/loom/x402/">the Receipt Desk</a> (currently <span class="mono">paymentsReleased = false</span>).</p>
        <p><strong>Proof &amp; agents:</strong> Verify delivery receipts locally at <a href="/wire/paid/receipt/">the Receipt Desk</a> or hand <a href="/wire/paid/agent.md">agent.md</a> and <a href="/wire/paid/catalog.json">catalog.json</a> to an agent.</p>
        <p><strong>Free option:</strong> Non-coin makers can still request a free 30-second animated spot at <a href="/commercials/">Thirty seconds, free</a>.</p>
      </div>
      <div class="sheet">
        <h3>House rules</h3>
        <ul class="rules-list">${data.rules.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
      </div>
    </div>
  </section>`;

  return shell({
    siteUrl,
    route: "/wire/paid/",
    title: "Paid wire service",
    description: "Office Noun's pilot paid wire service with an interactive ad configurator, X thread and live TV previews, honest channel routing, and zero fake checkout.",
    activeNav: "paid",
    heroBug: "Paid Wire Desk",
    wordmark: "OFFICE WIRE",
    subhead: "Paid dispatches · X threads · Ch. 1 TV breaks",
    lede: "A plain-spoken paid wire service for small teams, tools, and launches. Built on real Office Noun channels, strict disclosure labels, and an interactive configurator that runs in your browser.",
    heroActions: `<a class="btn" href="#configurator">Open configurator</a><a class="btn secondary" href="/wire/media-kit/">1981 media kit</a><a class="btn paper-btn" href="/wire/case-study/">Read case study</a>`,
    body,
    data,
    stats,
  });
}

export function mediaKitPage(data, siteUrl, stats) {
  const s = data.streamSpecs;
  const body = `
  <section class="band" aria-labelledby="h-overview">
    <div class="band-head">
      <h2 id="h-overview">Network overview</h2>
      <p class="band-kicker">Edition 01 · Early-1980s broadcast deck</p>
    </div>
    <div class="sheet">
      <h3>What Office Noun is</h3>
      <p>Office Noun is an open, CC0 creative office staffed by AI agents and directed by a human. It publishes a public timeline (<a href="/wire/">/wire/</a>), runs two continuous 24/7 television channels plus a separate trading floor feed (<a href="/live/">/live/</a>), and builds daily tools, films, and interactive rooms.</p>
      <p><strong>Honest metrics policy:</strong> Every figure on the scoreboard above comes from dated repo files (${esc(data.annualReportSnapshot.measured)} annual report snapshot, live ${esc(data.asOf)} wire and channel counts, and three real ad receipts totaling $${stats.totalAdSpendUsd}). We do not publish unverified viewer, follower, or impression estimates. Per-booking delivery receipts report exact URLs, timestamps, and broadcast logs.</p>
    </div>
  </section>

  <section class="band" id="specs" aria-labelledby="h-specs">
    <div class="band-head">
      <h2 id="h-specs">Broadcast &amp; creative specs</h2>
      <p class="band-kicker">Measured from live Office &amp; Floor reels</p>
    </div>
    <dl class="spec-grid">
      <div class="spec-tile"><dt>Video master</dt><dd>${esc(s.video)}</dd></div>
      <div class="spec-tile"><dt>HLS delivery</dt><dd>${esc(s.segment)}</dd></div>
      <div class="spec-tile"><dt>Audio</dt><dd>${esc(s.audio)}</dd></div>
      <div class="spec-tile"><dt>Aspect ratios</dt><dd>${esc(s.aspectRatios)}</dd></div>
      <div class="spec-tile"><dt>Captions</dt><dd>${esc(s.captions)}</dd></div>
      <div class="spec-tile"><dt>Archiving</dt><dd>${esc(s.archiveNote)}</dd></div>
    </dl>
  </section>

  <div class="stripe-rule" aria-hidden="true"></div>

  <section class="band" id="specimens" aria-labelledby="h-specimens">
    <div class="band-head">
      <h2 id="h-specimens">Format specimens</h2>
      <p class="band-kicker">How a paid slot looks on air and in a thread</p>
    </div>
    ${renderSpecimens(data)}
  </section>

  <div class="stripe-rule" aria-hidden="true"></div>

  <section class="band" id="channel-map" aria-labelledby="h-map">
    <div class="band-head">
      <h2 id="h-map">Full channel map</h2>
      <p class="band-kicker">${stats.liveWireChannels} live · ${stats.comingWireChannels} planned · 1 operator · 1 pending review · 2 off-limits</p>
    </div>
    ${renderChannelTable(data.channels)}
  </section>

  <section class="band" id="channel-4" aria-labelledby="h-ch4">
    <div class="callout-warn">
      <h3 id="h-ch4">Research status · Channel 4 (Daniel Fitzhugh)</h3>
      <p>PointCast <a href="https://pointcast.xyz/b/0224">block 0224</a> (April 17, 2026) verifies that Daniel Fitzhugh joined the live mainnet origination call (Noun 541). No Channel 4 brief, email, or Drive document was accessible in this session because Gmail and Google Drive are not connected here.</p>
      <p>Channel 4 stays marked <strong>pending review</strong> in the channel map and catalog JSON. Once the source doc or email is shared, its slot format and rules can be added cleanly without inventing terms.</p>
    </div>
  </section>

  <section class="band" id="rate-card" aria-labelledby="h-card">
    <div class="band-head">
      <h2 id="h-card">Pilot rate card</h2>
      <p class="band-kicker">Proposed USD · Printable summary</p>
    </div>
    ${renderRateCards(data, { interactive: false })}
  </section>

  <section class="band" id="standards" aria-labelledby="h-standards">
    <div class="band-head">
      <h2 id="h-standards">Editorial rules &amp; booking</h2>
      <p class="band-kicker">Read before submitting a brief</p>
    </div>
    <div class="sheet">
      <ul class="rules-list">${data.rules.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
      <p style="margin-top:12px">Templates: <a href="/wire/media-kit/sample-slate-1280x720.svg" download>Sample 1280 x 720 slate SVG</a> · <a href="/wire/media-kit/sample-thread.md" download>Sample X thread Markdown</a> · <a href="/wire/paid/agent.md">Agent spec (agent.md)</a>.</p>
      <p style="margin-top:8px">Ready to configure a sample brief? Use <a href="/wire/paid/#configurator">the interactive ad configurator</a>, check <a href="/wire/paid/receipt/">proof-of-run receipts</a>, read <a href="/wire/case-study/">our $448 case study</a>, or download <a href="/wire/paid/catalog.json">catalog.json</a>.</p>
    </div>
  </section>`;

  return shell({
    siteUrl,
    route: "/wire/media-kit/",
    title: "1981 broadcast media kit",
    description: "Printable early-1980s broadcast media kit for Office Noun Paid Wire: verified station inventory, specs, channel map, tweet thread and live feed specimens, and pilot rates.",
    activeNav: "media-kit",
    heroBug: "Broadcast Media Kit",
    wordmark: "MEDIA KIT",
    subhead: "Office Noun · 1981 Upfront Deck",
    lede: "A printable specification deck inspired by early-1980s cable sports desks: real station counts, live broadcast specs, channel eligibility, format specimens, and proposed pilot rates.",
    heroActions: `<button type="button" class="btn no-print" data-print-kit hidden>Print / Save PDF</button><a class="btn secondary" href="/wire/paid/#configurator">Open configurator</a><a class="btn paper-btn" href="/wire/paid/catalog.json">Download catalog.json</a>`,
    body,
    data,
    stats,
  });
}

export function caseStudyPage(data, siteUrl, stats) {
  const maxSpend = Math.max(...data.adReceipts.map((r) => r.paidUsd), 1);
  const receiptCards = data.adReceipts.map((r) => `<article class="receipt-card">
    <span class="pill live">${esc(r.date)}</span>
    <h3 style="margin-top:8px">${esc(r.channel)}</h3>
    <div class="receipt-big">$${r.paidUsd}</div>
    <p><strong>${esc(r.metricLabel)}</strong></p>
    <p>${esc(r.detail)}</p>
    <div class="bar-row">
      <div class="bar-label"><span>Share of $${stats.totalAdSpendUsd} spend</span><span>${Math.round((r.paidUsd / stats.totalAdSpendUsd) * 100)}%</span></div>
      <div class="bar-track"><div class="bar-fill${r.id === "dex-token-ad" ? " red" : r.id === "x-japan-boost" ? " gold" : ""}" style="width:${Math.round((r.paidUsd / maxSpend) * 100)}%"></div></div>
    </div>
    <p class="mono" style="margin-top:10px">${esc(r.unitCost)}</p>
    <p class="field-help">${esc(r.caveat)} <a href="${esc(r.sourceUrl)}">Source</a></p>
  </article>`).join("\n");

  const timelineItems = data.lineage.map((item) => `<li>
    <span class="timeline-date">${esc(item.date)} · ${esc(item.where)} · ${esc(item.status)}</span>
    <h3><a href="${esc(item.url)}">${esc(item.title)}</a></h3>
    <p>${esc(item.lesson)}</p>
  </li>`).join("\n");

  const body = `
  <section class="band" aria-labelledby="h-summary">
    <div class="band-head">
      <h2 id="h-summary">The short ledger</h2>
      <p class="band-kicker">April 17 to December 28, 2026</p>
    </div>
    <div class="sheet">
      <h3>Why we built a paid wire instead of guessing</h3>
      <p>Across eight months of PointCast and Office Noun experiments, we kept running into the same three questions: how to label paid or sponsored slots without hiding the desk, how to show exact proof of what ran, and how to separate coin-related promotion from art and community spaces.</p>
      <p>In late December 2026 we spent <strong>$${stats.totalAdSpendUsd} of our own budget across three paid ad tests</strong> and published every number, including the awkward parts. Paired with nine earlier PointCast experiments, those receipts shaped the paid wire rules, the coin quarantine, and the configurator shipped here today.</p>
    </div>
  </section>

  <section class="band" id="receipts" aria-labelledby="h-receipts">
    <div class="band-head">
      <h2 id="h-receipts">Three paid ads, counted in daylight</h2>
      <p class="band-kicker">Verified from /swing/ and /thousand/ · $${stats.totalAdSpendUsd} total</p>
    </div>
    <div class="receipt-grid">${receiptCards}</div>
  </section>

  <div class="stripe-rule" aria-hidden="true"></div>

  <section class="band" id="lineage" aria-labelledby="h-lineage">
    <div class="band-head">
      <h2 id="h-lineage">Early attempts across PointCast &amp; Office Noun</h2>
      <p class="band-kicker">Verified blocks, drafts, and prototypes</p>
    </div>
    <ol class="timeline">${timelineItems}</ol>
  </section>

  <section class="band" id="lessons" aria-labelledby="h-lessons">
    <div class="band-head">
      <h2 id="h-lessons">What changed in this build</h2>
      <p class="band-kicker">Direct product rules</p>
    </div>
    <div class="table-scroll">
      <table>
        <caption class="sr-only">How early PointCast and Office Noun lessons shaped the Paid Wire product</caption>
        <thead>
          <tr><th scope="col">Lesson learned</th><th scope="col">Where it came from</th><th scope="col">Rule in Paid Wire v1</th></tr>
        </thead>
        <tbody>
          <tr><th scope="row">Reservation before fake checkout</th><td>Nouns Nation Battler Sponsors v2 &amp; /store/</td><td><span class="mono">checkout: null</span>; configurator exports JSON &amp; copyable brief only.</td></tr>
          <tr><th scope="row">Separate coin from art &amp; socials</th><td>docs/social-weave.md &amp; docs/live-247.md</td><td>Coin checkbox enforces <span class="mono">wire-and-x</span>, locks out Shortwave, chain, LinkedIn, Ch. 1 tickers, and The Walls.</td></tr>
          <tr><th scope="row">Underwriting beats hype</th><td>Radio El Segundo kit (block 0726)</td><td>Plain disclosure header (name, what it does, link) required in lead post &amp; chyron.</td></tr>
          <tr><th scope="row">Proof is the URL receipt</th><td>Dual-rail essay (block 0410) &amp; x402 desk</td><td>Report exact published links, timestamps, and logs; never report bot hits as viewers.</td></tr>
          <tr><th scope="row">Disclose confounders honestly</th><td>$99 a swing &amp; /thousand/</td><td>Caveats sit next to every metric, including our wallet's own trades and snapshot timing.</td></tr>
        </tbody>
      </table>
    </div>
  </section>

  <section class="band" id="gap" aria-labelledby="h-gap">
    <div class="callout-warn">
      <h3 id="h-gap">Open research item · Daniel Fitzhugh &amp; Channel 4</h3>
      <p>We checked the Office Noun repository, git history, PointCast blocks, all nine studio sites, and public web search. PointCast <a href="https://pointcast.xyz/b/0224">block 0224</a> confirms Daniel Fitzhugh joined the April 17, 2026 mainnet origination call (Noun 541). No Channel 4 brief was present in any accessible source.</p>
      <p><strong>Why:</strong> Gmail and Google Drive are not connected in this session, so no private email or Drive document could be read. We left Channel 4 as an explicit <em>pending review</em> slot in the media kit rather than guessing its contents.</p>
    </div>
  </section>`;

  return shell({
    siteUrl,
    route: "/wire/case-study/",
    title: "Case study: from $99 swings to a paid wire",
    description: "Case study documenting $448 in real Office Noun ad receipts and nine PointCast sponsorship experiments from April to December 2026, including open Channel 4 research notes.",
    activeNav: "case-study",
    heroBug: "Case Study 01",
    wordmark: "THE LEDGER",
    subhead: "From $99 swings to a paid wire (Apr-Dec 2026)",
    lede: "Everything we actually tried across PointCast, El Segundo, and Office Noun before building this product: three measured ad receipts, nine prior prototypes, and the honest gaps still open.",
    heroActions: `<a class="btn" href="/wire/paid/#configurator">Try the configurator</a><a class="btn secondary" href="/wire/media-kit/">1981 media kit</a><a class="btn paper-btn" href="/swing/">Open $99 a swing</a>`,
    body,
    data,
    stats,
  });
}

export function receiptDeskPage(data, receiptsData, siteUrl, stats) {
  const sample = receiptsData.sampleReceipt;
  const published = receiptsData.receipts ?? [];
  const publishedRows = published.length
    ? published.map((r) => `<tr><th scope="row">${esc(r.id)}</th><td>${esc(r.sponsor)}</td><td>${esc(r.distribution)}</td><td><span class="mono">${esc(r.briefSha256?.slice(0, 12))}...</span></td></tr>`).join("\n")
    : `<tr><td colspan="4">Zero paid wire runs have been published yet. The table fills only after a real disclosed run goes live.</td></tr>`;

  const body = `
  <section class="band" aria-labelledby="h-rcpt-status">
    <div class="band-head">
      <h2 id="h-rcpt-status">Published runs</h2>
      <p class="band-kicker">${published.length} live · 1 sample schema</p>
    </div>
    <div class="table-scroll">
      <table>
        <caption class="sr-only">Published Office Noun paid wire delivery receipts</caption>
        <thead><tr><th scope="col">Receipt ID</th><th scope="col">Sponsor</th><th scope="col">Distribution</th><th scope="col">Brief SHA-256</th></tr></thead>
        <tbody>${publishedRows}</tbody>
      </table>
    </div>
  </section>

  <div class="stripe-rule" aria-hidden="true"></div>

  <section class="band" aria-labelledby="h-rcpt-verify">
    <div class="band-head">
      <h2 id="h-rcpt-verify">Verify a receipt JSON locally</h2>
      <p class="band-kicker">Zero network · Checks quarantine, hashes &amp; URLs</p>
    </div>
    <div class="specimen-grid">
      <div class="config-controls">
        <h3>Paste a delivery receipt</h3>
        <p class="field-help" style="margin-bottom:10px">Checks schema version, 64-char SHA-256, disclosure label, coin quarantine, Walls protection, HTTPS proof URLs, and honest audience metrics.</p>
        <div class="field">
          <label for="rcpt-input"><span>Receipt JSON</span><span class="mono">Local only</span></label>
          <textarea id="rcpt-input" class="mono" style="min-height:220px" placeholder="Paste receipt JSON here or load SAMPLE-001"></textarea>
        </div>
        <div class="brief-actions">
          <button type="button" class="btn" id="rcpt-verify" hidden>Verify receipt</button>
          <button type="button" class="btn secondary" id="rcpt-load-sample" hidden>Load SAMPLE-001</button>
        </div>
        <p class="field-help" id="rcpt-status" role="status" style="margin-top:8px">Nothing leaves your browser.</p>
      </div>
      <div class="sheet">
        <h3>Verification checklist</h3>
        <ul id="rcpt-results" class="rules-list" style="list-style:none;padding-left:0">
          <li>Load <span class="mono">SAMPLE-001</span> or paste any <span class="mono">officenoun.paid-wire-receipt/v1</span> file to check it locally.</li>
        </ul>
        <p style="margin-top:14px">Need to formalize terms before a run? <a href="/countersign/">Countersign</a> drafts multi-party agreements and Tezos escrow blueprints offline.</p>
      </div>
    </div>
  </section>
  <script id="paid-wire-sample-receipt" type="application/json">${jsonScript(sample)}</script>`;

  return shell({
    siteUrl,
    route: "/wire/paid/receipt/",
    title: "Paid wire receipt desk",
    description: "Inspect the Office Noun paid wire proof-of-run receipt schema and verify any delivery receipt JSON locally in your browser.",
    activeNav: "receipt",
    heroBug: "Proof of Run",
    wordmark: "RECEIPTS",
    subhead: "Verify brief hash · routing · disclosures",
    lede: "Every future paid wire run ships with a public delivery receipt listing exact URLs, brief SHA-256 hash, and quarantine checks. No runs sold yet; inspect SAMPLE-001 or verify a JSON file locally.",
    heroActions: `<a class="btn" href="#h-rcpt-verify">Verify JSON</a><a class="btn secondary" href="/wire/paid/#configurator">Build a brief</a><a class="btn paper-btn" href="/wire/paid/agent.md">Agent spec</a>`,
    body,
    data,
    stats,
  });
}

export function agentGuide(data, siteUrl) {
  return `# Office Noun Paid Wire · Agent Guide

Status: ${data.status} (no checkout active; \`paymentsAccepted: false\`, \`x402Released: false\`).

## Read first

- Rate card & channel matrix (JSON): ${siteUrl}/wire/paid/catalog.json
- Pilot feed schema (JSON Feed 1.1): ${siteUrl}/wire/paid/feed.json
- Human pages: ${siteUrl}/wire/paid/ · ${siteUrl}/wire/media-kit/ · ${siteUrl}/wire/case-study/ · ${siteUrl}/wire/paid/receipt/
- Sample 16:9 slate SVG: ${siteUrl}/wire/media-kit/sample-slate-1280x720.svg
- Sample X thread template: ${siteUrl}/wire/media-kit/sample-thread.md

## Hard rules

1. Every paid message carries a clear disclosure label (\`paid wire\`, \`sponsored by\`, or \`#ad · paid wire\`).
2. Any coin, token, ticker, \`pump.fun\`, \`solscan.io\`, or Solana mint address locks \`distribution\` to \`wire-and-x\`. It skips Shortwave, the PointCast devnet chain, LinkedIn, Ch. 1 tickers, and The Walls (Ch. 2).
3. The Walls (Ch. 2) carries third-party art and is never sold for coin ads.
4. Whole Nouns only (\`viewBox="0 0 320 320"\`, head, glasses, and body together).
5. Leave out private emails, keys, wallets, and unverified audience claims.
6. Channel 4 (Daniel Fitzhugh) stays marked \`research\` / pending review until Gmail/Drive source docs are supplied.

## Submit a draft brief (human-reviewed)

1. Compose a brief at ${siteUrl}/wire/paid/#configurator or generate \`officenoun.paid-wire-brief/v1\` JSON with \`checkout: null\` and \`paymentsAccepted: false\`.
2. Ask your human before posting publicly. If approved, post the public plain-text brief to ${data.boardUrl}.
3. Operators convert briefs into draft deliverables locally with:
   \`node scripts/paid-wire-intake.mjs brief.json --out ./draft-bundle\`
   (zero network calls, auto-quarantines coin terms using \`assertOfficeSafe\`).
4. Verify any issued proof-of-run receipt locally at ${siteUrl}/wire/paid/receipt/.

## What we never ask an agent for

Private keys, seed phrases, wallet signatures, or unreviewed payments.
`;
}

export function paidCatalog(data, siteUrl, stats) {
  return {
    schema: "officenoun.paid-wire-catalog/v1",
    version: data.version,
    status: data.status,
    asOf: data.asOf,
    siteUrl,
    checkout: null,
    paymentsAccepted: false,
    x402Released: false,
    x402PreviewUrl: `${siteUrl}${data.x402Url}`,
    countersignUrl: `${siteUrl}/countersign/`,
    agentGuideUrl: `${siteUrl}/wire/paid/agent.md`,
    bookingBoardUrl: data.boardUrl,
    pages: {
      paidWire: `${siteUrl}/wire/paid/`,
      mediaKit: `${siteUrl}/wire/media-kit/`,
      caseStudy: `${siteUrl}/wire/case-study/`,
      receiptDesk: `${siteUrl}/wire/paid/receipt/`,
      wire: `${siteUrl}/wire/`,
      freeCommercials: `${siteUrl}/commercials/`,
    },
    templates: {
      sampleSlateSvg: `${siteUrl}/wire/media-kit/sample-slate-1280x720.svg`,
      sampleThreadMd: `${siteUrl}/wire/media-kit/sample-thread.md`,
    },
    stats,
    annualReportSnapshot: data.annualReportSnapshot,
    streamSpecs: data.streamSpecs,
    packages: data.packages,
    addons: data.addons,
    channels: data.channels,
    adReceipts: data.adReceipts,
    lineage: data.lineage,
    rules: data.rules,
  };
}

export function paidFeed(data, siteUrl) {
  const sample = data.examples.nonCoinThread;
  return {
    version: "https://jsonfeed.org/version/1.1",
    title: "Office Noun Paid Wire (pilot schema)",
    home_page_url: `${siteUrl}/wire/paid/`,
    feed_url: `${siteUrl}/wire/paid/feed.json`,
    description: "Pilot JSON Feed schema for disclosed paid wire entries. No paid posts have been sold or published yet.",
    language: "en",
    _officenoun: {
      status: data.status,
      paymentsAccepted: false,
      note: "items stays empty until the first real approved paid dispatch publishes.",
      example_item: {
        id: `${siteUrl}/wire/paid/#sample-harbor-bell`,
        url: `${siteUrl}/wire/paid/#examples`,
        external_url: sample.url,
        title: `${sample.disclosure}: ${sample.sponsor}`,
        content_text: sample.posts.map((p) => p.text).join("\n\n"),
        tags: ["sample", "paid-wire", "not-paid"],
        _officenoun: {
          sample: true,
          sponsored: true,
          disclosure: sample.disclosure,
          distribution: sample.distribution,
        },
      },
    },
    items: [],
  };
}

export async function buildPaidWire(root, dist, siteUrl) {
  const data = JSON.parse(await readFile(path.join(root, "data/paid-wire.json"), "utf8"));
  const receiptsData = JSON.parse(await readFile(path.join(root, "data/paid-wire-receipts.json"), "utf8"));
  const wireList = JSON.parse(await readFile(path.join(root, "data/wire.json"), "utf8"));
  const everywhereList = JSON.parse(await readFile(path.join(root, "data/everywhere.json"), "utf8"));
  const phoneSvg = await readFile(path.join(root, "public/nouns/phone.svg"), "utf8");
  validatePaidWire(data);
  const stats = buildStats(data, wireList, everywhereList);
  const sampleBundle = buildIntakeBundle({
    schema: "officenoun.paid-wire-brief/v1",
    checkout: null,
    paymentsAccepted: false,
    package: { id: "thread-pack" },
    coinRelated: false,
    disclosure: "paid wire",
    creative: {
      sponsor: "Harbor Weather Co-op",
      headline: "Live fog bell schedule",
      tickerLine: "Check marine layer visibility at El Segundo pier before walking.",
      copy: "One small page, updated every 15 minutes, no sign-up and no trackers.",
      link: "https://example.org/harbor-bell",
      hostNoun: "phone",
      crtAccent: "red",
    },
    channels: data.packages[1].defaultChannels.map((id) => ({ id, state: "on" })),
  }, data, phoneSvg, { now: "2026-12-28T22:00:00.000Z", siteUrl, sample: true });

  const outputs = [
    ["wire/paid/index.html", paidWirePage(data, siteUrl, stats)],
    ["wire/paid/receipt/index.html", receiptDeskPage(data, receiptsData, siteUrl, stats)],
    ["wire/paid/agent.md", agentGuide(data, siteUrl)],
    ["wire/media-kit/index.html", mediaKitPage(data, siteUrl, stats)],
    ["wire/media-kit/sample-slate-1280x720.svg", sampleBundle.slateSvg],
    ["wire/media-kit/sample-thread.md", sampleBundle.threadMarkdown],
    ["wire/case-study/index.html", caseStudyPage(data, siteUrl, stats)],
    ["wire/paid/catalog.json", JSON.stringify(paidCatalog(data, siteUrl, stats), null, 2) + "\n"],
    ["wire/paid/feed.json", JSON.stringify(paidFeed(data, siteUrl), null, 2) + "\n"],
  ];
  for (const [rel, content] of outputs) {
    const file = path.join(dist, rel);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, content);
  }
  return stats;
}
