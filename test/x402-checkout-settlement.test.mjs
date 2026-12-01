import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { lookupReceipt, PaymentPreflightError, RECEIPT_ENDPOINT, recoverReceipt, submitPayment } from '../public/loom/x402/pointcast.mjs';

const nowMillis = Date.UTC(2026, 11, 1);
const now = () => nowMillis;
const tx = '0x' + 'a9'.repeat(32);
const otherTx = '0x' + 'bc'.repeat(32);
const payer = '0x' + 'de'.repeat(20);
const payTo = '0x48e8479b4906d45fbe702a18ac2454f800238b37';
const asset = '0x796Ea11Fa2dD751eD01b53C372fFDB4AAa8F00F9';
const spender = '0xB6FD384A0626BfeF85f3dBaf5223Dd964684B09E';
const network = 'eip155:42793';
const treasury = 'pointcast-treasury-x402';
const amountUnits = '10000';
const receiptId = 'x402-' + tx.slice(2, 14);
const schema = 'pointcast.x402-receipt/v2';
const verifyEndpoint = 'https://pointcast.xyz/api/x402/verify';
const expectedPayment = { payer, payTo, amountUnits };
const quote = {
  accepted: { scheme: 'exact', network, asset, payTo, amount: amountUnits, maxTimeoutSeconds: 60,
    extra: { assetTransferMethod: 'permit2', paymentFlow: 'upfront' } },
  resource: { url: RECEIPT_ENDPOINT },
  extensions: { 'pointcast.payment-profile': { info: { spender } } },
  quotedAt: now(), expiresAt: now() + 60_000,
};

function encode(value) {
  return Buffer.from(JSON.stringify(value)).toString('base64');
}

function envelopeFixture() {
  return {
    x402Version: 2,
    accepted: { ...quote.accepted }, resource: { ...quote.resource }, extensions: { ...quote.extensions },
    payload: {
      signature: '0x' + '85'.repeat(64) + '1c',
      permit2Authorization: {
        from: payer, permitted: { token: asset, amount: amountUnits }, spender, nonce: '123',
        deadline: String((now() + 60_000) / 1000), witness: { to: payTo, validAfter: String(now() / 1000), extra: '0x' },
      },
    },
  };
}

function binding() {
  const requestHash = createHash('sha256').update('GET\n/api/x402/receipt\n').digest('hex');
  return { request_hash: requestHash, action_result: { status: 'settled' }, resource_id: tx };
}

function receiptFixture() {
  return {
    id: receiptId, type: 'RECEIPT', receipt_schema: schema, ...binding(),
    spend: { status: 'settled', payee_agent_id: treasury, mode: 'live' },
    settlement: { rail: 'x402', x402_version: 2, scheme: 'exact', network, chain_id: 42793, asset,
      amount_units: amountUnits, payer, pay_to: payTo, tx },
    receipt_payload: 'Canonical signed fixture payload\n',
    receipt_signature: { kid: treasury, alg: 'EdDSA', value: 'mock-signature' },
  };
}

function proofFixture() {
  return {
    valid: true, receipt_id: receiptId, signer: { agent_id: treasury, recognized: true, algorithm: 'EdDSA' },
    settled: receiptFixture().settlement, contract: { schema, ...binding() },
  };
}

function settleResponse(receipt = receiptFixture(), overrides) {
  const header = { success: true, transaction: tx, txHash: tx, network, payer, receipt_id: receiptId, ...overrides };
  return Response.json(receipt, { headers: { 'Payment-Response': encode(header) } });
}

function transport(...responses) {
  const calls = [];
  return {
    calls,
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      const next = responses.shift();
      if (next instanceof Error) throw next;
      assert.ok(next, 'unexpected network request');
      return next;
    },
  };
}

function submit(client, overrides) {
  return submitPayment({ paymentSignature: encode(envelopeFixture()), quote, payer, now, ...client, ...overrides });
}

test('checkout sends the signed authorization only to the fixed resource and verifies the direct receipt', async () => {
  const receipt = receiptFixture();
  const client = transport(settleResponse(receipt), Response.json(proofFixture()));
  const signal = new AbortController().signal;
  assert.deepEqual(await submit(client, { signal }), {
    status: 'verified', tx, id: receiptId, payer, payTo, amount: '0.01', amountUnits, network, mode: 'live', receipt,
  });
  const common = { credentials: 'omit', redirect: 'error', cache: 'no-store', signal };
  assert.deepEqual(client.calls, [
    { url: RECEIPT_ENDPOINT, options: { method: 'GET', ...common,
      headers: { 'Payment-Signature': encode(envelopeFixture()) } } },
    { url: verifyEndpoint, options: { method: 'POST', ...common,
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ receipt }) } },
  ]);
});

test('changed or stale authorizations never leave the browser', async (t) => {
  for (const [name, change] of Object.entries({
    'different resource': (envelope) => { envelope.resource.url += '?list=1'; },
    'different quote amount': (envelope) => { envelope.accepted.amount = '10001'; },
    'different spender': (envelope) => { envelope.payload.permit2Authorization.spender = payer; },
    'different signed amount': (envelope) => { envelope.payload.permit2Authorization.permitted.amount = '10001'; },
    'different signed recipient': (envelope) => { envelope.payload.permit2Authorization.witness.to = payer; },
    'different signer account': (envelope) => { envelope.payload.permit2Authorization.from = payTo; },
    'malformed signature': (envelope) => { envelope.payload.signature = '0x01'; },
    'expired signature': (envelope) => { envelope.payload.permit2Authorization.deadline = String(now() / 1000); },
    'exceeds quote deadline': (envelope) => { envelope.payload.permit2Authorization.deadline = String(now() / 1000 + 61); },
  })) {
    await t.test(name, async () => {
      const envelope = envelopeFixture();
      change(envelope);
      const client = transport();
      await assert.rejects(submit(client, { paymentSignature: encode(envelope) }), PaymentPreflightError);
      assert.equal(client.calls.length, 0);
    });
  }

  const cancelled = transport();
  await assert.rejects(submit(cancelled, { signal: AbortSignal.abort() }),
    { name: 'PaymentPreflightError', message: 'purchase-cancelled' });
  assert.equal(cancelled.calls.length, 0);
});

test('verified settlement needs matching signed terms and standalone request binding', async (t) => {
  for (const [name, change] of Object.entries({
    'payer': (receipt) => { receipt.settlement.payer = payTo; },
    'payee': (receipt) => { receipt.settlement.pay_to = payer; },
    'amount': (receipt) => { receipt.settlement.amount_units = '10001'; },
    'asset': (receipt) => { receipt.settlement.asset = payTo; },
    'network': (receipt) => { receipt.settlement.network = 'eip155:1'; },
    'transaction': (receipt) => { receipt.settlement.tx = otherTx; },
    'request hash': (receipt) => { receipt.request_hash = 'unrelated-request'; },
    'resource id': (receipt) => { receipt.resource_id = otherTx; },
    'action status': (receipt) => { receipt.action_result.status = 'pending'; },
    'receipt schema': (receipt) => { receipt.receipt_schema = 'pointcast.agent-payments/v1'; },
  })) {
    await t.test(name, async () => {
      const receipt = receiptFixture();
      change(receipt);
      const client = transport(settleResponse(receipt));
      assert.deepEqual(await submit(client), { status: 'unknown', tx });
      assert.equal(client.calls.length, 1);
    });
  }

  const proof = proofFixture();
  proof.contract.resource_id = otherTx;
  const mismatch = transport(settleResponse(), Response.json(proof));
  assert.deepEqual(await submit(mismatch), { status: 'unknown', tx });
  assert.equal(mismatch.calls.length, 2);

  const invalid = transport(settleResponse(), Response.json({ valid: false }, { status: 422 }));
  assert.deepEqual(await submit(invalid), { status: 'unknown', tx });
  assert.equal(invalid.calls.length, 2);

  const testReceipt = receiptFixture();
  testReceipt.spend.mode = 'test';
  const testMode = transport(settleResponse(testReceipt), Response.json(proofFixture()));
  assert.deepEqual(await submit(testMode), { status: 'unknown', tx });
  assert.equal(testMode.calls.length, 2);
});

test('an observed pending transaction is kept and remains unverified', async () => {
  const observation = { schema: 'pointcast.x402-settlement-observation/v1', outcome: 'pending', transaction: tx,
    network, payer, amount: amountUnits, errorReason: 'settlement_pending', facilitatorStatus: 200 };
  const result = { settlement: 'pending', transaction: tx, network, payer, settlementObservation: observation };
  const response = Response.json(result, { status: 202 });
  const client = transport(response);
  assert.deepEqual(await submit(client), { status: 'pending', tx });
  assert.equal(client.calls.length, 1);

  const conflicts = transport(Response.json(result, { status: 202,
    headers: { 'Payment-Response': encode({ success: false, transaction: otherTx, network, payer }) } }));
  assert.deepEqual(await submit(conflicts), { status: 'unknown', tx: null });
  assert.equal(conflicts.calls.length, 1);
});

test('only explicit nonsubmission responses can release a new payment', async () => {
  for (const status of [402, 503]) {
    const client = transport(Response.json({ settlement: 'not-submitted' }, { status }));
    assert.deepEqual(await submit(client), { status: 'not-submitted' });
    assert.equal(client.calls.length, 1);
  }

  const untrusted = [
    Response.json({ settlement: 'not-submitted' }, { status: 502 }),
    Response.json({ settlement: 'not-submitted', transaction: tx }, { status: 503 }),
    Response.json({ settlement: 'ambiguous' }, { status: 502 }),
    Response.json({ error: 'Payment Required' }, { status: 402 }),
    new Error('Request timed out'),
  ];
  for (const response of untrusted) {
    const client = transport(response);
    assert.deepEqual(await submit(client), { status: 'unknown', tx: null });
    assert.equal(client.calls.length, 1);
  }
});

test('an unexpected response or unverified receipt never retries a signed request', async () => {
  const redirected = settleResponse();
  Object.defineProperty(redirected, 'redirected', { value: true });
  const client = transport(redirected);
  assert.deepEqual(await submit(client), { status: 'unknown', tx: null });
  assert.equal(client.calls.length, 1);

  const verifiedUnavailable = transport(settleResponse(), new Error('Verifier unavailable'));
  assert.deepEqual(await submit(verifiedUnavailable), { status: 'unknown', tx });
  assert.equal(verifiedUnavailable.calls.length, 2);
});

test('retrying a receipt lookup is read-only and can recover only the original live payment', async () => {
  const receipt = receiptFixture();
  const client = transport(Response.json({ ok: true, receipt }), Response.json(proofFixture()));
  const recovered = await lookupReceipt(tx, { ...client, expectedPayment });
  assert.equal(recovered.status, 'verified');
  assert.equal(recovered.mode, 'live');
  assert.deepEqual(recovered.receipt, receipt);
  assert.equal(client.calls[0].url, RECEIPT_ENDPOINT + '/' + tx);
  assert.equal(client.calls[1].url, verifyEndpoint);
  assert.ok(client.calls.every(({ options }) => !options.headers?.['Payment-Signature']));

  const tester = transport(Response.json({ ok: true, receipt: { ...receipt, spend: { ...receipt.spend, mode: 'test' } } }),
    Response.json(proofFixture()));
  assert.deepEqual(await lookupReceipt(tx, { ...tester, expectedPayment }), { status: 'unverified' });

  const mismatch = transport(Response.json({ ok: true, receipt }));
  await assert.rejects(lookupReceipt(tx, { ...mismatch, expectedPayment: { ...expectedPayment, amountUnits: '10001' } }), /authorized payment/);
  assert.equal(mismatch.calls.length, 1);
});

test('pending recovery posts only the known transaction without payment credentials and honors the cooldown', async () => {
  const client = transport(
    Response.json({ error: 'receipt-not-found' }, { status: 404 }),
    Response.json({ ok: false, settlement: 'pending', transaction: tx }, {
      status: 202, headers: { 'Retry-After': '23' },
    }),
  );
  const signal = new AbortController().signal;
  assert.deepEqual(await recoverReceipt(tx, { expectedPayment, signal, ...client }),
    { status: 'pending', tx, retryAfter: 23 });
  const unsigned = { credentials: 'omit', redirect: 'error', cache: 'no-store', signal };
  assert.deepEqual(client.calls, [
    { url: RECEIPT_ENDPOINT + '/' + tx, options: { method: 'GET', ...unsigned } },
    { url: RECEIPT_ENDPOINT + '/' + tx, options: { method: 'POST', ...unsigned } },
  ]);
});

test('recovery verifies and returns the exact signed receipt without repeating settlement', async () => {
  const receipt = receiptFixture();
  const recoveryResponse = () => Response.json({ ok: true, receipt });
  const client = transport(new Response(null, { status: 404 }), recoveryResponse(), Response.json(proofFixture()));
  const result = await recoverReceipt(tx, { expectedPayment, ...client });
  assert.equal(result.status, 'verified');
  assert.deepEqual(result.receipt, receipt);
  assert.deepEqual(client.calls.map(({ url, options }) => [url, options.method]), [
    [RECEIPT_ENDPOINT + '/' + tx, 'GET'],
    [RECEIPT_ENDPOINT + '/' + tx, 'POST'],
    [verifyEndpoint, 'POST'],
  ]);
  assert.equal(client.calls[2].options.body, JSON.stringify({ receipt }));

  const retained = transport(recoveryResponse(), Response.json(proofFixture()));
  assert.equal((await recoverReceipt(tx, { expectedPayment, ...retained })).status, 'verified');
  assert.deepEqual(retained.calls.map(({ url }) => url), [RECEIPT_ENDPOINT + '/' + tx, verifyEndpoint]);
});

test('unknown, malformed, and mismatched recovery cannot verify or retry a payment', async (t) => {
  const unavailable = () => new Response(null, { status: 404 });
  const makePending = (transaction = tx) => Response.json(
    { ok: false, settlement: 'pending', transaction }, { status: 202 },
  );

  for (const [name, response, check] of [
    ['unrecorded', unavailable(), (result) => assert.deepEqual(result, { status: 'not-found' })],
    ['pending without a cooldown header', makePending(),
      (result) => assert.deepEqual(result, { status: 'pending', tx, retryAfter: 15 })],
    ['pending for another transaction', makePending(otherTx), /Unexpected PointCast recovery state/],
    ['backend not deployed', new Response(null, { status: 405 }), /PointCast receipt recovery unavailable/],
    ['receipt for another payer',
      Response.json({ ok: true, receipt: { ...receiptFixture(), settlement: { ...receiptFixture().settlement, payer: payTo } } }),
      /did not match the authorized payment/],
  ]) {
    await t.test(name, async () => {
      const client = transport(unavailable(), response);
      const recovery = recoverReceipt(tx, { expectedPayment, ...client });
      if (check instanceof RegExp) await assert.rejects(recovery, check);
      else check(await recovery);
      assert.equal(client.calls.length, 2);
    });
  }

  const client = transport();
  await assert.rejects(recoverReceipt(tx, client), /Invalid expected payment terms/);
  assert.equal(client.calls.length, 0);
});
