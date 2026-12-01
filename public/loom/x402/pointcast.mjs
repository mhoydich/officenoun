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
const MAX_QUOTE_LENGTH = 16_384;
const MAX_RECEIPT_BYTES = 131_072;
const MAX_UINT256 = 2n ** 256n - 1n;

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

function decodeQuote(encoded) {
  if (!encoded || encoded.length > MAX_QUOTE_LENGTH || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) {
    throw new Error('Missing or invalid Payment-Required header');
  }
  try {
    const bytes = Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    throw new Error('Invalid Payment-Required header');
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

export async function getLiveQuote({ fetchImpl = fetch, signal } = {}) {
  const response = await requestPointcast(fetchImpl, RECEIPT_ENDPOINT, signal);
  if (response.status !== 402) throw new Error('PointCast quote unavailable');

  const encoded = response.headers.get('Payment-Required');
  const quote = decodeQuote(encoded);
  if (!record(quote) || quote.x402Version !== 2 || quote.resource?.url !== RECEIPT_ENDPOINT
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
  if (!amount || !address(terms.payTo) || !Number.isSafeInteger(terms.maxTimeoutSeconds)
    || terms.maxTimeoutSeconds <= 0) {
    throw new Error('Invalid PointCast quote terms');
  }

  return {
    amount, amountUnits: terms.amount, network: NETWORK, asset: terms.asset,
    payTo: terms.payTo, timeout: terms.maxTimeoutSeconds, profile: PROFILE, encoded,
  };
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

export async function lookupReceipt(hash, { fetchImpl = fetch, signal } = {}) {
  const tx = normalizeTxHash(hash);
  if (!tx) throw new Error('Invalid transaction hash');

  const lookup = await requestPointcast(fetchImpl, RECEIPT_ENDPOINT + '/' + tx, signal);
  if (lookup.status === 404) return { status: 'not-found' };
  if (!lookup.ok) throw new Error('PointCast receipt lookup unavailable');
  const result = await readJson(lookup);
  const receipt = result?.receipt;
  const id = 'x402-' + tx.slice(2, 14);
  if (result?.ok !== true || !record(receipt) || receipt.id !== id || receipt.type !== 'RECEIPT'
    || receipt.spend?.status !== 'settled' || receipt.spend?.payee_agent_id !== TREASURY) {
    throw new Error('Unexpected PointCast receipt');
  }
  const schema = receipt.receipt_schema ?? LEGACY_SCHEMA;
  if (schema !== RECEIPT_SCHEMA && schema !== LEGACY_SCHEMA) throw new Error('Unsupported PointCast receipt schema');

  const terms = settlementTerms(receipt.settlement, tx);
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
  const mode = ['test', 'live'].includes(receipt.spend.mode) ? receipt.spend.mode : null;
  return { status: 'verified', id, tx, ...signed, network: NETWORK, mode };
}
