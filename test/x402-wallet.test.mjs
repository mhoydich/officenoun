import assert from 'node:assert/strict';
import test from 'node:test';
import { getLiveQuote, RECEIPT_ENDPOINT } from '../public/loom/x402/pointcast.mjs';
import { createWalletDiscovery, watchBuyerWallet, connectBuyerWallet, checkBuyerWallet, signBuyerPayment } from '../public/loom/x402/wallet.mjs';

const NOW = 1_800_000_000_000;
const PAYER = '0x' + 'aa'.repeat(20);
const OTHER = '0x' + 'bb'.repeat(20);
const PAY_TO = '0x48e8479b4906d45fbe702a18ac2454f800238b37';
const USDC = '0x796Ea11Fa2dD751eD01b53C372fFDB4AAa8F00F9';
const PERMIT2 = '0x000000000022D473030F116dDEE9F6B43aC78BA3';
const SPENDER = '0xB6FD384A0626BfeF85f3dBaf5223Dd964684B09E';
const PROFILE = 'pointcast.bubbletez-permit2-exact/v1';
const WITNESS = 'Witness(address to,uint256 validAfter,bytes extra)';
const SIGNATURE = '0x' + 'ab'.repeat(64) + '1b';
const UUID = '0668c627-56ab-4fbb-bc75-d86f90e39d04';

function wireQuote() {
  return {
    x402Version: 2,
    accepts: [{
      scheme: 'exact', network: 'eip155:42793', amount: '10000', asset: USDC, payTo: PAY_TO,
      maxTimeoutSeconds: 60, extra: { name: 'USDC', version: '2', assetTransferMethod: 'permit2', paymentFlow: 'upfront' },
    }],
    resource: { url: RECEIPT_ENDPOINT, mimeType: 'application/json', description: 'PointCast countersigned spend receipt — quote' },
    extensions: {
      'pointcast.payment-profile': {
        info: {
          profile: PROFILE, status: 'facilitator-specific', facilitator: 'https://exp-faci.bubbletez.com',
          permit2: PERMIT2, spender: SPENDER, witnessType: WITNESS, canonicalCurrentX402Permit2Compatible: false,
          currentSpecSpenderAtReview: '0x402085c248EeA27D92E8b30b2C58ed07f9E20001', reviewedAt: '2026-09-21',
        },
        schema: {
          type: 'object', required: ['profile', 'spender', 'witnessType'],
          properties: { profile: { const: PROFILE }, spender: { const: SPENDER }, witnessType: { const: WITNESS } },
        },
      },
    },
  };
}

async function liveShape() {
  const encoded = Buffer.from(JSON.stringify(wireQuote()), 'utf8').toString('base64');
  return getLiveQuote({
    now: () => NOW,
    fetchImpl: async () => new Response(null, { status: 402, headers: { 'Payment-Required': encoded } }),
  });
}

function mockWallet() {
  const state = { chain: '0xa729', accounts: [PAYER], balance: 50000n, allowance: 10000n, sign: () => SIGNATURE };
  const calls = [];
  const listeners = new Map();
  const code = {
    request: async ({ method, params }) => {
      calls.push({ method, params });
      if (method === 'eth_chainId') return state.chain;
      if (method === 'eth_requestAccounts') return state.connect ? state.connect() : state.accounts;
      if (method === 'eth_accounts') return state.accounts;
      if (method === 'eth_signTypedData_v4') return state.sign();
      if (method === 'eth_call') {
        const value = params[0].data.startsWith('0x70a08231') ? state.balance : state.allowance;
        return typeof value === 'bigint' ? '0x' + value.toString(16).padStart(64, '0') : value;
      }
      assert.fail('unexpected wallet method ' + method);
    },
    on(event, listener) {
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event).add(listener);
    },
    removeListener(event, listener) { listeners.get(event).delete(listener); },
  };
  return {
    wallet: { uuid: UUID, name: 'Mock wallet', rdns: 'example.wallet', provider: code },
    state, calls,
    emit(event, ...args) { for (const listener of listeners.get(event) ?? []) listener(...args); },
    listenerCount() { return Array.from(listeners.values()).reduce((total, values) => total + values.size, 0); },
  };
}

function announce(target, wallet, metadata = {}) {
  const event = new Event('eip6963:announceProvider');
  Object.defineProperty(event, 'detail', { value: { info: { ...wallet, icon: 'javascript:alert(1)', ...metadata }, provider: wallet.provider } });
  target.dispatchEvent(event);
}

test('wallet discovery announces the request without connecting or exposing icon data', () => {
  const target = new EventTarget();
  const mock = mockWallet();
  const lists = [];
  target.addEventListener('eip6963:requestProvider', () => announce(target, mock.wallet, { name: ' Trim me ' }));
  const discovery = createWalletDiscovery(target, (wallets) => lists.push(wallets));
  assert.deepEqual(discovery.wallets().map(({ uuid, name, rdns }) => ({ uuid, name, rdns })),
    [{ uuid: UUID, name: 'Trim me', rdns: 'example.wallet' }]);
  assert.equal(discovery.select(UUID).icon, undefined);
  announce(target, mock.wallet, { uuid: 'not-a-uuid' });
  assert.equal(lists.length, 1);
  assert.deepEqual(mock.calls, []);

  announce(target, { ...mock.wallet, provider: mockWallet().wallet.provider });
  assert.throws(() => discovery.select(UUID), /select-a-wallet/);
  announce(target, mock.wallet);
  assert.deepEqual(discovery.wallets(), []);
  discovery.stop();
  assert.throws(() => discovery.select(UUID), /select-a-wallet/);
});

test('a wallet event watcher only notifies and cleans up every event', () => {
  const mock = mockWallet();
  let changes = 0;
  const stop = watchBuyerWallet(mock.wallet, () => { changes += 1; });
  mock.emit('accountsChanged');
  mock.emit('chainChanged');
  mock.emit('disconnect');
  assert.equal(changes, 3);
  assert.equal(mock.listenerCount(), 3);
  stop();
  mock.emit('accountsChanged');
  assert.equal(changes, 3);
  assert.equal(mock.listenerCount(), 0);
});

test('connect requires Etherlink and reads the same account after the explicit request', async () => {
  const mock = mockWallet();
  assert.deepEqual(await connectBuyerWallet(mock.wallet), { payer: PAYER, chainId: 42793 });
  assert.deepEqual(mock.calls.map(({ method }) => method), ['eth_chainId', 'eth_requestAccounts', 'eth_chainId', 'eth_accounts']);
  const wrong = mockWallet();
  wrong.state.chain = '0x1';
  await assert.rejects(connectBuyerWallet(wrong.wallet), /switch-wallet-to-etherlink/);
  assert.deepEqual(wrong.calls.map(({ method }) => method), ['eth_chainId']);
  mock.state.connect = () => [OTHER];
  await assert.rejects(connectBuyerWallet(mock.wallet), /wallet-changed/);
  mock.state.connect = () => { throw Object.assign(new Error('private wallet detail'), { code: 4001 }); };
  await assert.rejects(connectBuyerWallet(mock.wallet), /^Error: wallet-request-rejected$/);
});

test('fund check reads the selected payer’s balance and exact Permit2 allowance without granting one', async () => {
  const mock = mockWallet();
  const quote = await liveShape();
  const input = { wallet: mock.wallet, expectedAccount: PAYER, quote, now: () => NOW };
  assert.deepEqual(await checkBuyerWallet(input), { payer: PAYER, chainId: 42793, balanceUnits: '50000', allowanceUnits: '10000' });
  const ownerWord = PAYER.slice(2).padStart(64, '0');
  const permitWord = PERMIT2.toLowerCase().slice(2).padStart(64, '0');
  assert.deepEqual(mock.calls.filter(({ method }) => method === 'eth_call').map(({ params }) => params), [
    [{ to: USDC, data: '0x70a08231' + ownerWord }, 'latest'],
    [{ to: USDC, data: '0xdd62ed3e' + ownerWord + permitWord }, 'latest'],
  ]);
  mock.state.balance = 9999n;
  await assert.rejects(checkBuyerWallet(input), /insufficient-usdc-balance/);
  mock.state.balance = 10000n;
  mock.state.allowance = 9999n;
  await assert.rejects(checkBuyerWallet(input), /insufficient-permit2-allowance/);
  mock.state.allowance = '0x1234';
  await assert.rejects(checkBuyerWallet(input), /wallet-funds-unavailable/);
  assert.ok(mock.calls.every(({ method }) => ['eth_call', 'eth_chainId', 'eth_accounts'].includes(method)));
  assert.equal(mock.listenerCount(), 0);
});

test('signing matches the exact PointCast Permit2 typed data and serializes the wire terms', async () => {
  const mock = mockWallet();
  const quote = await liveShape();
  const signed = await signBuyerPayment({
    wallet: mock.wallet, quote, expectedAccount: PAYER, now: () => NOW,
    randomBytes: () => new Uint8Array(32).fill(0xab),
  });
  assert.equal(signed.payer, PAYER);
  assert.equal(signed.deadline, NOW / 1000 + 60);
  const signIndex = mock.calls.findIndex(({ method }) => method === 'eth_signTypedData_v4');
  const [account, rawTypedData] = mock.calls[signIndex].params;
  assert.equal(account, PAYER);
  assert.deepEqual(mock.calls.slice(signIndex - 2, signIndex).map(({ method }) => method), ['eth_chainId', 'eth_accounts']);
  assert.deepEqual(mock.calls.slice(signIndex + 1).map(({ method }) => method), ['eth_chainId', 'eth_accounts']);
  const typed = JSON.parse(rawTypedData);
  const nonce = BigInt('0x' + 'ab'.repeat(32)).toString();
  const expectedMessage = {
    permitted: { token: USDC, amount: '10000' }, spender: SPENDER, nonce, deadline: String(signed.deadline),
    witness: { to: PAY_TO, validAfter: String(NOW / 1000), extra: '0x' },
  };
  assert.deepEqual(typed.domain, { name: 'Permit2', chainId: 42793, verifyingContract: PERMIT2 });
  assert.equal(typed.primaryType, 'PermitWitnessTransferFrom');
  assert.deepEqual(typed.types.PermitWitnessTransferFrom, [
    { name: 'permitted', type: 'TokenPermissions' }, { name: 'spender', type: 'address' }, { name: 'nonce', type: 'uint256' },
    { name: 'deadline', type: 'uint256' }, { name: 'witness', type: 'Witness' },
  ]);
  assert.deepEqual(typed.types.Witness, [
    { name: 'to', type: 'address' }, { name: 'validAfter', type: 'uint256' }, { name: 'extra', type: 'bytes' },
  ]);
  assert.deepEqual(typed.message, expectedMessage);
  const envelope = JSON.parse(Buffer.from(signed.paymentSignature, 'base64').toString('utf8'));
  assert.deepEqual(envelope, {
    x402Version: 2, accepted: quote.accepted, resource: quote.resource, extensions: quote.extensions,
    payload: { signature: SIGNATURE, permit2Authorization: { from: PAYER, ...expectedMessage } },
  });
  assert.equal(mock.listenerCount(), 0);
});

test('a staged wallet payment rejects wrong pins, expired quotes, short windows and cancellation before a wallet call', async (t) => {
  const quote = await liveShape();
  const cases = [
    ['extra unit', { quote: { ...quote, amountUnits: '10001' } }, /payment-terms-mismatch/],
    ['changed recipient', { quote: { ...quote, accepted: { ...quote.accepted, payTo: OTHER } } }, /payment-terms-mismatch/],
    ['changed resource', { quote: { ...quote, resource: { ...quote.resource, url: 'https://elsewhere.example/' } } }, /payment-terms-mismatch/],
    ['unknown profile extension', { quote: { ...quote, extensions: { ...quote.extensions, 'unknown': {} } } }, /payment-terms-mismatch/],
    ['expired quote', { now: () => NOW + 60_000 }, /payment-quote-expired/],
    ['short window', { now: () => NOW + 45_000 }, /payment-window-too-short/],
    ['cancelled', { signal: AbortSignal.abort() }, /purchase-cancelled/],
  ];
  for (const [name, overrides, error] of cases) {
    await t.test(name, async () => {
      const mock = mockWallet();
      await assert.rejects(signBuyerPayment({
        wallet: mock.wallet, quote, expectedAccount: PAYER, now: () => NOW, ...overrides,
      }), error);
      assert.deepEqual(mock.calls, []);
    });
  }
});

test('unsafe changes, refusal and malformed signatures never return an authorization', async (t) => {
  const quote = await liveShape();
  const cases = [
    ['transient account event', (mock) => { mock.emit('accountsChanged', [OTHER]); return SIGNATURE; }, /wallet-changed/],
    ['silent account change', (mock) => { mock.state.accounts = [OTHER]; return SIGNATURE; }, /wallet-changed/],
    ['silent chain change', (mock) => { mock.state.chain = '0x1'; return SIGNATURE; }, /switch-wallet-to-etherlink/],
    ['elapsed wallet prompt', (_mock, advance) => { advance(46_000); return SIGNATURE; }, /payment-window-too-short/],
    ['bad signature shape', () => SIGNATURE.slice(0, -2) + '2a', /unsupported-wallet-signature/],
    ['wallet refusal', () => { throw Object.assign(new Error('private failure'), { code: 4001 }); }, /wallet-request-rejected/],
    ['wallet error', () => { throw new Error('private failure'); }, /^Error: wallet-request-failed$/],
  ];
  for (const [name, sign, error] of cases) {
    await t.test(name, async () => {
      const mock = mockWallet();
      let time = NOW;
      mock.state.sign = () => sign(mock, (ms) => { time += ms; });
      await assert.rejects(signBuyerPayment({
        wallet: mock.wallet, quote, expectedAccount: PAYER, now: () => time,
        randomBytes: () => new Uint8Array(32),
      }), error);
      assert.equal(mock.calls.filter(({ method }) => method === 'eth_signTypedData_v4').length, 1);
      assert.equal(mock.listenerCount(), 0);
    });
  }
});

test('signing rechecks allowance before opening the wallet prompt', async () => {
  const mock = mockWallet();
  mock.state.allowance = 1n;
  await assert.rejects(signBuyerPayment({
    wallet: mock.wallet, quote: await liveShape(), expectedAccount: PAYER, now: () => NOW,
  }), /insufficient-permit2-allowance/);
  assert.ok(mock.calls.every(({ method }) => method !== 'eth_signTypedData_v4'));
});
