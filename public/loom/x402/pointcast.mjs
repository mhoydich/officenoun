export const RECEIPT_ENDPOINT = 'https://pointcast.xyz/api/x402/receipt';
export const quoteCommand = "curl -i 'https://pointcast.xyz/api/x402/receipt'";

const VERIFY_ENDPOINT = 'https://pointcast.xyz/api/x402/verify';
const NETWORK = 'eip155:42793';
const CHAIN_ID = 42793;
const USDC = '0x796ea11fa2dd751ed01b53c372ffdb4aaa8f00f9';
const PERMIT2 = '0x000000000022d473030f116ddee9f6b43ac78ba3';
const SPENDER = '0xb6fd384a0626bfef85f3dbaf5223dd964684b09e';
const PROFILE = 'pointcast.bubbletez-permit2-exact/v1';
const WITNESS = 'Witness(address to,uint256 validAfter,bytes extra)';
const TREASURY = 'pointcast-treasury-x402';
const LEGACY_SCHEMA = 'pointcast.agent-payments/v1';
const RECEIPT_SCHEMA = 'pointcast.x402-receipt/v2';
const OBSERVATION_SCHEMA = 'pointcast.x402-settlement-observation/v1';
// SHA-256 of the standalone receipt's method, path, and empty body, joined by newlines.
const RECEIPT_REQUEST_HASH = 'dc3c9935dc13cc4cce44833bc66b71b3cd8e936b5fe6ffd33d21b9a4de7e08d2';
const MAX_HEADER_LENGTH = 16_384;
const MAX_RECEIPT_BYTES = 131_072;
const MAX_UINT256 = 2n ** 256n - 1n;
const MIN_SETTLEMENT_SECONDS = 15;

export class PaymentPreflightError extends Error {
  constructor(code) {
    super(code);
    this.name = 'PaymentPreflightError';
  }
}

function record(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function address(value) {
  return typeof value === 'string' && /^0x[0-9a-f]{40}$/i.test(value) && !/^0x0{40}$/i.test(value)
    ? value.toLowerCase()
    : null;
}

export function normalizeTxHash(value) {
  const hash = typeof value === 'string' ? value.trim() : '';
  return /^0x[0-9a-f]{64}$/i.test(hash) ? hash.toLowerCase() : null;
}

function usdcAmount(units) {
  if (typeof units !== 'string' || !/^[1-9][0-9]{0,77}$/.test(units) || BigInt(units) > MAX_UINT256) {
    return null;
  }

  const padded = units.padStart(7, '0');
  const fraction = padded.slice(-6).replace(/0+$/, '');
  const whole = padded.slice(0, -6);
  return fraction ? whole + '.' + fraction : whole;
}

async function requestPointcast(fetchImpl, url, signal, options = {}) {
  const response = await fetchImpl(url, {
    method: 'GET',
    credentials: 'omit',
    redirect: 'error',
    cache: 'no-store',
    signal,
    ...options,
  });
  if (response.redirected || (response.url && response.url !== url)) {
    throw new Error('Unexpected PointCast response URL');
  }
  return response;
}

function decodeHeader(encoded) {
  if (typeof encoded !== 'string' || encoded.length > MAX_HEADER_LENGTH || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) return null;
  try {
    const bytes = Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    return null;
  }
}

function hasSupportedProfile(quote) {
  const info = quote.extensions?.['pointcast.payment-profile']?.info;
  return info?.profile === PROFILE
    && info.status === 'facilitator-specific'
    && info.canonicalCurrentX402Permit2Compatible === false
    && address(info.permit2) === PERMIT2
    && address(info.spender) === SPENDER
    && info.witnessType === WITNESS;
}

function freezeJson(value) {
  if (value !== null && typeof value === 'object') {
    for (const child of Object.values(value)) freezeJson(child);
    Object.freeze(value);
  }
  return value;
}

export async function getLiveQuote({ fetchImpl = fetch, signal, now = Date.now } = {}) {
  const response = await requestPointcast(fetchImpl, RECEIPT_ENDPOINT, signal);
  if (response.status !== 402) throw new Error('PointCast quote unavailable');

  const encoded = response.headers.get('Payment-Required');
  const quote = decodeHeader(encoded);
  if (!record(quote)) throw new Error('Missing or invalid Payment-Required header');
  if (quote.x402Version !== 2 || quote.resource?.url !== RECEIPT_ENDPOINT
    || !Array.isArray(quote.accepts) || !hasSupportedProfile(quote)) {
    throw new Error('Unsupported PointCast quote');
  }

  const supported = quote.accepts.filter((terms) => terms?.scheme === 'exact'
    && terms.network === NETWORK
    && address(terms.asset) === USDC
    && terms.extra?.assetTransferMethod === 'permit2'
    && terms.extra.paymentFlow === 'upfront');
  if (supported.length !== 1) throw new Error('Expected one supported PointCast quote');

  const terms = supported[0];
  const amount = usdcAmount(terms.amount);
  const quotedAt = now();
  const expiresAt = quotedAt + terms.maxTimeoutSeconds * 1000;
  if (!amount || !address(terms.payTo) || !Number.isSafeInteger(terms.maxTimeoutSeconds)
    || terms.maxTimeoutSeconds <= 0 || !Number.isSafeInteger(quotedAt) || !Number.isSafeInteger(expiresAt)) {
    throw new Error('Invalid PointCast quote terms');
  }

  return freezeJson({
    amount, amountUnits: terms.amount, network: NETWORK, asset: terms.asset,
    payTo: terms.payTo, timeout: terms.maxTimeoutSeconds, profile: PROFILE, encoded,
    accepted: terms, resource: quote.resource, extensions: quote.extensions, quotedAt, expiresAt,
  });
}

async function readJson(response) {
  if (!response.body || Number(response.headers.get('content-length')) > MAX_RECEIPT_BYTES) {
    throw new Error('Invalid PointCast receipt data');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0;
  let text = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_RECEIPT_BYTES) {
        await reader.cancel();
        throw new Error('Receipt response exceeded the size limit');
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    throw new Error('Invalid PointCast receipt data');
  } finally {
    reader.releaseLock();
  }
}

function settlementTerms(settlement, tx) {
  if (!record(settlement) || normalizeTxHash(settlement.tx) !== tx
    || settlement.rail !== 'x402' || settlement.x402_version !== 2 || settlement.scheme !== 'exact'
    || settlement.network !== NETWORK || settlement.chain_id !== CHAIN_ID || address(settlement.asset) !== USDC) {
    throw new Error('Unexpected PointCast receipt settlement');
  }
  const payer = address(settlement.payer);
  const payTo = address(settlement.pay_to);
  const amount = usdcAmount(settlement.amount_units);
  if (!payer || !payTo || !amount) throw new Error('Invalid PointCast receipt terms');
  return { payer, payTo, amount, amountUnits: settlement.amount_units };
}

function isStandaloneReceipt(contract, tx) {
  return contract?.request_hash === RECEIPT_REQUEST_HASH && contract.resource_id === tx
    && contract.action_result?.status === 'settled';
}

async function verifyReceipt(receipt, tx, fetchImpl, signal, expected) {
  const id = 'x402-' + tx.slice(2, 14);
  if (!record(receipt) || receipt.id !== id || receipt.type !== 'RECEIPT'
    || receipt.spend?.status !== 'settled' || receipt.spend?.payee_agent_id !== TREASURY) {
    throw new Error('Unexpected PointCast receipt');
  }
  const schema = receipt.receipt_schema ?? LEGACY_SCHEMA;
  if (schema !== RECEIPT_SCHEMA && schema !== LEGACY_SCHEMA) throw new Error('Unsupported PointCast receipt schema');

  const terms = settlementTerms(receipt.settlement, tx);
  if (expected && (schema !== RECEIPT_SCHEMA || !isStandaloneReceipt(receipt, tx)
    || terms.payer !== expected.payer || terms.payTo !== expected.payTo || terms.amountUnits !== expected.amountUnits)) {
    throw new Error('PointCast receipt did not match the authorized payment');
  }
  const body = JSON.stringify({ receipt });
  if (new TextEncoder().encode(body).byteLength > MAX_RECEIPT_BYTES) throw new Error('PointCast receipt is too large');

  const verified = await requestPointcast(fetchImpl, VERIFY_ENDPOINT, signal, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body,
  });
  if (!verified.ok && verified.status !== 422) throw new Error('PointCast receipt verification unavailable');
  const proof = await readJson(verified);
  if (verified.status === 422 && proof?.valid === false) return { status: 'unverified' };
  if (!verified.ok || proof?.valid !== true || proof.receipt_id !== id || proof.contract?.schema !== schema
    || proof.signer?.recognized !== true || proof.signer.agent_id !== TREASURY || proof.signer.algorithm !== 'EdDSA'
    || receipt.receipt_signature?.kid !== TREASURY || receipt.receipt_signature.alg !== 'EdDSA') {
    throw new Error('PointCast verification did not match the receipt');
  }

  const signed = settlementTerms(proof.settled, tx);
  if (terms.payer !== signed.payer || terms.payTo !== signed.payTo || terms.amountUnits !== signed.amountUnits) {
    throw new Error('PointCast verification returned different receipt terms');
  }
  if (expected && !isStandaloneReceipt(proof.contract, tx)) throw new Error('PointCast receipt resource was not verified');
  const mode = ['test', 'live'].includes(receipt.spend.mode) ? receipt.spend.mode : null;
  if (expected && mode !== 'live') return { status: 'unverified' };
  const summary = { status: 'verified', id, tx, ...signed, network: NETWORK, mode };
  return expected ? { ...summary, receipt } : summary;
}

function normalizeExpectedPayment(payment) {
  const payer = address(payment?.payer);
  const payTo = address(payment?.payTo);
  const amountUnits = payment?.amountUnits;
  if (!payer || !payTo || !usdcAmount(amountUnits)) throw new Error('Invalid expected payment terms');
  return { payer, payTo, amountUnits };
}

async function readReceipt(response, tx, fetchImpl, signal, expected) {
  const result = await readJson(response);
  if (result?.ok !== true) throw new Error('Unexpected PointCast receipt');
  return verifyReceipt(result.receipt, tx, fetchImpl, signal, expected);
}

export async function lookupReceipt(hash, { expectedPayment, fetchImpl = fetch, signal } = {}) {
  const tx = normalizeTxHash(hash);
  if (!tx) throw new Error('Invalid transaction hash');
  const expected = expectedPayment === undefined ? undefined : normalizeExpectedPayment(expectedPayment);
  const lookup = await requestPointcast(fetchImpl, RECEIPT_ENDPOINT + '/' + tx, signal);
  if (lookup.status === 404) return { status: 'not-found' };
  if (!lookup.ok) throw new Error('PointCast receipt lookup unavailable');
  return readReceipt(lookup, tx, fetchImpl, signal, expected);
}

export async function recoverReceipt(hash, { expectedPayment, fetchImpl = fetch, signal } = {}) {
  const tx = normalizeTxHash(hash);
  if (!tx) throw new Error('Invalid transaction hash');
  const expected = normalizeExpectedPayment(expectedPayment);
  const existing = await lookupReceipt(tx, { expectedPayment: expected, fetchImpl, signal });
  if (existing.status !== 'not-found') return existing;

  // Recover the receipt for this transaction without resending the payment authorization.
  const recovery = await requestPointcast(fetchImpl, RECEIPT_ENDPOINT + '/' + tx, signal, { method: 'POST' });
  if (recovery.status === 404) return { status: 'not-found' };
  if (recovery.status === 202) {
    const pending = await readJson(recovery);
    if (pending?.ok !== false || pending.settlement !== 'pending' || pending.transaction !== tx) {
      throw new Error('Unexpected PointCast recovery state');
    }
    const retryAfter = recovery.headers.get('Retry-After') ?? '';
    const seconds = /^[1-9]\d?$/.test(retryAfter) ? Math.min(Number(retryAfter), 60) : 15;
    return { status: 'pending', tx, retryAfter: seconds };
  }
  if (recovery.status !== 200) throw new Error('PointCast receipt recovery unavailable');
  return readReceipt(recovery, tx, fetchImpl, signal, expected);
}

function paymentTerms(paymentSignature, quote, payer, now) {
  const envelope = decodeHeader(paymentSignature);
  const permit = envelope?.payload?.permit2Authorization;
  const payTo = address(quote?.accepted?.payTo);
  const signature = envelope?.payload?.signature;
  if (!payer || !payTo || envelope?.x402Version !== 2 || envelope.resource?.url !== RECEIPT_ENDPOINT
    || quote.resource?.url !== RECEIPT_ENDPOINT || quote.accepted.scheme !== 'exact' || quote.accepted.network !== NETWORK
    || address(quote.accepted.asset) !== USDC || !usdcAmount(quote.accepted.amount)
    || JSON.stringify(envelope.accepted) !== JSON.stringify(quote.accepted)
    || JSON.stringify(envelope.resource) !== JSON.stringify(quote.resource)
    || JSON.stringify(envelope.extensions) !== JSON.stringify(quote.extensions)
    || typeof signature !== 'string' || !/^0x[0-9a-f]{128}(00|01|1b|1c)$/i.test(signature)
    || address(permit?.from) !== payer || address(permit.spender) !== SPENDER
    || address(permit.permitted?.token) !== USDC || permit.permitted.amount !== quote.accepted.amount
    || address(permit.witness?.to) !== payTo || permit.witness.extra !== '0x') {
    throw new PaymentPreflightError('payment-terms-mismatch');
  }
  const deadline = typeof permit.deadline === 'string' && /^\d+$/.test(permit.deadline) ? Number(permit.deadline) : NaN;
  if (!Number.isSafeInteger(deadline) || !Number.isSafeInteger(quote.expiresAt)
    || deadline > Math.floor(quote.expiresAt / 1000) || deadline <= Math.floor(now() / 1000) + MIN_SETTLEMENT_SECONDS) {
    throw new PaymentPreflightError('payment-window-too-short');
  }
  return { payer, payTo, amountUnits: quote.accepted.amount };
}

function responseHash(response, expected) {
  if (response?.network !== NETWORK || address(response.payer) !== expected.payer
    || (response.amount !== undefined && response.amount !== expected.amountUnits)) return null;
  const tx = normalizeTxHash(response.transaction);
  return tx && (response.txHash === undefined || normalizeTxHash(response.txHash) === tx) ? tx : null;
}

function pendingHash(result, expected) {
  const observation = result?.settlementObservation;
  const tx = responseHash(result, expected);
  if (result?.settlement !== 'pending' || observation?.schema !== OBSERVATION_SCHEMA || observation.outcome !== 'pending'
    || observation.errorReason !== 'settlement_pending' || observation.amount !== expected.amountUnits) return null;
  return tx === responseHash(observation, expected) ? tx : null;
}

export async function submitPayment({ paymentSignature, quote, payer, fetchImpl = fetch, signal, now = Date.now }) {
  if (signal?.aborted) throw new PaymentPreflightError('purchase-cancelled');
  const expected = paymentTerms(paymentSignature, quote, address(payer), now);
  let tx = null;
  try {
    const response = await requestPointcast(fetchImpl, RECEIPT_ENDPOINT, signal, {
      headers: { 'Payment-Signature': paymentSignature },
    });
    const paymentResponse = decodeHeader(response.headers.get('Payment-Response'));
    const headerTx = responseHash(paymentResponse, expected);
    tx = headerTx;
    const result = await readJson(response);

    if (response.status === 200) {
      if (!headerTx || paymentResponse.success !== true || paymentResponse.receipt_id !== result?.id) {
        return { status: 'unknown', tx };
      }
      const receipt = await verifyReceipt(result, tx, fetchImpl, signal, expected);
      return receipt.status === 'verified' ? receipt : { status: 'unknown', tx };
    }

    const bodyTx = responseHash(result, expected);
    tx = headerTx && bodyTx && headerTx !== bodyTx ? null : headerTx ?? bodyTx;
    if (response.status === 202 && tx && pendingHash(result, expected) === tx) return { status: 'pending', tx };
    if ((response.status === 402 || response.status === 503) && result?.settlement === 'not-submitted'
      && !response.headers.has('Payment-Response') && !response.headers.has('X-Payment-Response')
      && result.transaction === undefined && result.settlementObservation === undefined) {
      return { status: 'not-submitted' };
    }
  } catch {
    // A transport or verification failure can occur after the request was accepted.
  }
  return { status: 'unknown', tx };
}
