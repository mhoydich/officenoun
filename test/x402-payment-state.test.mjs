import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CHECKOUT_LOCK_NAME, CHECKOUT_STORAGE_KEY, LEGACY_CHECKOUT_STORAGE_KEY, createPaymentState,
} from '../public/loom/x402/payment-state.mjs';

const TX = '0x' + 'ab'.repeat(32);
const OTHER_TX = '0x' + 'cd'.repeat(32);
const EXPECTED = { payer: '0x' + '12'.repeat(20), payTo: '0x' + '34'.repeat(20), amountUnits: '10000' };
const UNKNOWN = { status: 'unknown', tx: null, expected: EXPECTED };
const PENDING = { status: 'pending', tx: TX, expected: EXPECTED };
const VERIFIED = {
  status: 'verified', tx: TX, expected: EXPECTED, id: 'x402-' + TX.slice(2, 14), amount: '0.01',
  ...EXPECTED, network: 'eip155:42793', mode: 'live',
};

class MockStorage {
  entries = new Map();
  writable = true;
  removable = true;

  getItem(key) {
    return this.entries.get(key) ?? null;
  }

  setItem(key, value) {
    if (this.writable) this.entries.set(key, value);
  }

  removeItem(key) {
    if (this.removable) this.entries.delete(key);
  }
}

function mockLocks() {
  let locked = false;
  return {
    async request(name, options, action) {
      assert.equal(name, CHECKOUT_LOCK_NAME);
      assert.deepEqual(options, { mode: 'exclusive', ifAvailable: true });
      if (locked) return action(null);
      locked = true;
      try {
        return await action({ name, mode: 'exclusive' });
      } finally {
        locked = false;
      }
    },
  };
}

function mockWindow(localStorage = new MockStorage(), locks = mockLocks()) {
  return Object.assign(new EventTarget(), {
    localStorage,
    sessionStorage: new MockStorage(),
    navigator: { locks },
  });
}

function writeLegacy(browser, marker) {
  browser.sessionStorage.setItem(LEGACY_CHECKOUT_STORAGE_KEY, JSON.stringify(marker));
}

function fireStorage(browser, key) {
  const event = new Event('storage');
  Object.defineProperty(event, 'key', { value: key });
  browser.dispatchEvent(event);
}

function signal() {
  let notify;
  const promise = new Promise((resolve) => { notify = resolve; });
  return { promise, notify };
}

test('starts empty and shares the attempt, receipt summary, and clearing across tabs', async () => {
  const shared = new MockStorage();
  const locks = mockLocks();
  const first = createPaymentState(mockWindow(shared, locks));
  const other = createPaymentState(mockWindow(shared, locks));
  assert.equal(first.read(), null);
  assert.equal(other.read(), null);
  await first.runExclusive(({ read, write }) => {
    assert.equal(read(), null);
    assert.deepEqual(write({ ...UNKNOWN, signature: 'never store', paymentSignature: 'never store' }), UNKNOWN);
    assert.deepEqual(other.read(), UNKNOWN);
  });
  await other.runExclusive(({ read, write }) => {
    assert.deepEqual(read(), UNKNOWN);
    write({ ...PENDING, tx: TX.toUpperCase() });
    assert.deepEqual(first.read(), PENDING);
    write({ ...VERIFIED, receipt: { signature: 'also do not store' }, witness: 'discard' });
  });
  assert.deepEqual(first.read(), VERIFIED);
  assert.deepEqual(JSON.parse(shared.getItem(CHECKOUT_STORAGE_KEY)), VERIFIED);
  await first.runExclusive(({ clear }) => clear());
  assert.equal(other.read(), null);
  assert.equal(shared.entries.size, 0);
});

test('guards all checkout work under one non-blocking lock until completion', async () => {
  const storage = new MockStorage();
  const locks = mockLocks();
  const first = createPaymentState(mockWindow(storage, locks));
  const second = createPaymentState(mockWindow(storage, locks));
  const started = signal();
  const settlement = signal();
  const firstCheckout = first.runExclusive(async (guard) => {
    started.notify();
    await settlement.promise;
    return guard;
  });
  await started.promise;
  await assert.rejects(second.runExclusive(() => assert.fail('contending tab signed')), /checkout-tab-busy/);
  settlement.notify();
  const expiredGuard = await firstCheckout;
  assert.throws(() => expiredGuard.write(PENDING), /checkout-lock-unavailable/);
  assert.throws(() => expiredGuard.clear(), /checkout-lock-unavailable/);
  assert.equal(await second.runExclusive(({ read }) => read()), null);
});

test('preserves errors from the locked action and permits retry after it fails', async () => {
  const state = createPaymentState(mockWindow());
  const original = new Error('receipt unavailable');
  await assert.rejects(state.runExclusive(() => { throw original; }), (error) => error === original);
  assert.equal(await state.runExclusive(() => 'entered'), 'entered');
});

test('fails closed before paid checks when the browser lacks or denies locking', async () => {
  for (const locks of [null, { request: async () => { throw new Error('denied'); } }]) {
    const state = createPaymentState(mockWindow(new MockStorage(), locks));
    assert.equal(state.read(), null);
    await assert.rejects(state.runExclusive(() => assert.fail('ran without a lock')), /checkout-lock-unavailable/);
  }
});

test('fails closed when storage access, writing, or removal is unavailable', async () => {
  const blocked = mockWindow();
  Object.defineProperty(blocked, 'sessionStorage', { get() { throw new Error('denied'); } });
  for (const browser of [
    blocked,
    mockWindow(Object.assign(new MockStorage(), { writable: false })),
    mockWindow(Object.assign(new MockStorage(), { removable: false })),
  ]) {
    const state = createPaymentState(browser);
    await assert.rejects(state.runExclusive(() => assert.fail('ran without recovery storage')), /checkout-storage-unavailable/);
  }
  assert.throws(() => createPaymentState(blocked).read(), /checkout-storage-unavailable/);
});

test('does not proceed to submission when a new recovery marker cannot be saved', async () => {
  const browser = mockWindow();
  const state = createPaymentState(browser);
  await assert.rejects(state.runExclusive(({ write }) => {
    browser.localStorage.writable = false;
    write(UNKNOWN);
    assert.fail('submitted without a durable attempt record');
  }), /checkout-storage-unavailable/);
  assert.equal(state.read(), null);
  browser.localStorage.writable = true;
  assert.deepEqual(await state.runExclusive(({ write }) => write(UNKNOWN)), UNKNOWN);
});

test('preserves malformed recovery markers and rejects mismatched receipt terms', async () => {
  const browser = mockWindow();
  const state = createPaymentState(browser);
  for (const raw of [
    '{', '{"status":"draft"}', JSON.stringify({ ...PENDING, tx: null }),
    JSON.stringify({ ...VERIFIED, amount: '99' }), JSON.stringify({ ...VERIFIED, mode: 'test' }),
  ]) {
    browser.localStorage.setItem(CHECKOUT_STORAGE_KEY, raw);
    assert.throws(() => state.read(), /checkout-storage-invalid/);
    await assert.rejects(state.runExclusive(() => assert.fail('ignored a recovery record')), /checkout-storage-invalid/);
    assert.equal(browser.localStorage.getItem(CHECKOUT_STORAGE_KEY), raw);
  }
});

test('shows and migrates a pending preview attempt to other tabs only after exclusive acquisition', async () => {
  const previousPreview = mockWindow();
  const desk = createPaymentState(previousPreview);
  const other = createPaymentState(mockWindow(previousPreview.localStorage, previousPreview.navigator.locks));
  writeLegacy(previousPreview, PENDING);
  assert.deepEqual(desk.read(), PENDING);
  assert.equal(other.read(), null);
  assert.ok(previousPreview.sessionStorage.getItem(LEGACY_CHECKOUT_STORAGE_KEY));
  await desk.runExclusive(({ read }) => {
    assert.deepEqual(read(), PENDING);
    assert.deepEqual(other.read(), PENDING);
    assert.equal(previousPreview.sessionStorage.getItem(LEGACY_CHECKOUT_STORAGE_KEY), null);
  });
});

test('retains the former preview marker if migration cannot confirm the shared write', async () => {
  const browser = mockWindow();
  const state = createPaymentState(browser);
  writeLegacy(browser, UNKNOWN);
  const setItem = browser.localStorage.setItem.bind(browser.localStorage);
  browser.localStorage.setItem = (key, value) => {
    if (key !== CHECKOUT_STORAGE_KEY) setItem(key, value);
  };
  await assert.rejects(state.runExclusive(() => assert.fail('continued after migration failure')), /checkout-storage-unavailable/);
  assert.equal(browser.localStorage.getItem(CHECKOUT_STORAGE_KEY), null);
  assert.deepEqual(state.read(), UNKNOWN);
});

test('keeps differing unresolved attempts and never clears them as duplicates', async () => {
  for (const current of [{ ...PENDING, tx: OTHER_TX }, UNKNOWN]) {
    const browser = mockWindow();
    const state = createPaymentState(browser);
    const earlier = current.tx ? PENDING : UNKNOWN;
    await state.runExclusive(({ write }) => write(current));
    writeLegacy(browser, earlier);
    assert.throws(() => state.read(), /checkout-storage-conflict/);
    await assert.rejects(state.runExclusive(() => assert.fail('ignored conflicting attempts')), /checkout-storage-conflict/);
    assert.deepEqual(JSON.parse(browser.localStorage.getItem(CHECKOUT_STORAGE_KEY)), current);
    assert.deepEqual(JSON.parse(browser.sessionStorage.getItem(LEGACY_CHECKOUT_STORAGE_KEY)), earlier);
  }
});

test('retains an unrelated pending preview attempt but deduplicates a receipt for its exact transaction', async () => {
  for (const [legacy, expected] of [[{ ...PENDING, tx: OTHER_TX }, { ...PENDING, tx: OTHER_TX }], [PENDING, VERIFIED]]) {
    const browser = mockWindow();
    const state = createPaymentState(browser);
    await state.runExclusive(({ write }) => write(VERIFIED));
    writeLegacy(browser, legacy);
    assert.deepEqual(state.read(), expected);
    assert.deepEqual(await state.runExclusive(({ read }) => read()), expected);
    assert.equal(browser.sessionStorage.getItem(LEGACY_CHECKOUT_STORAGE_KEY), null);
  }
});

test('notifies listeners of recovery updates and whole-storage clears, and unsubscribes', () => {
  const browser = mockWindow();
  const state = createPaymentState(browser);
  const changes = [];
  const unsubscribe = state.subscribe(() => changes.push(state.read()));
  fireStorage(browser, 'unrelated');
  browser.localStorage.setItem(CHECKOUT_STORAGE_KEY, JSON.stringify(PENDING));
  fireStorage(browser, CHECKOUT_STORAGE_KEY);
  browser.localStorage.removeItem(CHECKOUT_STORAGE_KEY);
  fireStorage(browser, null);
  unsubscribe();
  fireStorage(browser, CHECKOUT_STORAGE_KEY);
  assert.deepEqual(changes, [PENDING, null]);
});
