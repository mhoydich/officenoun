# Town Passport and presence

Office Noun has a [visitor desk](https://officenoun.xyz/kit/passport/) and [an open office](https://officenoun.xyz/open/). The published version runs in the browser. Its [public manifest](https://officenoun.xyz/kit/passport/town.json) describes local badges and an opt-in room. It declares no redirect URLs and accepts no identity providers. This branch also contains experiments for operators. They are separate from the public desk.

## Help a visitor

- Offer a job from [the list](https://officenoun.xyz/open/desk.json), for example [writing](https://officenoun.xyz/open/#desk=writing). Use one percent-encoded job with no name or free text. The person chooses when to sit and what to put on the public board.
- A four-note knock remembers a job on that browser. It cannot open a badge. Sound starts off.
- A saved badge is an Ed25519 key with a public `did:key` identifier. Names can repeat. The office and visitor desk share local records on the same origin. Other people using the browser profile can use saved badges.
- To move a badge, save a **private picture** and keep the original PNG and passphrase separately. The picture itself is visible. The embedded key is encrypted using PBKDF2-SHA256 and AES-GCM. A screenshot or image service can strip it. At [restore](https://officenoun.xyz/kit/passport/#restore), check the name and public ID before choosing **use this badge**. History and handles stay on the original device. The ordinary souvenir contains no key. Removal clears the badge from other open office tabs in this browser. It cannot revoke shared invitations, public posts or earlier downloads. A person with the file and passphrase can still restore a badge.
- Earlier office passkeys can still be read. New enrollment is disabled. The desk has no server copy to recover a lost badge or passphrase.
- An invitation shares the host's public ID and name, with an optional job. Anyone with the link can accept during its two-minute lifetime. A guest verifies the invitation and countersigns locally with their own badge. Neither signature grants access or reserves a seat. No acknowledgement or public message is sent.
- **Look in** connects to `wss://pointcast.xyz/api/room` for `/officenoun/floor` with a temporary ID and random Noun. The desk does not send the badge, job or name to this room. The page disconnects when hidden. No town-wide count is substituted if the room is unavailable.

The published static build also exposes the manifest as `/town.json` for hosts that omit dot directories. A directory entry, public link, social handle or connected wallet address provides no login authority.

## Operator experiments on this branch

These modules illustrate possible integrations. No production identity issuer, mail receiver or authenticated room is supplied. The [example client metadata](./town-client.example.json) is a test fixture. Its domains and endpoints are illustrative. Keep it out of the public build.

### Cross-site sign-in

1. A relying site would configure `TOWN_ALLOWED_ISSUERS` with exact HTTPS origins. Missing settings or a wildcard alone trust nobody. The issuer separately needs explicit `trustedOrigins` for clients. The draft uses the client's `/.well-known/town.json` URL and an exact same-origin registered callback. Never substitute the static discovery fallback for this registration.
2. The handlers under `functions/auth/` demonstrate a first-party transaction cookie, state, nonce and S256 PKCE. The callback re-discovers the issuer's endpoints and checks the Ed25519 signature, issuer, audience, nonce and expiration before setting a first-party session cookie. The session handler verifies the token again. Network fixtures exercise the exchange and key rotation.
3. The helpers in `functions/_lib/town-issuer.js` require an operator to supply authentication, protected signing keys, rate limits, one-time authorization codes and expiry enforcement. The email code and link helpers compare values only. They do not send mail, limit attempts or prevent reuse. The FedCM configuration example does not provide a working identity provider.
4. A separate public-post checker can look for a badge link in a post or profile. Personal domains must be listed by hostname in `TOWN_PROOF_SITES`. A matching public link never starts a session.

### Room credentials

The optional verifier takes a fresh server challenge. A badge signs four newline-separated fields in UTF-8, in order, `town presence 1`, the site, the room and the nonce. A federated token must match the site's audience and challenge and come from an explicitly allowed issuer. A real hub must scope challenges to the connection and room, consume them once and expire them. Never put a credential in a WebSocket URL. The public desk uses the anonymous room instead.

### Incoming mail receipt

This is separate from the four-note shortcut. The preview route returns 503 until a trusted delivery verifier, transactional store, destination address and cookie secret are supplied.

- `TOWN_INBOUND_VERIFIER.verify(delivery)` must authenticate the delivery and supply the verified mailbox, protected subject and actual recipient. Raw message headers are insufficient.
- `TOWN_KNOCK_STORE` supplies `begin`, `unlock`, `status` and `take`. It must enforce expiry, transition a pending request only once and atomically consume each unlocked result. A separate read followed by a delete cannot provide that guarantee.
- `TOWN_DOOR_EMAIL` is the expected recipient. `TOWN_COOKIE_SECRET` must be a private random secret of at least 32 characters. Never commit it.
- A same-origin HTTPS POST to `/auth/knock` prepares a mail draft and a ten-minute host-only cookie. GET only reports readiness. A same-origin POST to `/auth/knock?action=claim` can consume a receipt once. This returns the mailbox to the requesting browser and creates no session. No email is sent by these handlers.

## Checks

Run `node --test test/town-*.test.mjs test/desk-passport.test.mjs test/open-badge.test.mjs` with Node 22 or later. Tests use generated keys, isolated storage and simulated peers. They do not prove delivery to a real mailbox or sign-in at a sister site.
