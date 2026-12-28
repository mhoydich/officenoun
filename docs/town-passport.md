# Town Passport and presence

Office Noun has a [visitor desk](https://officenoun.xyz/kit/passport/) and [an open office](https://officenoun.xyz/open/). The published version runs in the browser. Its [public manifest](https://officenoun.xyz/kit/passport/town.json) describes local badges and an opt-in room. It declares no account redirects and accepts no identity issuers. You can separately bring a one-time PointCast card. The desk checks GitHub bios in the browser. The public post checker runs on `officenoun.pages.dev`. The account routes on that host stay closed unless an operator configures them.

## Help a visitor

- Offer a job from [the list](https://officenoun.xyz/open/desk.json), for example [writing](https://officenoun.xyz/open/#desk=writing). Use one percent-encoded job with no name or free text. The person chooses when to sit and what to put on the public board.
- [Bring a PointCast card](./desk-passport.md#bring-a-pointcast-card) to suggest a desk name. A visitor can store a shortcut to one of their badges on this browser. On a shared device, leave the box unchecked.
- A four-note knock remembers a job on that browser. It cannot open a badge. Sound starts off.
- A saved badge is an Ed25519 key with a public `did:key` identifier. Names can repeat. The office and visitor desk share local records on the same origin. Other people using the browser profile can use saved badges.
- To move a badge, save a **private picture** and keep the original PNG and passphrase separately. The picture itself is visible. The embedded key is encrypted using PBKDF2-SHA256 and AES-GCM. A screenshot or image service can strip it. At [restore](https://officenoun.xyz/kit/passport/#restore), check the name and public ID before choosing **use this badge**. History and handles stay on the original device. The ordinary souvenir contains no key. Removal clears the badge from other open office tabs in this browser. It cannot revoke shared invitations, public posts or earlier downloads. A person with the file and passphrase can still restore a badge.
- Earlier office passkeys can still be read. New enrollment is disabled. The desk has no server copy to recover a lost badge or passphrase.
- An invitation shares the host's public ID and name, with an optional job. Anyone with the link can accept during its two-minute lifetime. A guest verifies the invitation and countersigns locally with their own badge. Neither signature grants access or reserves a seat. No acknowledgement or public message is sent.
- **Look in** connects to `wss://pointcast.xyz/api/room` for `/officenoun/floor` with a temporary ID and random Noun. The desk does not send the badge, job or name to this room. The page disconnects when hidden. No town-wide count is substituted if the room is unavailable.

### PointCast Connect

The [card protocol](https://pointcast.xyz/connect.json) runs only when a visitor chooses it on `https://officenoun.xyz`. Preview hosts keep the local experience. The client requests only `card` in the same tab. The job and the choice of return page stay in session storage with a random state for up to ten minutes of validity. A return must match that attempt. The page clears its query, consumes the attempt, then exchanges the single-use code directly at PointCast. The browser sends no Office Noun badge or job during the exchange. As with any URL query, the hosting provider may see the code, which PointCast limits to two minutes. PointCast records the approval.

The page checks the issuer, audience, scope and timestamps. It suggests a short name and discards the rest of the card, including any public wallet field. Only an explicit choice can add the optional shortcut, a hash of the site-specific ID on a local badge. This preference never enters a badge picture, public post, presence message or login session. An existing suggestion can only be changed by removing it first. Removing a badge also removes its shortcut. PointCast supplies no signing key and cannot recover a local badge.

The published static build also exposes the manifest as `/town.json` for hosts that omit dot directories. A directory entry, public link, social handle or connected wallet address provides no login authority.

## Show a GitHub profile on one visit

1. Open [a coding desk](https://officenoun.xyz/open/#desk=code) and sit under a name with a local badge. A guest can skip the name and work without a profile.
2. Choose **link a GitHub profile** and enter a username or profile URL. The desk makes the link locally. Put it on its own line in the public GitHub bio and save the bio.
3. Choose **check my bio** to ask GitHub for that username. The browser compares the public bio with the expected link locally. This request sends no badge ID, cookies or referrer to GitHub. Checking alone sends no desk note. If the match expires after a minute, check again.
4. Choose **show on this visit** to sign a public board note with the handle. A reload in this tab keeps the current choice. The handle stays out of the saved badge and its private backup.
5. **Hide from my desk** sends a new note without the handle. If the board cannot confirm the change, retry it. Leaving ends the visit. Earlier notes remain public, and only the GitHub account owner can remove the bio link.

Other visitors choose **check … with GitHub** to see a matching profile. Simply viewing the board makes no request to GitHub. A random line identifies each new signed desk move so two identical moves in a minute can both count. The board counts a repeated signature once. Links can disappear when a bio changes or a lookup fails. The browser remembers a match in memory for a minute.

[Phone walkthrough](./town-passport/github-phone.png) · [Desktop confirmation](./town-passport/github-desktop.png). Both use simulated GitHub data.

## Optional server integrations

The [example client metadata](./town-client.example.json) is a test fixture. Its domains and endpoints are illustrative. Keep it out of the public build. No production identity issuer, incoming mail receiver or authenticated room is supplied.

### Cross-site sign-in

1. Set `TOWN_CLIENT_ORIGIN` to the exact HTTPS origin serving the client and its callbacks. List trusted HTTPS issuer origins in `TOWN_ALLOWED_ISSUERS`, separated by commas. With no trusted issuer or on another host, sign-in stays unavailable. On the issuer, register the client's `/.well-known/town.json` and exact same-origin `/auth/callback` in the client metadata and allow that client via `trustedOrigins`.
2. The issuer must serve `/.well-known/town.json` with schema `pointcast.town/v1`, its exact origin in `site` and same-origin endpoints in `issuer`. Provide `jwks_uri` for public keys, `authorization_endpoint` and `token_endpoint` for redirects, and `fedcm_config` if offering FedCM. A missing discovery document stops the exchange.
3. Redirect sign-in uses state, a nonce and S256 PKCE. When multiple issuers share a callback they must return `iss`. The client verifies the signed `passport_token` and requires the expected issuer, audience, nonce and valid lifetime. FedCM begins with a browser-bound server challenge. Cancelling the browser prompt stops the flow. Cookies are host-only, Secure and HttpOnly. The session route rechecks the token on read.
4. The issuer still needs real authentication, protected signing keys, rate limits, one-time authorization codes and expiry enforcement. Email code and link helpers only compare values. They do not send mail, limit attempts or prevent reuse.
5. Personal site proofs require an explicit hostname in `TOWN_PROOF_SITES`. A matching public post or profile never starts a session. The optional server bio and gist lookups use GitHub’s public API and can be unavailable on shared hosts. The desk checks bios directly.

### Room credentials

The optional verifier takes a fresh server challenge. A badge signs four newline-separated fields in UTF-8, in order, `town presence 1`, the site, the room and the nonce. A federated token must match the site's audience and challenge and come from an explicitly allowed issuer. A real hub must scope challenges to the connection and room, consume them once and expire them. Never put a credential in a WebSocket URL. The public desk uses the anonymous room instead.

### Incoming mail receipt

This is separate from the four-note shortcut. The route returns 503 until the caller is on the configured `TOWN_CLIENT_ORIGIN` with a trusted delivery verifier, transactional store, destination address and cookie secret.

- `TOWN_INBOUND_VERIFIER.verify(delivery)` must authenticate the delivery and supply the verified mailbox, protected subject and actual recipient. Raw message headers are insufficient.
- `TOWN_KNOCK_STORE` supplies `begin`, `unlock`, `status` and `take`. It must enforce expiry, transition a pending request only once and atomically consume each unlocked result. A separate read followed by a delete cannot provide that guarantee.
- `TOWN_DOOR_EMAIL` is the expected recipient. `TOWN_COOKIE_SECRET` must be a private random secret of at least 32 characters. Never commit it.
- A same-origin HTTPS POST to `/auth/knock` prepares a mail draft and a ten-minute host-only cookie. GET only reports readiness. A same-origin POST to `/auth/knock?action=claim` can consume a receipt once. This returns the mailbox to the requesting browser and creates no session. No email is sent by these handlers.

## Checks

Run `npm run build` and `npm test`. To check just the desk and integrations, run `node --test test/town-*.test.mjs test/desk-passport.test.mjs test/open-badge.test.mjs test/office-github.test.mjs` with Node 22 or later. Tests use generated keys, isolated storage and simulated peers. They do not prove delivery to a real mailbox or sign-in at a sister site.
