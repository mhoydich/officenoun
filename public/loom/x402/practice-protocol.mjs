import { RECEIPT_ENDPOINT } from './pointcast.mjs';

const SAMPLE_ENDPOINT = 'https://example.invalid/api/x402/receipt';
const SAMPLE_TERMS = {
  scheme: 'exact',
  network: 'eip155:42793',
  asset: '[sample USDC contract]',
  payTo: '[sample recipient]',
  amount: '10000',
  maxTimeoutSeconds: 60,
  extra: { assetTransferMethod: 'permit2', paymentFlow: 'upfront' },
};
const SAMPLE_APPROVAL = {
  x402Version: 2,
  resource: { url: SAMPLE_ENDPOINT },
  accepted: { scheme: 'exact', network: SAMPLE_TERMS.network, amount: SAMPLE_TERMS.amount },
  payload: {
    signature: '[omitted in practice]',
    permit2Authorization: {
      from: '[sample wallet]',
      permitted: { token: SAMPLE_TERMS.asset, amount: SAMPLE_TERMS.amount },
      spender: '[sample Permit2 spender]',
      nonce: null,
      deadline: null,
      witness: { to: SAMPLE_TERMS.payTo, validAfter: null, extra: null },
    },
  },
};
const SAMPLE_RECEIPT = {
  id: 'practice-receipt',
  type: 'RECEIPT',
  mode: 'practice',
  settlement: {
    network: SAMPLE_TERMS.network, asset_symbol: 'USDC', amount_units: SAMPLE_TERMS.amount, tx: null,
  },
  receipt_signature: null,
};

/** The optional quote is the validated result of getLiveQuote captured when practice begins. */
export function practiceExchange(step, quote) {
  if (step === 1) {
    const live = quote?.resource?.url === RECEIPT_ENDPOINT && quote.accepted?.scheme === 'exact'
      && typeof quote.encoded === 'string' && quote.encoded.length <= 16_384
      && /^[A-Za-z0-9+/]+={0,2}$/.test(quote.encoded);
    const terms = live ? {
      scheme: quote.accepted.scheme,
      network: quote.network,
      asset: quote.asset,
      payTo: quote.payTo,
      amount: quote.amountUnits,
      maxTimeoutSeconds: quote.timeout,
      extra: { assetTransferMethod: 'permit2', paymentFlow: 'upfront' },
    } : SAMPLE_TERMS;
    const decoded = {
      x402Version: 2,
      resource: { url: live ? RECEIPT_ENDPOINT : SAMPLE_ENDPOINT },
      accepts: [terms],
    };
    return {
      title: live ? 'Inspect the live quote' : 'Inspect a sample quote',
      caption: live
        ? 'PointCast returned this header to an unsigned request. The excerpt shows the selected payment terms.'
        : 'This sample shows the terms an agent reads from a Payment-Required header.',
      code: [
        'HTTP 402 Payment Required',
        'Payment-Required: ' + (live ? quote.encoded : '[sample header]'),
        '',
        live ? 'Decoded excerpt' : 'Sample decoded terms',
        JSON.stringify(decoded, null, 2),
      ].join('\n'),
    };
  }

  if (step === 2) return {
    title: 'Inspect a practice approval',
    caption: 'This sample shows what an agent sends after approving 0.01 USDC. Practice creates no signature.',
    code: [
      'Practice request', 'GET ' + SAMPLE_ENDPOINT, 'Payment-Signature: [omitted in practice]',
      '', 'Sample decoded excerpt', JSON.stringify(SAMPLE_APPROVAL, null, 2),
    ].join('\n'),
  };

  if (step === 3) return {
    title: 'Inspect a practice receipt',
    caption: 'A live receipt identifies the settlement transaction and includes a PointCast signature. Here both fields are empty.',
    code: [
      'Practice response', 'HTTP 200 OK', 'Payment-Response: [omitted in practice]',
      'Content-Type: application/json', '', JSON.stringify(SAMPLE_RECEIPT, null, 2),
    ].join('\n'),
  };

  return null;
}
