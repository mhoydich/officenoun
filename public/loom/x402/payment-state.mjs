import { normalizeTxHash } from './pointcast.mjs';

export const CHECKOUT_STORAGE_KEY = 'office-noun.receipt-desk.checkout.v2';
export const LEGACY_CHECKOUT_STORAGE_KEY = 'office-noun.receipt-desk.checkout';
export const CHECKOUT_LOCK_NAME = 'office-noun.receipt-desk.checkout';

const PROBE_KEY = CHECKOUT_STORAGE_KEY + '.probe';
const MAX_RECORD_LENGTH = 4096;
const MAX_UINT256 = 2n ** 256n - 1n;
const NETWORK = 'eip155:42793';
const PROGRESS = { unknown: 0, pending: 1, verified: 2 };

function address(value) {
  return typeof value === 'string' && /^0x[0-9a-f]{40}$/i.test(value) && !/^0x0{40}$/i.test(value)
    ? value.toLowerCase()
    : null;
}

function normalizeRecord(value) {
  if (typeof value?.status !== 'string' || !Object.hasOwn(PROGRESS, value.status)) {
    throw new Error('checkout-storage-invalid');
  }
  const { status } = value;
  const tx = normalizeTxHash(value.tx);
  const payer = address(value.expected?.payer);
  const payTo = address(value.expected?.payTo);
  const amountUnits = value.expected?.amountUnits;
  if ((!tx && (status !== 'unknown' || value.tx !== null)) || !payer || !payTo
    || typeof amountUnits !== 'string' || !/^[1-9][0-9]{0,77}$/.test(amountUnits)
    || BigInt(amountUnits) > MAX_UINT256) {
    throw new Error('checkout-storage-invalid');
  }

  const expected = { payer, payTo, amountUnits };
  if (status !== 'verified') return { status, tx, expected };

  const id = 'x402-' + tx.slice(2, 14);
  const digits = amountUnits.padStart(7, '0');
  const whole = digits.slice(0, -6);
  const fraction = digits.slice(-6).replace(/0+$/, '');
  const amount = fraction ? whole + '.' + fraction : whole;
  if (value.id !== id || value.amount !== amount || value.network !== NETWORK || value.mode !== 'live'
    || address(value.payer) !== payer || address(value.payTo) !== payTo || value.amountUnits !== amountUnits) {
    throw new Error('checkout-storage-invalid');
  }
  return { status, tx, expected, id, amount, payer, payTo, amountUnits, network: NETWORK, mode: 'live' };
}

function accessStorage(action) {
  try {
    return action();
  } catch {
    throw new Error('checkout-storage-unavailable');
  }
}

function readRecord(storage, key) {
  const serialized = accessStorage(() => storage.getItem(key));
  if (serialized === null) return null;
  if (typeof serialized !== 'string' || serialized.length > MAX_RECORD_LENGTH) {
    throw new Error('checkout-storage-invalid');
  }
  let value;
  try {
    value = JSON.parse(serialized);
  } catch {
    throw new Error('checkout-storage-invalid');
  }
  return normalizeRecord(value);
}

function setStorage(storage, key, value) {
  accessStorage(() => {
    storage.setItem(key, value);
    if (storage.getItem(key) !== value) throw new Error();
  });
}

function removeStorage(storage, key) {
  accessStorage(() => {
    storage.removeItem(key);
    if (storage.getItem(key) !== null) throw new Error();
  });
}

function reconcile(shared, legacy) {
  if (!shared || !legacy) return shared || legacy;
  if (shared.tx && shared.tx === legacy.tx && JSON.stringify(shared.expected) === JSON.stringify(legacy.expected)) {
    return PROGRESS[shared.status] >= PROGRESS[legacy.status] ? shared : legacy;
  }
  if (shared.status === 'verified') return legacy.status === 'verified' ? shared : legacy;
  if (legacy.status === 'verified') return shared;
  // Two hashless attempts can have identical terms and still represent separate submissions.
  throw new Error('checkout-storage-conflict');
}

export function createPaymentState(browser = globalThis) {
  function inspect() {
    const sharedStorage = accessStorage(() => browser.localStorage);
    const formerStorage = accessStorage(() => browser.sessionStorage);
    const shared = readRecord(sharedStorage, CHECKOUT_STORAGE_KEY);
    const legacy = readRecord(formerStorage, LEGACY_CHECKOUT_STORAGE_KEY);
    return { sharedStorage, formerStorage, shared, legacy, current: reconcile(shared, legacy) };
  }

  function read() {
    return inspect().current;
  }

  function subscribe(onChange) {
    const onStorage = (event) => {
      if (event.key !== CHECKOUT_STORAGE_KEY && event.key !== null) return;
      onChange();
    };
    browser.addEventListener('storage', onStorage);
    return () => browser.removeEventListener('storage', onStorage);
  }

  async function runExclusive(action) {
    let entered = false;
    try {
      const locks = browser.navigator.locks;
      return await locks.request(CHECKOUT_LOCK_NAME, { mode: 'exclusive', ifAvailable: true }, async (lock) => {
        entered = true;
        if (!lock) throw new Error('checkout-tab-busy');
        const { sharedStorage, formerStorage, shared, legacy, current } = inspect();
        // Check write and delete access before prompting the wallet or touching a recovery record.
        setStorage(sharedStorage, PROBE_KEY, '1');
        removeStorage(sharedStorage, PROBE_KEY);
        if (legacy) {
          if (current !== shared) setStorage(sharedStorage, CHECKOUT_STORAGE_KEY, JSON.stringify(current));
          removeStorage(formerStorage, LEGACY_CHECKOUT_STORAGE_KEY);
        }

        let active = true;
        function requireLock() {
          if (!active) throw new Error('checkout-lock-unavailable');
        }
        try {
          return await action({
            read() {
              requireLock();
              return read();
            },
            write(next) {
              requireLock();
              const record = normalizeRecord(next);
              setStorage(sharedStorage, CHECKOUT_STORAGE_KEY, JSON.stringify(record));
              return record;
            },
            clear() {
              requireLock();
              removeStorage(sharedStorage, CHECKOUT_STORAGE_KEY);
            },
          });
        } finally {
          active = false;
        }
      });
    } catch (error) {
      if (entered) throw error;
      throw new Error('checkout-lock-unavailable');
    }
  }

  return { read, subscribe, runExclusive };
}
