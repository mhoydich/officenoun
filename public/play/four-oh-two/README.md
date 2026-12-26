# exact change

A CC0, original sunny resource counter. Ten whole office Nouns, six cumulative checks, no score or timer. The lovely idea: two trays make a request/response exchange tangible. Return a flawed authorization with a reason; the same visitor corrects it. Every completed exchange has inspectable base64 and decoded JSON.

Serve `public/` directly; open `/play/four-oh-two/`. No build, runtime dependencies, storage, analytics, third-party assets, payment requests or signing. Local static files and fonts load normally. All addresses, signatures, nonces and transaction references are intentionally invalid bracketed fixtures. No cryptographic verification happens here. The frozen clock avoids turning a reading lesson into a race.

## Protocol scope

Uses x402 v2 envelopes and the exact EVM EIP-3009 authorization shape. Network is CAIP-2 `eip155:84532` (Base Sepolia); the wrong-network fixture uses `eip155:8453` (Base). Amounts are decimal strings in atomic token units. `accepts` lists offers; `accepted` selects one. The signature payload is an authorization, not evidence of settlement. The final `PAYMENT-RESPONSE` is a settlement envelope; the requested resource is the separate body.

The checker is deliberately a fixture comparator, not production payment validation. A real service also verifies signatures, supported asset/domain, balances, nonce use and settlement on chain, often via a facilitator. A signature being present is insufficient. Replay identity illustrates chain + token + sender + nonce; the local ledger is not authoritative chain state. The timeout is offered as a duration; authorization validity uses absolute unix seconds.

Read the existing `/loom/x402/` implementation before building. Its real desk uses Etherlink / Permit2, and its PointCast signed receipt is a separate application resource. It is left untouched. The ending links there and identifies this distinction.

References checked while building:
- https://github.com/coinbase/x402/blob/main/specs/x402-specification-v2.md
- https://github.com/coinbase/x402/blob/main/specs/schemes/exact/scheme_exact_evm.md

## Validation

`node --test test/four-oh-two.test.mjs` covers every pure exported function, all six faults and corrections, a full shift with replay state, exact comparisons, time boundaries, malformed data, replay-key scope, fixture isolation and Unicode base64 round trips. `npm test` runs the repository suite.

Keyboard: native buttons and disclosure controls; focus follows each step. Phone type is at least 14px. Entire Noun canvases are represented by uncropped generated SVG images using `office-noun.js` and `office-traits.js`, days 21–30. Motion is a single arrival transition disabled for reduced motion.

Review results: the DOM-level interaction test completes all ten visits, rejects wrong decisions without advancing, repairs all six faults, decodes all three emitted headers, and resets the ledger for a new day. The critic pass replaced vague return labels with explicit reasons and added rule-specific explanations. A real Chromium visual/keyboard check was attempted but blocked by macOS MachPortRendezvous permissions, including an escalated retry. Phone and desktop visual layout, real browser focus behavior and screen reader output therefore remain unverified. No live payment checks are appropriate for these fixtures.
