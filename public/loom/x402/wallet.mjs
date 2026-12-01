import { RECEIPT_ENDPOINT } from './pointcast.mjs';

const CHAIN_ID = 42793;
const NETWORK = 'eip155:42793';
const USDC = '0x796Ea11Fa2dD751eD01b53C372fFDB4AAa8F00F9';
const PAY_TO = '0x48e8479b4906d45fbe702a18ac2454f800238b37';
const AMOUNT = '10000';
const PERMIT2 = '0x000000000022D473030F116dDEE9F6B43aC78BA3';
const SPENDER = '0xB6FD384A0626BfeF85f3dBaf5223Dd964684B09E';
const PROFILE = 'pointcast.bubbletez-permit2-exact/v1';
const WITNESS = 'Witness(address to,uint256 validAfter,bytes extra)';
const RESERVED_MS = 15_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ADDRESS = /^0x[0-9a-f]{40}$/i;
const WALLET_EVENTS = ['accountsChanged', 'chainChanged', 'disconnect'];

function fail(code) {
  throw new Error(code);
}

function address(value) {
  return typeof value === 'string' && ADDRESS.test(value) && !/^0x0{40}$/i.test(value)
    ? value.toLowerCase()
    : null;
}

function addressIs(value, expected) {
  return address(value) === expected.toLowerCase();
}

function providerOf(wallet) {
  const provider = wallet?.provider;
  if (typeof provider?.request !== 'function') fail('select-a-wallet');
  return provider;
}

async function request(provider, method, params) {
  try {
    return await provider.request(params === undefined ? { method } : { method, params });
  } catch (error) {
    if (String(error?.code) === '4001') fail('wallet-request-rejected');
    fail(method === 'eth_call' ? 'wallet-funds-unavailable' : 'wallet-request-failed');
  }
}

export function createWalletDiscovery(target, onChange = () => {}) {
  const found = new Map();
  const conflicts = new Set();
  let stopped = false;
  const wallets = () => Array.from(found.values());

  function announce(event) {
    const { info, provider } = event.detail ?? {};
    if (stopped || typeof provider?.request !== 'function' || typeof info?.uuid !== 'string' || !UUID.test(info.uuid)
      || typeof info.name !== 'string' || !info.name.trim() || info.name.length > 80 || /[\x00-\x1f\x7f]/.test(info.name)
      || typeof info.rdns !== 'string' || info.rdns.length > 253 || !/^[a-z0-9.-]+$/i.test(info.rdns)) return;
    const uuid = info.uuid.toLowerCase();
    if (conflicts.has(uuid)) return;

    const existing = found.get(uuid);
    if (existing?.provider === provider) return;
    if (existing) {
      found.delete(uuid);
      conflicts.add(uuid);
    } else {
      // Wallet names are self-described. Do not expose their icon URLs or markup.
      found.set(uuid, Object.freeze({ uuid, name: info.name.trim(), rdns: info.rdns, provider }));
    }
    onChange(wallets());
  }

  target.addEventListener('eip6963:announceProvider', announce);
  target.dispatchEvent(new Event('eip6963:requestProvider'));
  return {
    wallets,
    select(uuid) {
      const wallet = typeof uuid === 'string' && found.get(uuid.toLowerCase());
      if (!wallet) fail('select-a-wallet');
      return wallet;
    },
    stop() {
      stopped = true;
      target.removeEventListener('eip6963:announceProvider', announce);
      found.clear();
      conflicts.clear();
    },
  };
}

export function watchBuyerWallet(wallet, onChange) {
  const provider = providerOf(wallet);
  if (typeof provider.on !== 'function' || typeof provider.removeListener !== 'function') fail('wallet-events-unavailable');
  for (const event of WALLET_EVENTS) provider.on(event, onChange);
  return () => { for (const event of WALLET_EVENTS) provider.removeListener(event, onChange); };
}

async function checkChain(provider) {
  const chain = await request(provider, 'eth_chainId');
  if (typeof chain !== 'string' || !/^0x[0-9a-f]{1,64}$/i.test(chain) || BigInt(chain) !== BigInt(CHAIN_ID)) {
    fail('switch-wallet-to-etherlink');
  }
}

function selectedAccount(value) {
  const payer = Array.isArray(value) && address(value[0]);
  if (!payer) fail('wallet-account-unavailable');
  return payer;
}

async function checkSession(provider, payer) {
  await checkChain(provider);
  if (selectedAccount(await request(provider, 'eth_accounts')) !== payer) fail('wallet-changed');
}

export async function connectBuyerWallet(wallet) {
  const provider = providerOf(wallet);
  await checkChain(provider);
  const payer = selectedAccount(await request(provider, 'eth_requestAccounts'));
  await checkSession(provider, payer);
  return { payer, chainId: CHAIN_ID };
}

function canonicalJson(value) {
  if (Array.isArray(value)) return '[' + value.map(canonicalJson).join(',') + ']';
  if (value && typeof value === 'object') {
    return '{' + Object.keys(value).sort().map((key) => JSON.stringify(key) + ':' + canonicalJson(value[key])).join(',') + '}';
  }
  return JSON.stringify(value);
}

const PROFILE_EXTENSION = {
  info: {
    profile: PROFILE, status: 'facilitator-specific', facilitator: 'https://exp-faci.bubbletez.com',
    permit2: PERMIT2, spender: SPENDER, witnessType: WITNESS, canonicalCurrentX402Permit2Compatible: false,
    currentSpecSpenderAtReview: '0x402085c248EeA27D92E8b30b2C58ed07f9E20001', reviewedAt: '2026-09-21',
  },
  schema: {
    type: 'object', required: ['profile', 'spender', 'witnessType'],
    properties: { profile: { const: PROFILE }, spender: { const: SPENDER }, witnessType: { const: WITNESS } },
  },
};
const EXPECTED_EXTENSIONS = canonicalJson({ 'pointcast.payment-profile': PROFILE_EXTENSION });
const EXTRA = canonicalJson({ name: 'USDC', version: '2', assetTransferMethod: 'permit2', paymentFlow: 'upfront' });

function reviewQuote(quote) {
  const { accepted, resource, extensions, quotedAt, expiresAt } = quote ?? {};
  if (quote?.amount !== '0.01' || quote.amountUnits !== AMOUNT || quote.network !== NETWORK
    || !addressIs(quote.asset, USDC) || !addressIs(quote.payTo, PAY_TO) || quote.profile !== PROFILE
    || !accepted || Object.keys(accepted).length !== 7 || accepted.scheme !== 'exact'
    || accepted.network !== NETWORK || accepted.amount !== AMOUNT || !addressIs(accepted.asset, USDC)
    || !addressIs(accepted.payTo, PAY_TO) || canonicalJson(accepted.extra) !== EXTRA
    || !Number.isSafeInteger(accepted.maxTimeoutSeconds) || accepted.maxTimeoutSeconds < 5
    || accepted.maxTimeoutSeconds > 60 || quote.timeout !== accepted.maxTimeoutSeconds
    || resource?.url !== RECEIPT_ENDPOINT || resource.mimeType !== 'application/json'
    || typeof resource.description !== 'string' || resource.description.length > 2000
    || canonicalJson(extensions) !== EXPECTED_EXTENSIONS
    || !Number.isSafeInteger(quotedAt) || quotedAt < 0 || !Number.isSafeInteger(expiresAt)
    || expiresAt <= quotedAt || expiresAt > quotedAt + accepted.maxTimeoutSeconds * 1000) {
    fail('payment-terms-mismatch');
  }

  // Keep the vetted terms stable across wallet callbacks and retain their wire field order.
  return JSON.parse(JSON.stringify({ accepted, resource, extensions, quotedAt, expiresAt }));
}

function checkWindow(quote, nowMs) {
  if (!Number.isSafeInteger(nowMs) || nowMs < quote.quotedAt || nowMs >= quote.expiresAt) fail('payment-quote-expired');
  if (nowMs >= quote.expiresAt - RESERVED_MS) fail('payment-window-too-short');
}

function abiAddress(value) {
  return value.slice(2).padStart(64, '0');
}

async function readFunds(provider, payer) {
  const [balance, allowance] = await Promise.all([
    request(provider, 'eth_call', [{ to: USDC, data: '0x70a08231' + abiAddress(payer) }, 'latest']),
    request(provider, 'eth_call', [{ to: USDC, data: '0xdd62ed3e' + abiAddress(payer) + abiAddress(PERMIT2.toLowerCase()) }, 'latest']),
  ]);
  if (![balance, allowance].every((value) => typeof value === 'string' && /^0x[0-9a-f]{64}$/i.test(value))) {
    fail('wallet-funds-unavailable');
  }
  if (BigInt(balance) < BigInt(AMOUNT)) fail('insufficient-usdc-balance');
  if (BigInt(allowance) < BigInt(AMOUNT)) fail('insufficient-permit2-allowance');
  return { balanceUnits: BigInt(balance).toString(), allowanceUnits: BigInt(allowance).toString() };
}

async function withStableWallet(wallet, expectedAccount, signal, action) {
  const provider = providerOf(wallet);
  const payer = address(expectedAccount);
  if (!payer) fail('wallet-account-unavailable');
  if (signal?.aborted) fail('purchase-cancelled');

  let changed = false;
  const unwatch = watchBuyerWallet(wallet, () => { changed = true; });
  function checkUnchanged() {
    if (signal?.aborted) fail('purchase-cancelled');
    if (changed) fail('wallet-changed');
  }
  try {
    await checkSession(provider, payer);
    checkUnchanged();
    const result = await action(provider, payer, checkUnchanged);
    checkUnchanged();
    await checkSession(provider, payer);
    checkUnchanged();
    return result;
  } finally {
    unwatch();
  }
}

export async function checkBuyerWallet({ wallet, quote, expectedAccount, signal, now = Date.now }) {
  const terms = reviewQuote(quote);
  checkWindow(terms, now());
  const result = await withStableWallet(wallet, expectedAccount, signal, async (provider, payer) => ({
    payer, chainId: CHAIN_ID, ...await readFunds(provider, payer),
  }));
  checkWindow(terms, now());
  return result;
}

// Match PointCast's reviewed EIP-712 authorizations for the named BubbleTez profile.
const TYPES = {
  EIP712Domain: [{ name: 'name', type: 'string' }, { name: 'chainId', type: 'uint256' }, { name: 'verifyingContract', type: 'address' }],
  PermitWitnessTransferFrom: [
    { name: 'permitted', type: 'TokenPermissions' }, { name: 'spender', type: 'address' },
    { name: 'nonce', type: 'uint256' }, { name: 'deadline', type: 'uint256' }, { name: 'witness', type: 'Witness' },
  ],
  TokenPermissions: [{ name: 'token', type: 'address' }, { name: 'amount', type: 'uint256' }],
  Witness: [{ name: 'to', type: 'address' }, { name: 'validAfter', type: 'uint256' }, { name: 'extra', type: 'bytes' }],
};

function randomNonce(randomBytes) {
  const bytes = randomBytes();
  if (!(bytes instanceof Uint8Array) || bytes.length !== 32) fail('invalid-payment-randomness');
  return BigInt('0x' + Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')).toString();
}

function encodePayload(payload) {
  const ascii = Array.from(new TextEncoder().encode(JSON.stringify(payload)), (byte) => String.fromCharCode(byte)).join('');
  return btoa(ascii);
}

/** Use only on explicit signing intent. This draft checks signature shape and leaves signature validity to PointCast settlement. */
export async function signBuyerPayment({
  wallet, quote, expectedAccount, signal, now = Date.now,
  randomBytes = () => crypto.getRandomValues(new Uint8Array(32)),
}) {
  const terms = reviewQuote(quote);
  checkWindow(terms, now());
  const { payer, signature, deadline, permit2Authorization } = await withStableWallet(
    wallet, expectedAccount, signal, async (provider, payer, checkUnchanged) => {
      await readFunds(provider, payer);
      await checkSession(provider, payer);
      checkUnchanged();

      const time = now();
      checkWindow(terms, time);
      const validAfter = Math.floor(time / 1000);
      const deadline = Math.min(validAfter + terms.accepted.maxTimeoutSeconds, Math.floor(terms.expiresAt / 1000));
      if (deadline <= validAfter + RESERVED_MS / 1000) fail('payment-window-too-short');
      const message = {
        permitted: { token: terms.accepted.asset, amount: terms.accepted.amount },
        spender: SPENDER,
        nonce: randomNonce(randomBytes),
        deadline: String(deadline),
        witness: { to: terms.accepted.payTo, validAfter: String(validAfter), extra: '0x' },
      };
      const typedData = {
        domain: { name: 'Permit2', chainId: CHAIN_ID, verifyingContract: PERMIT2 },
        types: TYPES,
        primaryType: 'PermitWitnessTransferFrom',
        message,
      };
      const signature = await request(provider, 'eth_signTypedData_v4', [payer, JSON.stringify(typedData)]);
      if (typeof signature !== 'string' || !/^0x[0-9a-fA-F]{128}(?:00|01|1[bBcC])$/.test(signature)) fail('unsupported-wallet-signature');
      return { payer, signature, deadline, permit2Authorization: { from: payer, ...message } };
    },
  );
  const nowMs = now();
  checkWindow(terms, nowMs);
  if (Math.floor(nowMs / 1000) >= deadline - RESERVED_MS / 1000) fail('payment-window-too-short');

  const paymentSignature = encodePayload({
    x402Version: 2, accepted: terms.accepted, resource: terms.resource, extensions: terms.extensions,
    payload: { signature, permit2Authorization },
  });
  return { payer, deadline, paymentSignature };
}
