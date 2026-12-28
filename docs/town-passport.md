# Town Passport & Federated Presence · v1

**Status:** draft open standard · CC0  
**Builds on:** [PointCast Agent Passport v0.1](https://pointcast.xyz/standards/agent-identity/spec.md), [Knowing it's you](../briefs/open-office/5-knowing-you.md), and `wss://pointcast.xyz/api/presence`.

## First principles

1. **Identity should be cheap to declare and costly to fake.** Every site works anonymously at `L0` and upgrades smoothly without forcing an account wall.
2. **One person, many keys.** A visitor is one subject with linkable proofs—local `did:key` badge, Passkey, Email Magic Link + 6-digit code, Google/Apple/GitHub/X, keyless public posts, and Tezos/Solana/EVM wallets.
3. **No third-party cookies, no manual OAuth app registration.** Sister domains (`officenoun.xyz`, `pointcast.xyz`, `elsegundo.xyz`, `passportz.xyz`, `nounsmoney.xyz`, `tonebloom.xyz`, `thasher.xyz`) and any external town federate via `/.well-known/town.json`, OAuth 2.0 PKCE with URL Client IDs, and stateless Ed25519 JWKS verification.
4. **Presence is warm, ambient, and opt-in.** Humans and clearly badged `"ai"` agents share rooms without chat spam or cross-hub PII leakage.

## Trust ladder (humans and agents)

| Level | Name | What proves it | Server required? |
| --- | --- | --- | --- |
| `L0` | Ephemeral / Self-declared | Name or random Noun for this visit | None |
| `L1` | Key-signed | Non-extractable `Ed25519` `did:key:z6Mk...` (with optional passkey sync via `me.js`), or RFC 9421 for agents | None |
| `L2` | Vouched / Federated | Home Town Passport JWT (Passkey, Email code, Google, Apple, GitHub, X) or keyless public post proof (X, Bluesky, GitHub, personal site) | Home Town or stateless checker |
| `L3` | Onchain | Wallet signature (Tezos Micheline, Solana `signMessage`, EVM SIWE/EIP-6963) or onchain registry (`ERC-8004` / Tezos holdings) | Stateless verify |

## 1. Site manifest (`/.well-known/town.json`)

Every participating site publishes a static JSON file at `https://<host>/.well-known/town.json`. Its URL **is** the site's OAuth 2.0 `client_id` (no client secrets, no central admin dashboard).

```json
{
  "schema": "pointcast.town/v1",
  "site": "https://officenoun.xyz",
  "name": "Office Noun",
  "redirect_uris": ["https://officenoun.xyz/auth/callback"],
  "auth": {
    "default_issuer": "https://pointcast.xyz",
    "accept_issuers": ["*"],
    "allow_did_key": true,
    "session_endpoint": "https://officenoun.xyz/auth/session"
  },
  "presence": {
    "hub": "wss://pointcast.xyz/api/presence",
    "snapshot": "https://pointcast.xyz/api/presence/snapshot",
    "rooms": ["/open", "/live", "/just-now", "/slot-floor"]
  },
  "loom": "https://pointcast.xyz/api/loom"
}
```

A **Home Town** (an Identity Provider such as `pointcast.xyz`) also includes an `issuer` block:

```json
{
  "issuer": {
    "authorization_endpoint": "https://pointcast.xyz/oauth/authorize",
    "token_endpoint": "https://pointcast.xyz/oauth/token",
    "jwks_uri": "https://pointcast.xyz/.well-known/jwks.json",
    "fedcm_config": "https://pointcast.xyz/fedcm.json",
    "providers": ["passkey", "email-code", "google", "apple", "github", "x", "kukai", "phantom", "metamask"]
  }
}
```

## 2. Cross-domain sign-in (PKCE + Ed25519 JWT + FedCM)

1. The relying site (`officenoun.xyz`) discovers the visitor's chosen Home Town (default `https://pointcast.xyz`) from `${issuer}/.well-known/town.json`.
2. If the browser supports **FedCM** and `fedcm_config` is present, the site may request a one-tap browser token without a redirect.
3. Otherwise, the site generates a PKCE `code_verifier` + `S256` `code_challenge` and random `state`, stores them in `sessionStorage` (or an `HttpOnly` transaction cookie), and sends the user to:
   `GET ${authorization_endpoint}?response_type=code&client_id=${encodeURIComponent(site + "/.well-known/town.json")}&redirect_uri=...&code_challenge=...&code_challenge_method=S256&state=...&scope=passport`
4. The Home Town fetches `client_id`, verifies `redirect_uri` is listed in `redirect_uris`, confirms the user (via Passkey, Email Magic Link + 6-digit OTP, Google, Apple, GitHub, X, or linked wallet), and redirects back with `?code=...&state=...`.
5. The relying site's stateless edge function (`functions/auth/callback.js`) exchanges `code` + `code_verifier` at `token_endpoint`, verifies the returned **Ed25519 (`EdDSA`) Passport JWT** against `jwks_uri`, and sets a first-party `HttpOnly; Secure; SameSite=Lax` cookie (`town_passport`).

### Passport JWT claims

```json
{
  "iss": "https://pointcast.xyz",
  "aud": "https://officenoun.xyz",
  "sub": "did:key:z6Mk...",
  "handle": "mike@pointcast.xyz",
  "name": "mike",
  "nounId": 453,
  "kind": "human",
  "level": "L2",
  "proofs": ["x:mhoydich", "tezos:tz1..."],
  "iat": 1798416000,
  "exp": 1798502400
}
```

- `alg` MUST be `EdDSA` (Ed25519). `none`, `HS256`, and unknown algorithms are rejected.
- Sister sites never store passwords, provider tokens, or user tables. Re-verifying the cookie at `/auth/session` checks the Ed25519 signature + `exp` + `aud` statelessly.

### Keyless public proofs (zero OAuth)

For visitors who stay on a local `did:key` badge (or want revocable proofs without OAuth), `functions/open/post.js` verifies a deterministic 12-character code `pass(did, on, who)` inside a link to `officenoun.xyz/open/?me=...` across:
- `x` (via `publish.x.com/oembed` + `t.co` redirect check)
- `bluesky` (via `public.api.bsky.app` `getPostThread`)
- `github` (via public gist raw URL or profile bio)
- `site` (via `https://<domain>/.well-known/officenoun.txt`)

## 3. Federated WebSocket Presence

Presence runs on Cloudflare Durable Objects with WebSocket Hibernation, sharded one room per `(site, room)`, with a separate aggregate index exchanging **room counts only** (no personal data crosses hubs).

### Connection & in-band auth (tokens never go in URLs)

1. Client connects to:
   `wss://<hub>/api/presence?sid=<uuid>&kind=<human|agent|wallet>&site=<host>&room=<path>`
2. Server sends `{ "type": "hello", "nonce": "<random>", "site": "<host>", "room": "<path>" }`.
3. Client optionally upgrades in one frame:
   - **Passport JWT:** `{ "type": "auth", "token": "<EdDSA JWT>" }`
   - **Local `did:key` badge:** `{ "type": "badge", "did": "did:key:z6Mk...", "name": "mike", "sig": "<base64url Ed25519 over 'town presence 1\\n<site>\\n<room>\\n<nonce>'>" }`
   - **Anonymous (`L0`):** send nothing; stay an ephemeral whole Noun.

### Typed frames

- Client → Server:
  - `{ "type": "state", "mood": "curious", "activity": "inbox", "seat": 2, "done": false, "visible": "noun" | "name" | "badge" }`
  - `{ "type": "pulse", "kind": "wave" | "lamp" | "drum" | "tug" | "note", "value": 1 }`
  - `{ "type": "away", "hidden": true | false }`
- Server → Client:
  - Compatible with PointCast's existing snapshot shape (`{ humans, agents, sessions, agentsSummary, tug }`) plus optional federated `rooms: [{ site, room, humans, agents, label }]` and `pulse` events.
- Agents without persistent sockets post a 3-minute TTL heartbeat (`POST /api/presence/agent-pulse`) when calling MCP tools or clocking in, appearing clearly badged as `kind: "agent"`.

## 4. Drop-in kit & reference implementation

Any page on any domain can adopt both in two script tags (live demo at `/kit/passport/`):

```html
<link rel="stylesheet" href="https://officenoun.xyz/kit/town-kit.css">
<script src="https://officenoun.xyz/kit/passport.js" defer></script>
<script src="https://officenoun.xyz/kit/presence.js" defer></script>

<div data-town-passport data-issuer="https://pointcast.xyz"></div>
<div data-town-presence data-room="/open"></div>
```

### Reference modules in this repository
- **Relying site (any domain, zero DB):** `functions/_lib/town-auth.js`, `functions/auth/start.js`, `functions/auth/callback.js`, `functions/auth/session.js` — re-discovers issuer metadata on callback, checks PKCE (`S256`) + `state` + `nonce`, auto-refreshes JWKS on key rotation, and enforces `Vary: Cookie` + same-origin CSRF checks.
- **Home Town issuer & presence hub:** `functions/_lib/town-issuer.js` — URL Client ID metadata verification, PKCE `S256` verify, stateless HMAC-sealed Email Magic Link + 6-digit OTP, Ed25519 JWKS export + Passport JWT minting, `/fedcm.json` builder, and in-band WebSocket presence handshake verifier (`did:key` badge or federated Passport JWT).
- **New low-friction onboarding doors:**
  - **Keepsake-as-Key (`public/kit/keepsake-key.js`):** PBKDF2-SHA256 (600k rounds) + AES-256-GCM encrypted badge seed embedded in a standard PNG `tEXt` chunk (`town-passport`), restored locally by dropping the picture onto any device.
  - **Open the Door (`public/kit/doors-vouch.js`):** Short-lived Ed25519-signed door passes (single QR/link, guest countersigns with their own `did:key`) and direct vouches—zero-server web-of-trust (`L1.5`).
  - **Reverse Magic Link (`functions/_lib/town-knock.js`, `functions/auth/knock.js`):** Visitor taps `mailto:door@officenoun.xyz?subject=knock%20<word-nnnn>` from their own Mail app; Cloudflare Email Worker verifies aligned `dkim=pass` and unlocks the already-open tab (zero outbound email cost, zero spam folder, never breaks in iOS in-app browsers).


