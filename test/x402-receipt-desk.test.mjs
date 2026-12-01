import assert from 'node:assert/strict';
import test from 'node:test';
import { getLiveQuote, lookupReceipt, normalizeTxHash, quoteCommand, RECEIPT_ENDPOINT } from '../public/loom/x402/pointcast.mjs';

const origin = 'https://pointcast.xyz';
const verifyEndpoint = origin + '/api/x402/verify';
const tx = '0x' + 'ab'.repeat(32);
const id = 'x402-' + tx.slice(2, 14);
const payer = '0x' + '35'.repeat(20);
const payTo = '0x48e8479b4906d45fbe702a18ac2454f800238b37';
const asset = '0x796Ea11Fa2dD751eD01b53C372fFDB4AAa8F00F9';
const network = 'eip155:42793';
const profile = 'pointcast.bubbletez-permit2-exact/v1';
const treasury = 'pointcast-treasury-x402';

function quoteFixture() {
  return {
    x402Version: 2,
    resource: { url: RECEIPT_ENDPOINT, description: 'PointCast receipt', mimeType: 'application/json' },
    accepts: [{
      scheme: 'exact', network, asset, payTo, amount: '10000', maxTimeoutSeconds: 60,
      extra: { name: 'USDC', version: '2', assetTransferMethod: 'permit2', paymentFlow: 'upfront' },
    }],
    extensions: {
      'pointcast.payment-profile': {
        info: {
          profile, status: 'facilitator-specific', facilitator: 'https://exp-faci.bubbletez.com',
          permit2: '0x000000000022D473030F116dDEE9F6B43aC78BA3',
          spender: '0xB6FD384A0626BfeF85f3dBaf5223Dd964684B09E',
          witnessType: 'Witness(address to,uint256 validAfter,bytes extra)',
          canonicalCurrentX402Permit2Compatible: false,
        },
      },
    },
  };
}

function quoteResponse(quote) {
  const encoded = Buffer.from(JSON.stringify(quote)).toString('base64');
  return [new Response(null, { status: 402, headers: { 'Payment-Required': encoded } }), encoded];
}

function receiptFixture() {
  return {
    id, type: 'RECEIPT', receipt_schema: 'pointcast.x402-receipt/v2',
    spend: { status: 'settled', payee_agent_id: treasury },
    settlement: {
      rail: 'x402', x402_version: 2, scheme: 'exact', network, chain_id: 42793,
      asset, asset_symbol: 'USDC', amount_units: '10000', payer, pay_to: payTo, tx,
    },
    receipt_signature: { kid: treasury, alg: 'EdDSA', crv: 'Ed25519', key_type: 'OKP', value: 'test-signature' },
    receipt_payload: 'retained fixture payload',
  };
}

function proofFixture(receipt = receiptFixture()) {
  return {
    valid: true, reason: 'signature valid', receipt_id: receipt.id,
    signer: { agent_id: treasury, recognized: true, algorithm: 'EdDSA' },
    settled: { ...receipt.settlement }, contract: { schema: receipt.receipt_schema },
  };
}

function transport(...responses) {
  const calls = [];
  return {
    calls,
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      assert.ok(responses.length, 'unexpected network request');
      return responses.shift();
    },
  };
}

test('live quote shape uses an unsigned credential-free GET and preserves exact wire terms', async () => {
  const wire = quoteFixture();
  const [response, encoded] = quoteResponse(wire);
  const client = transport(response);
  const signal = new AbortController().signal;
  const quotedAt = Date.UTC(2026, 11, 1);
  const quote = await getLiveQuote({ fetchImpl: client.fetchImpl, signal, now: () => quotedAt });
  assert.deepEqual(quote, {
    amount: '0.01', amountUnits: '10000', network, asset, payTo, timeout: 60, profile, encoded,
    accepted: wire.accepts[0], resource: wire.resource, extensions: wire.extensions,
    quotedAt, expiresAt: quotedAt + 60_000,
  });
  assert.ok(Object.isFrozen(quote) && Object.isFrozen(quote.accepted.extra));
  assert.deepEqual(client.calls, [{
    url: RECEIPT_ENDPOINT,
    options: { method: 'GET', credentials: 'omit', redirect: 'error', cache: 'no-store', signal },
  }]);
  assert.equal(quoteCommand, "curl -i 'https://pointcast.xyz/api/x402/receipt'");
});

test('quote formats precise decimals and finds just one supported offer', async () => {
  const sample = quoteFixture();
  sample.accepts[0].amount = '9007199254740993123456';
  sample.accepts.unshift({ ...sample.accepts[0], network: 'eip155:1' });
  const [response] = quoteResponse(sample);
  const client = transport(response);
  assert.equal((await getLiveQuote(client)).amount, '9007199254740993.123456');
});

test('quote rejects unsupported versions, endpoints, tokens, or ambiguous or malformed terms', async (t) => {
  const cases = {
    'version 1': (quote) => { quote.x402Version = 1; },
    'another resource': (quote) => { quote.resource.url = 'https://evil.example/api/x402/receipt'; },
    'unexpected resource query': (quote) => { quote.resource.url += '?list=1'; },
    'wrong scheme': (quote) => { quote.accepts[0].scheme = 'upto'; },
    'wrong network': (quote) => { quote.accepts[0].network = 'eip155:1'; },
    'unknown asset': (quote) => { quote.accepts[0].asset = payer; },
    'non-Permit2 method': (quote) => { quote.accepts[0].extra.assetTransferMethod = 'payment-channel'; },
    'wrong payment flow': (quote) => { quote.accepts[0].extra.paymentFlow = 'deferred'; },
    'wrong spender': (quote) => { quote.extensions['pointcast.payment-profile'].info.spender = payer; },
    'unknown profile': (quote) => { quote.extensions['pointcast.payment-profile'].info.profile = 'generic'; },
    'duplicate offer': (quote) => { quote.accepts.push({ ...quote.accepts[0] }); },
    'zero timeout': (quote) => { quote.accepts[0].maxTimeoutSeconds = 0; },
    'bad address': (quote) => { quote.accepts[0].payTo = 'https://example.org'; },
    'scientific notation': (quote) => { quote.accepts[0].amount = '1e5'; },
    'integer overflow': (quote) => { quote.accepts[0].amount = (2n ** 256n).toString(); },
  };
  for (const [name, mutate] of Object.entries(cases)) {
    await t.test(name, async () => {
      const quote = quoteFixture();
      mutate(quote);
      const [response] = quoteResponse(quote);
      await assert.rejects(getLiveQuote(transport(response)), /quote/i);
    });
  }
});

test('quote requires the expected 402 challenge, valid bounded Base64, and no redirect', async () => {
  await assert.rejects(getLiveQuote(transport(new Response(null, { status: 503 }))), /quote unavailable/);
  for (const encoded of ['', 'invalid!', 'A'.repeat(16_385)]) {
    const response = new Response(null, { status: 402, headers: { 'Payment-Required': encoded } });
    await assert.rejects(getLiveQuote(transport(response)), /Payment-Required/);
  }
  const [redirected] = quoteResponse(quoteFixture());
  Object.defineProperty(redirected, 'redirected', { value: true });
  await assert.rejects(getLiveQuote(transport(redirected)), /response URL/);
});

test('transaction normalization does not turn URLs or arbitrary input into request paths', () => {
  assert.equal(normalizeTxHash(' ' + tx.toUpperCase() + ' '), tx);
  for (const value of [undefined, 123, tx + '/', 'https://example.org/' + tx, '0x123', '0x' + 'g'.repeat(64)]) {
    assert.equal(normalizeTxHash(value), null);
  }
});

test('receipt lookup verifies only the returned public receipt at fixed PointCast endpoints', async () => {
  const receipt = receiptFixture();
  const client = transport(Response.json({ ok: true, receipt }), Response.json(proofFixture(receipt)));
  const signal = new AbortController().signal;
  assert.deepEqual(await lookupReceipt(tx.toUpperCase(), { fetchImpl: client.fetchImpl, signal }), {
    status: 'verified', id, tx, payer, payTo, amount: '0.01', amountUnits: '10000', network, mode: null,
  });
  assert.deepEqual(client.calls, [
    { url: RECEIPT_ENDPOINT + '/' + tx, options: { method: 'GET', credentials: 'omit', redirect: 'error', cache: 'no-store', signal } },
    { url: verifyEndpoint, options: { method: 'POST', credentials: 'omit', redirect: 'error', cache: 'no-store', signal,
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ receipt }) } },
  ]);
});

test('a verified test receipt preserves the signed mode for display', async () => {
  const receipt = receiptFixture();
  receipt.spend.mode = 'test';
  const client = transport(Response.json({ ok: true, receipt }), Response.json(proofFixture(receipt)));
  assert.equal((await lookupReceipt(tx, client)).mode, 'test');
});

test('receipt not found and signature rejected have separate nonverified states', async () => {
  const miss = transport(new Response(null, { status: 404 }));
  assert.deepEqual(await lookupReceipt(tx, miss), { status: 'not-found' });
  assert.equal(miss.calls.length, 1);
  const rejection = transport(Response.json({ ok: true, receipt: receiptFixture() }),
    Response.json({ valid: false, reason: 'signature does not validate' }, { status: 422 }));
  assert.deepEqual(await lookupReceipt(tx, rejection), { status: 'unverified' });
  assert.equal(rejection.calls.length, 2);
});

test('receipt lookup refuses a different transaction, token, or chain before verification', async (t) => {
  for (const [field, value] of [
    ['tx', '0x' + 'de'.repeat(32)], ['asset', payer], ['network', 'eip155:1'], ['chain_id', 1],
  ]) {
    await t.test(field, async () => {
      const receipt = receiptFixture();
      receipt.settlement[field] = value;
      const client = transport(Response.json({ ok: true, receipt }));
      await assert.rejects(lookupReceipt(tx, client), /receipt settlement/);
      assert.equal(client.calls.length, 1);
    });
  }
});

test('a successful verifier response still needs matching receipt id, signer and signed terms', async (t) => {
  const cases = {
    'bad id': (proof) => { proof.receipt_id = 'another-id'; },
    'unknown signer': (proof) => { proof.signer.agent_id = 'another-treasury'; },
    'unrecognized signer': (proof) => { proof.signer.recognized = false; },
    'unsupported algorithm': (proof) => { proof.signer.algorithm = 'other'; },
    'different receipt schema': (proof) => { proof.contract.schema = 'pointcast.agent-payments/v1'; },
    'changed transaction': (proof) => { proof.settled.tx = '0x' + 'cd'.repeat(32); },
    'changed amount': (proof) => { proof.settled.amount_units = '10001'; },
    'changed payer': (proof) => { proof.settled.payer = payTo; },
    'changed payee': (proof) => { proof.settled.pay_to = payer; },
  };
  for (const [name, mutate] of Object.entries(cases)) {
    await t.test(name, async () => {
      const proof = proofFixture();
      mutate(proof);
      const client = transport(Response.json({ ok: true, receipt: receiptFixture() }), Response.json(proof));
      await assert.rejects(lookupReceipt(tx, client), /verification|receipt settlement/);
    });
  }
});

test('lookup preserves unavailable and corrupt data as errors independent of not found or unverified', async () => {
  const empty = transport();
  await assert.rejects(lookupReceipt(tx + '/evil', empty), /Invalid transaction hash/);
  assert.equal(empty.calls.length, 0);
  await assert.rejects(lookupReceipt(tx, transport(new Response(null, { status: 503 }))), /lookup unavailable/);
  await assert.rejects(lookupReceipt(tx, transport(new Response('{'))), /Invalid PointCast receipt data/);
  await assert.rejects(lookupReceipt(tx, transport(new Response('x'.repeat(131_073)))), /Invalid PointCast receipt data/);
  const validLookup = () => Response.json({ ok: true, receipt: receiptFixture() });
  await assert.rejects(lookupReceipt(tx, transport(validLookup(), new Response(null, { status: 503 }))), /verification unavailable/);
  await assert.rejects(lookupReceipt(tx, transport(validLookup(), Response.json(proofFixture(), { status: 422 }))), /verification/);
});
