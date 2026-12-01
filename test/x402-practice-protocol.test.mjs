import assert from 'node:assert/strict';
import test from 'node:test';
import { getLiveQuote, RECEIPT_ENDPOINT } from '../public/loom/x402/pointcast.mjs';
import { practiceExchange } from '../public/loom/x402/practice-protocol.mjs';

const network = 'eip155:42793';
const asset = '0x796Ea11Fa2dD751eD01b53C372fFDB4AAa8F00F9';
const payTo = '0x48e8479b4906d45fbe702a18ac2454f800238b37';
const requestTerms = {
  scheme: 'exact', network, asset, payTo, amount: '12500', maxTimeoutSeconds: 60,
  extra: { assetTransferMethod: 'permit2', paymentFlow: 'upfront' },
};

function decodedExcerpt(exchange) {
  return JSON.parse(exchange.code.slice(exchange.code.indexOf('\n{') + 1));
}

test('the practice transcript preserves the exact unpaid quote header and displays readable terms', async (t) => {
  const wire = {
    x402Version: 2,
    resource: { url: RECEIPT_ENDPOINT, description: 'PointCast receipt' },
    accepts: [requestTerms],
    extensions: {
      'pointcast.payment-profile': {
        info: {
          profile: 'pointcast.bubbletez-permit2-exact/v1',
          status: 'facilitator-specific',
          canonicalCurrentX402Permit2Compatible: false,
          permit2: '0x000000000022D473030F116dDEE9F6B43aC78BA3',
          spender: '0xB6FD384A0626BfeF85f3dBaf5223Dd964684B09E',
          witnessType: 'Witness(address to,uint256 validAfter,bytes extra)',
        },
      },
    },
  };
  const header = Buffer.from(JSON.stringify(wire, null, 4)).toString('base64');
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, {
    status: 402, headers: { 'Payment-Required': header },
  }));
  const quote = await getLiveQuote();
  const exchange = practiceExchange(1, quote);
  assert.equal(exchange.title, 'Inspect the live quote');
  assert.equal(exchange.code.split('\n')[1], 'Payment-Required: ' + header);
  assert.deepEqual(decodedExcerpt(exchange), {
    x402Version: 2, resource: { url: RECEIPT_ENDPOINT }, accepts: [requestTerms],
  });

  practiceExchange(2, quote);
  practiceExchange(3, quote);
  assert.equal(fetch.mock.callCount(), 1);
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.equal(url, RECEIPT_ENDPOINT);
  assert.equal(options.method, 'GET');
  assert.equal(options.credentials, 'omit');
  assert.equal(options.headers, undefined);
});

test('the sample quote is inspectable with no quote available, and hidden before starting', () => {
  assert.equal(practiceExchange(0), null);
  const example = practiceExchange(1);
  assert.equal(example.title, 'Inspect a sample quote');
  assert.match(example.code, /^HTTP 402 Payment Required\nPayment-Required: \[sample header\]/);
  const decoded = decodedExcerpt(example);
  assert.equal(decoded.resource.url, 'https://example.invalid/api/x402/receipt');
  assert.equal(decoded.accepts[0].amount, '10000');
  assert.equal(decoded.accepts[0].network, network);
  assert.deepEqual(practiceExchange(1, {
    resource: { url: RECEIPT_ENDPOINT }, accepted: { scheme: 'exact' },
    encoded: 'aGVhZGVy\r\nPayment-Signature: injected',
  }), example);
});

test('the approval and receipt transcripts only contain fixed practice values', () => {
  const planted = {
    signature: '0x' + 'ab'.repeat(64) + '1b',
    transaction: '0x' + 'cd'.repeat(32),
    encoded: 'c2Vuc2l0aXZl',
    payTo,
  };
  const approval = practiceExchange(2, planted);
  const receipt = practiceExchange(3, planted);
  assert.deepEqual(approval, practiceExchange(2));
  assert.deepEqual(receipt, practiceExchange(3));
  assert.match(approval.code, /^Practice request[\s\S]+Payment-Signature: \[omitted in practice\]/);
  const authorization = decodedExcerpt(approval).payload;
  assert.equal(authorization.signature, '[omitted in practice]');
  assert.equal(authorization.permit2Authorization.nonce, null);
  assert.equal(authorization.permit2Authorization.deadline, null);
  assert.match(receipt.code, /^Practice response[\s\S]+Payment-Response: \[omitted in practice\]/);
  const json = decodedExcerpt(receipt);
  assert.equal(json.mode, 'practice');
  assert.equal(json.settlement.tx, null);
  assert.equal(json.receipt_signature, null);
  assert.doesNotMatch(approval.code + receipt.code, /0x[0-9a-f]{40,}/i);
  assert.doesNotMatch(approval.code + receipt.code, /pointcast\.xyz|c2Vuc2l0aXZl/);
});
