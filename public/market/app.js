'use strict';

const SOL_MINT = 'So11111111111111111111111111111111111111112';
const MAIN_SOL_MINT = '8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu';

const list = document.querySelector('#coins');
const statusLine = document.querySelector('#status');
const refreshButton = document.querySelector('#refresh');
const searchInput = document.querySelector('#market-search');
const sortSelect = document.querySelector('#market-sort');
const desksTbody = document.querySelector('#desks-tbody');
const deskPills = document.querySelector('#desk-pills');

let coins = [];          // 63 Solana coins from ./coins.json (preserved for desk game & Jupiter)
let desksData = null;    // Multi-chain active desks + 13 archival tokens from ./desks.json
let allTokens = [];      // Unified 80-token catalog across 6 chains
let marketData = new Map(); // key = token.key -> live metrics
let wireMacro = null;    // Live spot & Pump.fun macro from frogfinance.fun/wire/latest.json
let spotEth = 0;
let spotSol = 0;

let activeFilter = 'all';
let searchQuery = '';
let sortMode = 'cap';
let refreshing = false;
const cards = new Map();

// Null and empty strings are unknown, never zero. Actual zero is valid data.
function number(value) {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') return null;
  const result = Number(value);
  return Number.isFinite(result) && result >= 0 ? result : null;
}
function signedNumber(value) {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') return null;
  const result = Number(value);
  return Number.isFinite(result) ? result : null;
}
function money(value, price = false) {
  if (value === null || value === undefined) return '—';
  if (value === 0) return '$0';
  if (!price) {
    const abs = Math.abs(value);
    if (abs >= 1e9) return '$' + (value / 1e9).toFixed(2) + 'B';
    if (abs >= 1e6) return '$' + (value / 1e6).toFixed(2) + 'M';
    if (abs >= 1e3) return '$' + (value / 1e3).toFixed(2) + 'K';
  }
  const options = price || value < 1
    ? { maximumSignificantDigits: 3 }
    : { minimumFractionDigits: 2, maximumFractionDigits: 2 };
  return '$' + value.toLocaleString('en-US', options);
}
function fmtPct(v) {
  if (v === null || v === undefined) return '—';
  return (v >= 0 ? '+' : '') + v.toFixed(1) + '%';
}
async function fetchJSON(url, timeoutMs = 15000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}
function batches(items, size) {
  const out = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
async function copyText(text, btn, idleLabel = 'Copy') {
  try {
    await navigator.clipboard.writeText(text);
    btn.textContent = 'copied';
    setTimeout(() => { btn.textContent = idleLabel; }, 1800);
  } catch {
    statusLine.textContent = 'clipboard unavailable — address: ' + text;
  }
}

function buildUnifiedCatalog() {
  const deskByAddr = new Map();
  if (desksData?.active_desks) {
    for (const d of desksData.active_desks) deskByAddr.set(d.address.toLowerCase(), d);
  }
  const unified = [];
  // 1. Add the 4 non-Solana active $OFFICEDESK desks first so they are easy to discover
  const solMeta = deskByAddr.get(MAIN_SOL_MINT.toLowerCase());
  for (const coin of coins) {
    const isMain = coin.mint === MAIN_SOL_MINT;
    const extra = isMain ? solMeta : null;
    unified.push({
      key: coin.mint,
      id: isMain ? 'OFFICENOUN' : coin.ticker,
      aliases: isMain ? (extra?.aliases || [coin.ticker, coin.mint]) : [coin.ticker, coin.mint],
      name: coin.name,
      ticker: coin.ticker,
      chain: 'Solana',
      chainKey: 'solana',
      venue: isMain ? 'pump.fun / PumpSwap' : 'pump.fun',
      address: coin.mint,
      image: coin.image,
      blurb: coin.blurb,
      group: isMain ? 'active-sol' : 'solana',
      isActiveDesk: isMain,
      isSolana: true,
      launchpadName: 'pump.fun',
      launchpadUrl: 'https://pump.fun/coin/' + encodeURIComponent(coin.mint),
      tradeUrl: `https://jup.ag/swap?sell=${SOL_MINT}&buy=${encodeURIComponent(coin.mint)}`,
      explorerName: 'Solscan',
      explorerUrl: 'https://solscan.io/token/' + encodeURIComponent(coin.mint),
      dexscreenerUrl: extra?.dexscreenerUrl || ('https://dexscreener.com/solana/' + encodeURIComponent(coin.mint)),
      floorUrl: './floor/?coin=' + encodeURIComponent(coin.mint),
      note: extra?.note || 'Solana coin in the Office Noun desk roster. Flip direction in Jupiter to sell.',
      copycatWarning: false,
      taxMemo: null
    });
  }
  if (desksData?.active_desks) {
    for (const d of desksData.active_desks) {
      if (d.chainKey === 'solana') continue;
      unified.push({
        key: d.id,
        id: d.id,
        aliases: d.aliases || [d.id, d.address],
        name: d.name,
        ticker: d.ticker,
        chain: d.chain,
        chainKey: d.chainKey,
        venue: d.venue,
        address: d.address,
        image: d.image,
        blurb: d.blurb,
        group: 'evm-desk',
        isActiveDesk: true,
        isSolana: false,
        launchpadName: d.launchpadName,
        launchpadUrl: d.launchpadUrl,
        tradeUrl: d.tradeUrl,
        explorerName: d.explorerName,
        explorerUrl: d.explorerUrl,
        dexscreenerUrl: d.dexscreenerUrl,
        floorUrl: null,
        note: d.note,
        copycatWarning: Boolean(d.copycatWarning),
        taxMemo: d.taxMemo || null
      });
    }
  }
  if (desksData?.archive_tokens) {
    for (const a of desksData.archive_tokens) {
      unified.push({
        key: a.id,
        id: a.id,
        aliases: [a.id, a.ticker, a.address],
        name: a.name,
        ticker: a.ticker,
        chain: a.chain,
        chainKey: a.chainKey,
        venue: a.chain === 'Tezos' ? 'Tezos archive' : 'ERC-20 archive',
        address: a.address,
        image: null,
        blurb: a.blurb,
        group: 'archive',
        isActiveDesk: false,
        isSolana: false,
        launchpadName: a.explorerName,
        launchpadUrl: a.explorerUrl,
        tradeUrl: a.explorerUrl,
        explorerName: a.explorerName,
        explorerUrl: a.explorerUrl,
        dexscreenerUrl: null,
        floorUrl: null,
        note: 'Archival token in the Office Noun tower (officenoun.fun).',
        copycatWarning: false,
        taxMemo: null
      });
    }
  }
  allTokens = unified;
}

function createCard(token) {
  const card = element('li', 'card' + (token.isActiveDesk ? ' featured' : ''));
  const top = element('div', 'card-top');
  const chainBadge = element('span', 'chain-badge ' + token.chainKey, token.chain);
  const chgBadge = element('span', 'chg-badge', '—');
  top.append(chainBadge, chgBadge);

  const identity = element('div', 'identity');
  let art;
  if (token.image) {
    art = element('img', 'coin-art');
    art.src = token.image;
    art.alt = token.name;
    art.width = art.height = 74;
    art.loading = 'lazy';
  } else {
    art = element('div', 'coin-art-placeholder', '$' + token.ticker);
  }
  const heading = element('div');
  heading.append(
    element('h3', '', token.name),
    element('p', 'ticker', '$' + token.ticker + ' · ' + token.venue),
    element('p', 'blurb', token.blurb)
  );
  identity.append(art, heading);

  const mintRow = element('div', 'mint-row');
  const shortAddr = token.address.slice(0, 6) + '…' + token.address.slice(-4);
  const mint = element('code', 'mint', shortAddr);
  mint.title = token.address;
  mint.setAttribute('aria-label', 'Address: ' + token.address);
  const copy = element('button', 'copy', 'Copy');
  copy.type = 'button';
  copy.setAttribute('aria-label', 'Copy ' + token.ticker + ' address');
  copy.addEventListener('click', () => copyText(token.address, copy, 'Copy'));
  mintRow.append(mint, copy);

  const metrics = element('dl');
  const fields = {};
  for (const [key, label] of [['cap', 'market cap'], ['price', 'price'], ['volume', '24h volume'], ['backing', 'real backing']]) {
    const row = element('div', 'metric');
    fields[key] = element('dd', '', '—');
    row.append(element('dt', '', label), fields[key]);
    metrics.append(row);
  }

  const actions = element('div', 'card-actions');
  if (token.group !== 'archive') {
    const tradeBtn = element('button', '', token.isSolana ? 'Trade' : 'Open Desk');
    tradeBtn.type = 'button';
    tradeBtn.setAttribute('aria-label', 'Open ' + token.name + ' in trade desk');
    tradeBtn.addEventListener('click', () => selectTrade(token, true));
    actions.append(tradeBtn);
  }
  const venueLink = element('a', 'buy', token.isSolana ? 'pump.fun ↗' : (token.launchpadName + ' ↗'));
  venueLink.href = token.launchpadUrl;
  venueLink.target = '_blank';
  venueLink.rel = 'noopener noreferrer';
  actions.append(venueLink);

  card.append(top, identity, mintRow, metrics, actions);
  cards.set(token.key, { card, fields, chgBadge });
}

function matchesFilter(token) {
  if (activeFilter === 'active' && !token.isActiveDesk) return false;
  if (activeFilter === 'solana' && !token.isSolana) return false;
  if (activeFilter === 'evm-desk' && token.group !== 'evm-desk') return false;
  if (activeFilter === 'archive' && token.group !== 'archive') return false;
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    const hay = `${token.name} ${token.ticker} ${token.chain} ${token.venue} ${token.address} ${token.blurb}`.toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

function renderGrid() {
  const visible = allTokens.filter(matchesFilter);
  visible.sort((a, b) => {
    const va = marketData.get(a.key) || {};
    const vb = marketData.get(b.key) || {};
    if (sortMode === 'alpha') return a.ticker.localeCompare(b.ticker, 'en') || a.chain.localeCompare(b.chain, 'en');
    const metricKey = sortMode === 'volume' ? 'volume' : sortMode === 'liq' ? 'liqUsd' : sortMode === 'change' ? 'chg24h' : 'cap';
    const left = va[metricKey] ?? null;
    const right = vb[metricKey] ?? null;
    if (left === null && right !== null) return 1;
    if (left !== null && right === null) return -1;
    if (left !== right) return (right ?? 0) - (left ?? 0);
    if (a.isActiveDesk !== b.isActiveDesk) return a.isActiveDesk ? -1 : 1;
    return a.ticker.localeCompare(b.ticker, 'en');
  });

  list.replaceChildren();
  for (const token of visible) {
    const rec = cards.get(token.key);
    if (!rec) continue;
    const { card, fields, chgBadge } = rec;
    const values = marketData.get(token.key) || {};
    fields.cap.textContent = money(values.cap ?? null);
    fields.price.textContent = money(values.price ?? null, true);
    fields.volume.textContent = money(values.volume ?? null);
    fields.backing.textContent = values.backingLabel || (values.liqUsd ? money(values.liqUsd) : (token.chainKey === 'bnb' ? 'Flap curve (1B)' : '—'));
    if (values.estimated && values.cap != null) fields.cap.append(element('span', '', ' (est.)'));

    chgBadge.textContent = fmtPct(values.chg24h);
    chgBadge.className = 'chg-badge' + (values.chg24h == null ? '' : values.chg24h >= 0 ? ' pos' : ' neg');
    list.append(card);
  }
  if (!visible.length) {
    list.append(element('li', 'card', 'No coins match that filter. Clear the search box or switch tabs.'));
  }
}

function renderActiveDesksTable() {
  if (!desksTbody) return;
  const active = allTokens.filter(t => t.isActiveDesk);
  // Keep canonical desk order: Solana, Robinhood, BNB, Base, Ethereum
  const order = ['solana', 'robinhood', 'bnb', 'base', 'ethereum'];
  active.sort((a, b) => order.indexOf(a.chainKey) - order.indexOf(b.chainKey));

  desksTbody.replaceChildren();
  for (const token of active) {
    const v = marketData.get(token.key) || {};
    const tr = element('tr');
    const c1 = element('td');
    c1.append(element('strong', '', token.chain), element('span', 'desk-sub', `$${token.ticker} · ${token.venue}`));
    const cCap = element('td', '', money(v.cap ?? null));
    const cVol = element('td', '', money(v.volume ?? null));
    const cLiq = element('td', '', money(v.liqUsd ?? null));
    const cBack = element('td', '', v.backingLabel || (token.chainKey === 'bnb' ? 'Flap curve (1B)' : '—'));
    const cBs = element('td', '', (v.buys24h != null || v.sells24h != null) ? `${v.buys24h ?? 0}/${v.sells24h ?? 0}` : '—');
    const cChg = element('td', v.chg24h == null ? '' : (v.chg24h >= 0 ? 'pos' : 'neg'), fmtPct(v.chg24h));
    const cAct = element('td');
    const openBtn = element('button', '', 'Desk');
    openBtn.type = 'button';
    openBtn.addEventListener('click', () => selectTrade(token, true));
    cAct.append(openBtn);
    tr.append(c1, cCap, cVol, cLiq, cBack, cBs, cChg, cAct);
    desksTbody.append(tr);
  }
}

function renderWireStrip() {
  const container = document.querySelector('#wire-spots');
  if (!container) return;
  container.replaceChildren();
  container.append(element('span', 'wire-pill', 'FROG WIRE'));
  if (!wireMacro) {
    container.append(element('span', '', '5 active desks live · Solana, Robinhood, BNB, Base & Ethereum'));
    return;
  }
  const sp = wireMacro.spot_usd || {};
  const pm = wireMacro.pump_macro || {};
  const items = [
    ['BTC', sp.BTC ? '$' + Math.round(sp.BTC).toLocaleString() : '—'],
    ['ETH', sp.ETH ? '$' + Math.round(sp.ETH).toLocaleString() : '—'],
    ['BNB', sp.BNB ? '$' + Math.round(sp.BNB).toLocaleString() : '—'],
    ['SOL', sp.SOL ? '$' + sp.SOL.toFixed(2) : '—'],
    ['XTZ', sp.XTZ ? '$' + sp.XTZ.toFixed(4) : '—'],
    ['PUMP 24H', pm.dex_all_24h ? money(pm.dex_all_24h) : '—'],
    ['FEES', pm.fees_24h ? money(pm.fees_24h) : '—']
  ];
  for (const [label, val] of items) {
    const s = element('span');
    s.append(document.createTextNode(label + ' '), element('b', '', val));
    container.append(s);
  }
}

async function fetchWireMacro() {
  try {
    wireMacro = await fetchJSON('https://frogfinance.fun/wire/latest.json', 8000);
    spotEth = Number(wireMacro?.spot_usd?.ETH || 0);
    spotSol = Number(wireMacro?.spot_usd?.SOL || 0);
  } catch {
    wireMacro = null;
  }
  renderWireStrip();
}

async function refresh() {
  if (refreshing || !allTokens.length) return;
  refreshing = true;
  refreshButton.disabled = true;
  statusLine.textContent = 'checking live multi-chain data…';
  const data = new Map();
  let gecko = false;
  let dex = false;
  let jupiter = false;
  const mints = coins.map(c => c.mint);

  try {
    // 1. Fetch Solana tokens from GeckoTerminal (primary)
    let geckoBatches = 0;
    for (const batch of batches(mints, 30)) {
      try {
        const res = await fetchJSON('https://api.geckoterminal.com/api/v2/networks/solana/tokens/multi/' + batch.join(','));
        if (!Array.isArray(res.data)) continue;
        for (const token of res.data) {
          const a = token.attributes;
          if (!a?.address) continue;
          data.set(a.address, {
            price: number(a.price_usd),
            cap: number(a.market_cap_usd) ?? number(a.fdv_usd),
            volume: number(a.volume_usd?.h24),
            liqUsd: number(a.total_reserve_in_usd),
            supply: number(a.normalized_total_supply)
          });
        }
        geckoBatches += 1;
      } catch { /* continue */ }
    }
    gecko = geckoBatches > 0;

    // 2. Enrich Solana tokens via DexScreener (gives 24h %, buys/sells, real quote backing & pool URL)
    for (const batch of batches(mints, 30)) {
      try {
        const rows = await fetchJSON('https://api.dexscreener.com/tokens/v1/solana/' + batch.join(','));
        if (!Array.isArray(rows)) continue;
        const bestByMint = new Map();
        for (const p of rows) {
          const m = p.baseToken?.address;
          if (!m) continue;
          const prev = bestByMint.get(m);
          const liq = number(p.liquidity?.usd) ?? 0;
          if (!prev || liq > (number(prev.liquidity?.usd) ?? 0)) bestByMint.set(m, p);
        }
        for (const [m, p] of bestByMint) {
          const cur = data.get(m) || {};
          const liqUsd = number(p.liquidity?.usd);
          const quoteAmt = number(p.liquidity?.quote);
          const quoteSym = p.quoteToken?.symbol || 'SOL';
          let backingLabel = null;
          if (liqUsd && liqUsd > 0) {
            backingLabel = quoteAmt && quoteSym === 'SOL' && spotSol
              ? `~${money(quoteAmt * spotSol)} (${quoteAmt.toFixed(1)} SOL)`
              : `~${money(liqUsd / 2)} ${quoteSym} side`;
          }
          data.set(m, {
            ...cur,
            price: number(p.priceUsd) ?? cur.price ?? null,
            cap: number(p.marketCap) ?? number(p.fdv) ?? cur.cap ?? null,
            volume: number(p.volume?.h24) ?? cur.volume ?? null,
            liqUsd: liqUsd ?? cur.liqUsd ?? null,
            chg24h: signedNumber(p.priceChange?.h24),
            buys24h: number(p.txns?.h24?.buys),
            sells24h: number(p.txns?.h24?.sells),
            dexUrl: p.url || null,
            backingLabel
          });
          dex = true;
        }
      } catch { /* continue */ }
    }

    // 3. Jupiter v3 fallback for any Solana token missing price
    const missing = coins.filter(c => data.get(c.mint)?.price == null);
    if (missing.length) {
      try {
        for (const batch of batches(missing, 100)) {
          const res = await fetchJSON('https://lite-api.jup.ag/price/v3?ids=' + batch.map(c => c.mint).join(','));
          for (const coin of batch) {
            const price = number(res[coin.mint]?.usdPrice);
            if (price === null) continue;
            const values = data.get(coin.mint) || {};
            values.price = price;
            if (values.cap == null && values.supply != null) {
              values.cap = number(price * values.supply);
              values.estimated = values.cap !== null;
            }
            data.set(coin.mint, values);
            jupiter = true;
          }
        }
      } catch { /* keep unknown */ }
    }

    // 4. Fetch all 4 EVM $OFFICEDESK desks via DexScreener (Robinhood Chain, BNB, Base, Ethereum)
    const evmDesks = allTokens.filter(t => t.group === 'evm-desk');
    await Promise.all(evmDesks.map(async token => {
      try {
        const res = await fetchJSON('https://api.dexscreener.com/latest/dex/tokens/' + token.address);
        const pairs = Array.isArray(res.pairs) ? res.pairs : [];
        if (pairs.length) {
          pairs.sort((a, b) => (number(b.liquidity?.usd) ?? 0) - (number(a.liquidity?.usd) ?? 0));
          const p = pairs[0];
          const liqUsd = number(p.liquidity?.usd);
          const quoteAmt = number(p.liquidity?.quote);
          const quoteSym = p.quoteToken?.symbol || 'ETH';
          const realUsd = quoteAmt && quoteSym === 'ETH' && spotEth ? quoteAmt * spotEth : null;
          const backingLabel = quoteAmt
            ? `${quoteAmt.toFixed(4)} ${quoteSym}` + (realUsd ? ` (${money(realUsd)})` : '')
            : (liqUsd ? money(liqUsd) : '—');
          data.set(token.key, {
            price: number(p.priceUsd),
            cap: number(p.marketCap) ?? number(p.fdv),
            volume: number(p.volume?.h24),
            liqUsd,
            chg24h: signedNumber(p.priceChange?.h24),
            buys24h: number(p.txns?.h24?.buys),
            sells24h: number(p.txns?.h24?.sells),
            dexUrl: p.url || token.dexscreenerUrl,
            backingLabel
          });
          dex = true;
          return;
        }
      } catch { /* fall through */ }
      if (token.chainKey === 'bnb') {
        data.set(token.key, {
          price: null, cap: null, volume: 0, liqUsd: 0, chg24h: null, buys24h: 0, sells24h: 0,
          backingLabel: 'Flap curve (1B supply)'
        });
      }
    }));

    marketData = data;
    renderActiveDesksTable();
    renderGrid();
    updateTradeTelemetry();

    const sources = [];
    if (dex) sources.push('DexScreener');
    if (gecko) sources.push('GeckoTerminal');
    if (jupiter) sources.push('Jupiter');
    const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    statusLine.textContent = sources.length
      ? `live from ${sources.join(' + ')} · updated ${stamp}`
      : 'live data unavailable — click Refresh to retry';
  } finally {
    refreshing = false;
    refreshButton.disabled = false;
  }
}

/* ---- Trade Desk (Solana Jupiter + Native EVM Desk Panels) ---- */
let selectedToken = null;
let pluginInitialized = false;
let pluginTimer;

function mountPlugin(attempt = 0) {
  clearTimeout(pluginTimer);
  if (!selectedToken || !selectedToken.isSolana) return;
  const message = document.querySelector('#trade-status');
  if (!window.Jupiter?.init) {
    if (attempt < 60) pluginTimer = setTimeout(() => mountPlugin(attempt + 1), 500);
    else message.textContent = `Jupiter Plugin unavailable. retry the widget or use pump.fun for $${selectedToken.ticker}.`;
    return;
  }
  try {
    if (pluginInitialized) {
      if (typeof window.Jupiter.close !== 'function') {
        message.textContent = 'the widget cannot switch coins right now. reload this trade link or use pump.fun.';
        return;
      }
      window.Jupiter.close();
      pluginInitialized = false;
    }
    document.querySelector('#jupiter-plugin').replaceChildren();
    window.Jupiter.init({
      displayMode: 'integrated',
      integratedTargetId: 'jupiter-plugin',
      formProps: { initialInputMint: SOL_MINT, initialOutputMint: selectedToken.address, fixedMint: selectedToken.address }
    });
    pluginInitialized = true;
    message.textContent = `trading $${selectedToken.ticker} vs SOL on Solana. connect your own wallet in the widget — we never hold funds or see your keys.`;
  } catch {
    message.textContent = 'Jupiter Plugin could not load. retry the widget or use pump.fun.';
  }
}

function updateTradeTelemetry() {
  if (!selectedToken) return;
  const t = selectedToken;
  const v = marketData.get(t.key) || {};

  const img = document.querySelector('#tele-img');
  img.src = t.image || 'https://officenoun.xyz/everywhere/avatar.png';
  img.alt = t.name;

  const ch = document.querySelector('#tele-chain');
  ch.textContent = t.chain.toUpperCase();
  ch.className = 'chain-badge ' + t.chainKey;
  document.querySelector('#tele-venue').textContent = t.venue;

  const chg = document.querySelector('#tele-chg');
  chg.textContent = fmtPct(v.chg24h);
  chg.className = 'chg-badge' + (v.chg24h == null ? '' : v.chg24h >= 0 ? ' pos' : ' neg');

  document.querySelector('#tele-name').textContent = t.name;
  document.querySelector('#tele-ticker').textContent = '$' + t.ticker;
  document.querySelector('#tele-blurb').textContent = t.blurb;
  document.querySelector('#tele-ca').textContent = t.address;
  document.querySelector('#tele-note').textContent = t.note || '';

  const alertBox = document.querySelector('#tele-alert');
  if (t.copycatWarning || t.taxMemo) {
    const parts = [];
    if (t.copycatWarning) parts.push(`Security notice: copycat "Office Noun" tokens exist on ${t.chain}. Verify this exact contract before trading.`);
    if (t.taxMemo) parts.push(t.taxMemo);
    alertBox.textContent = parts.join(' ');
    alertBox.hidden = false;
  } else {
    alertBox.hidden = true;
  }

  document.querySelector('#m-price').textContent = money(v.price ?? null, true);
  document.querySelector('#m-cap').textContent = money(v.cap ?? null);
  document.querySelector('#m-vol').textContent = money(v.volume ?? null);
  document.querySelector('#m-liq').textContent = money(v.liqUsd ?? null);
  document.querySelector('#m-backing').textContent = v.backingLabel || (t.chainKey === 'bnb' ? 'Flap curve (1B)' : '—');

  const buys = v.buys24h ?? null;
  const sells = v.sells24h ?? null;
  document.querySelector('#m-bs').textContent = (buys != null || sells != null) ? `${buys ?? 0} / ${sells ?? 0}` : '—';
  const bsWrap = document.querySelector('#bs-bar-wrap');
  if (buys != null && sells != null && (buys + sells) > 0) {
    const pct = Math.round((100 * buys) / (buys + sells));
    document.querySelector('#bs-buy-fill').style.width = pct + '%';
    document.querySelector('#bs-buy-lbl').textContent = `${buys} buys (${pct}%)`;
    document.querySelector('#bs-sell-lbl').textContent = `${sells} sells (${100 - pct}%)`;
    bsWrap.hidden = false;
  } else {
    bsWrap.hidden = true;
  }

  const dexLink = document.querySelector('#tele-dex');
  dexLink.href = v.dexUrl || t.dexscreenerUrl || t.explorerUrl;
  document.querySelector('#tele-explorer').href = t.explorerUrl;
  document.querySelector('#tele-explorer').textContent = t.explorerName + ' ↗';
  const floorLink = document.querySelector('#tele-floor');
  if (t.floorUrl) { floorLink.href = t.floorUrl; floorLink.hidden = false; } else { floorLink.hidden = true; }
  const launchLink = document.querySelector('#tele-launch');
  launchLink.href = t.launchpadUrl;
  launchLink.textContent = t.launchpadName + ' ↗';
}

function selectTrade(token, scroll = false) {
  if (!token) return;
  selectedToken = token;
  const select = document.querySelector('#trade-coin');
  if (select) select.value = token.key;

  for (const btn of deskPills.querySelectorAll('.desk-pill')) {
    btn.classList.toggle('active', btn.dataset.key === token.key);
  }

  const url = new URL(location.href);
  url.searchParams.set('trade', token.id);
  if (url.hash.startsWith('#trade=')) url.hash = '';
  history.replaceState(null, '', url);

  updateTradeTelemetry();

  const solPane = document.querySelector('#solana-exec');
  const evmPane = document.querySelector('#evm-exec');
  const statusEl = document.querySelector('#trade-status');

  if (token.isSolana) {
    solPane.hidden = false;
    evmPane.hidden = true;
    const pumpLink = document.querySelector('#trade-pump');
    pumpLink.href = token.launchpadUrl;
    pumpLink.hidden = false;
    document.querySelector('#trade-jup').href = token.tradeUrl;
    mountPlugin();
  } else {
    solPane.hidden = true;
    evmPane.hidden = false;
    statusEl.textContent = `${token.chain} desk ($${token.ticker}) — native chain venue below. not bridged to Solana.`;
    document.querySelector('#evm-kicker').textContent = `${token.chain.toUpperCase()} · ${token.venue.toUpperCase()} · UNBRIDGED`;
    document.querySelector('#evm-title').textContent = `${token.name} ($${token.ticker})`;
    document.querySelector('#evm-desc').textContent = token.note || token.blurb;
    document.querySelector('#evm-ca').textContent = token.address;
    const taxEl = document.querySelector('#evm-tax');
    if (token.taxMemo) { taxEl.textContent = token.taxMemo; taxEl.hidden = false; } else { taxEl.hidden = true; }
    const pBtn = document.querySelector('#evm-primary-btn');
    pBtn.href = token.tradeUrl;
    pBtn.textContent = `Trade on ${token.launchpadName} ↗`;
    document.querySelector('#evm-dex-btn').href = (marketData.get(token.key)?.dexUrl) || token.dexscreenerUrl || token.explorerUrl;
    const eBtn = document.querySelector('#evm-exp-btn');
    eBtn.href = token.explorerUrl;
    eBtn.textContent = token.explorerName + ' ↗';
  }

  if (scroll) {
    document.querySelector('#trade').scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    });
  }
}

function tradeFromLocation() {
  const raw = new URLSearchParams(location.search).get('trade') || new URLSearchParams(location.hash.slice(1)).get('trade');
  if (!raw) return null;
  const q = raw.trim().toLowerCase();
  return allTokens.find(t =>
    t.key.toLowerCase() === q ||
    t.id.toLowerCase() === q ||
    t.address.toLowerCase() === q ||
    (t.aliases || []).some(a => a.toLowerCase() === q)
  ) || null;
}

function initTrade() {
  const select = document.querySelector('#trade-coin');
  select.replaceChildren();

  const evmGroup = document.createElement('optgroup');
  evmGroup.label = 'Five Active Desks (Multi-Chain)';
  const order = ['solana', 'robinhood', 'bnb', 'base', 'ethereum'];
  const active = allTokens.filter(t => t.isActiveDesk).sort((a, b) => order.indexOf(a.chainKey) - order.indexOf(b.chainKey));
  deskPills.replaceChildren();
  for (const t of active) {
    const opt = element('option', '', `${t.chain} · $${t.ticker}`);
    opt.value = t.key;
    evmGroup.append(opt);

    const pill = element('button', 'desk-pill');
    pill.type = 'button';
    pill.dataset.key = t.key;
    pill.append(element('span', 'pill-dot'), document.createTextNode(`${t.chain} · $${t.ticker}`));
    pill.addEventListener('click', () => selectTrade(t, false));
    deskPills.append(pill);
  }
  select.append(evmGroup);

  const solGroup = document.createElement('optgroup');
  solGroup.label = 'All 63 Solana Coins (Jupiter Swap)';
  for (const t of allTokens.filter(x => x.isSolana && !x.isActiveDesk)) {
    const opt = element('option', '', `Solana · $${t.ticker} — ${t.name}`);
    opt.value = t.key;
    solGroup.append(opt);
  }
  select.append(solGroup);
  select.disabled = false;

  select.addEventListener('change', () => {
    const found = allTokens.find(t => t.key === select.value);
    if (found) selectTrade(found, false);
  });
  document.querySelector('#trade-retry').addEventListener('click', () => mountPlugin());
  document.querySelector('#tele-copy').addEventListener('click', e => {
    if (selectedToken) copyText(selectedToken.address, e.currentTarget, 'Copy address');
  });
  document.querySelector('#evm-copy-btn').addEventListener('click', e => {
    if (selectedToken) copyText(selectedToken.address, e.currentTarget, 'Copy Address');
  });

  const linked = tradeFromLocation();
  selectTrade(linked || allTokens[0], Boolean(linked));
  window.addEventListener('hashchange', () => {
    const found = tradeFromLocation();
    if (found) selectTrade(found, true);
  });
}

function initControls() {
  for (const tab of document.querySelectorAll('#chain-tabs .tab')) {
    tab.addEventListener('click', () => {
      activeFilter = tab.dataset.filter;
      for (const other of document.querySelectorAll('#chain-tabs .tab')) {
        const on = other === tab;
        other.classList.toggle('active', on);
        other.setAttribute('aria-selected', String(on));
      }
      renderGrid();
    });
  }
  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value.trim();
    renderGrid();
  });
  sortSelect.addEventListener('change', () => {
    sortMode = sortSelect.value;
    renderGrid();
  });
  refreshButton.addEventListener('click', () => allTokens.length ? refresh() : init());
}

async function init() {
  refreshButton.disabled = true;
  try {
    const [coinsRes, desksRes] = await Promise.all([
      fetchJSON('./coins.json'),
      fetchJSON('./desks.json').catch(() => null)
    ]);
    if (!Array.isArray(coinsRes.coins) || !coinsRes.coins.length) throw new Error('Missing coin list');
    coins = coinsRes.coins;
    desksData = desksRes;
    buildUnifiedCatalog();
    allTokens.forEach(createCard);
    initDesk();
    initControls();
    initTrade();
    renderActiveDesksTable();
    renderGrid();
    await fetchWireMacro();
    await refresh();
  } catch {
    statusLine.textContent = 'coin list unavailable — refresh to retry. serve this folder over HTTP.';
  } finally {
    refreshButton.disabled = false;
  }
}

init();

// ---- Preserved Local-Only Desk Game (never reads wallet or market data) ----
const DESK_KEY = 'officenoun-desk-v1';
let deskState = { hours: 0, memos: 0, unlocked: [], clicks: 0 };
let deskReady = false;
let storageAvailable = true;
const upgradeButtons = new Map();
function deskSnapshot() {
  return { hours: deskState.hours, memos: deskState.memos, unlocked: [...deskState.unlocked] };
}
function saveDesk() {
  try { localStorage.setItem(DESK_KEY, JSON.stringify(deskState)); }
  catch { storageAvailable = false; }
}
function renderDesk() {
  document.querySelector('#desk-counts').textContent = `${deskState.hours} hours · ${deskState.memos} memos`;
  document.querySelector('#desk-message').textContent = storageAvailable ? '' : 'device storage unavailable. this desk lasts for this visit only.';
  const items = document.querySelector('#desk-items');
  items.replaceChildren();
  for (const coin of coins) {
    const upgrade = upgradeButtons.get(coin.ticker);
    if (!upgrade) continue;
    const unlocked = deskState.unlocked.includes(coin.ticker);
    upgrade.button.disabled = unlocked || deskState.hours < upgrade.cost;
    upgrade.button.textContent = unlocked ? `${coin.name} · on desk` : `${coin.name} · ${upgrade.cost} hours`;
    if (unlocked) {
      const art = element('img');
      art.src = coin.image;
      art.alt = coin.name;
      art.title = coin.name;
      art.width = art.height = 40;
      items.append(art);
    }
  }
}
function clockIn() {
  if (!deskReady) return deskSnapshot();
  deskState.hours += 1;
  deskState.clicks += 1;
  if (deskState.clicks % 5 === 0) deskState.memos += 1;
  saveDesk();
  renderDesk();
  return deskSnapshot();
}
function resetDesk() {
  if (!window.confirm('Reset this device’s desk hours, memos and cosmetic upgrades?')) return deskSnapshot();
  deskState = { hours: 0, memos: 0, unlocked: [], clicks: 0 };
  try { localStorage.removeItem(DESK_KEY); storageAvailable = true; }
  catch { storageAvailable = false; }
  renderDesk();
  return deskSnapshot();
}
function initDesk() {
  if (deskReady) return;
  try {
    const saved = JSON.parse(localStorage.getItem(DESK_KEY));
    if (saved && ['hours', 'memos', 'clicks'].every(key => Number.isSafeInteger(saved[key]) && saved[key] >= 0) && Array.isArray(saved.unlocked)) {
      deskState = {
        hours: saved.hours, memos: saved.memos, clicks: saved.clicks,
        unlocked: [...new Set(saved.unlocked.filter(ticker => coins.some(coin => coin.ticker === ticker)))]
      };
    }
  } catch {
    try { localStorage.getItem(DESK_KEY); } catch { storageAvailable = false; }
  }
  const first = ['COFFEE', 'BADGE', 'INBOX', 'MUTE'];
  const ordered = [...first.map(ticker => coins.find(coin => coin.ticker === ticker)).filter(Boolean), ...coins.filter(coin => !first.includes(coin.ticker))];
  ordered.forEach((coin, index) => {
    const cost = 3 + index * 2 + Math.floor(index * index / 8);
    const button = element('button');
    button.type = 'button';
    button.addEventListener('click', () => {
      if (deskState.hours < cost || deskState.unlocked.includes(coin.ticker)) return;
      deskState.hours -= cost;
      deskState.unlocked.push(coin.ticker);
      saveDesk();
      renderDesk();
    });
    const item = element('li');
    item.append(button);
    document.querySelector('#upgrades').append(item);
    upgradeButtons.set(coin.ticker, { button, cost });
  });
  deskReady = true;
  document.querySelector('#clock-in').addEventListener('click', clockIn);
  document.querySelector('#desk-reset').addEventListener('click', resetDesk);
  window.OfficeNounDesk = Object.freeze({ state: deskSnapshot, clockIn, reset: resetDesk });
  renderDesk();
  if (new URLSearchParams(location.search).get('clockin') === '1') clockIn();
}
