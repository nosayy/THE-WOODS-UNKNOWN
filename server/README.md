# Lobby invitation API — Block 38

Standalone Node.js 20+ HTTP service with no third-party runtime dependencies.

## Local run

```sh
cd server
npm test
ALLOWED_ORIGIN=http://localhost:8000 npm start
```

The service listens on port 8787 by default; override with PORT. Set ALLOWED_ORIGIN to the exact game origin when hosted separately. Same-origin hosting does not require CORS configuration. Deploy behind HTTPS.

The game reads its API base URL from `<meta name="lobby-api-url" content="...">` in `index.html`. Keep the value empty when the API is reverse-proxied on the same origin. For local development with the game on `http://localhost:8000` and this API on `http://localhost:8787`, set the meta content to `http://localhost:8787` and run the service with `ALLOWED_ORIGIN=http://localhost:8000`. For production, use HTTPS and a real deployed API URL; do not point players' browsers at localhost.

## Endpoints

- POST /api/lobby/invitations — JSON body: { "hostPeerId": "...", "ttlSeconds": 600 }. Creates a ten-minute invitation by default and returns a formatted code, session ID and owner token. TTL is limited to 60–3600 seconds.
- POST /api/lobby/invitations/redeem — JSON body: { "code": "ABCDEF-GHJKLM", "guestPeerId": "..." }. Atomically claims the only guest slot and returns hostPeerId, sessionId and role.
- GET /api/lobby/invitations/:sessionId — requires Authorization: Bearer <ownerToken>; returns waiting/claimed status and the guest PeerJS ID only to the host. The token is sent in a header, never in the URL.
- DELETE /api/lobby/invitations — JSON body: { "sessionId": "...", "ownerToken": "..." }. Revokes an invitation only when the host supplies its owner token.

Codes contain 12 characters from an ambiguity-reduced 32-symbol alphabet (60 bits), are stored only as SHA-256 digests, expire automatically and can be redeemed once. A separate 256-bit owner token is returned only at creation; only its digest is stored. The API returns a generic invalid/expired response, 409 for a used code and 429 for per-IP rate limits. Status polling is separately limited to 60 requests per minute so a host can check for a guest without consuming redemption-attempt allowance.

## Deployment boundary

Storage and rate limits are in memory. This is a local-development/single-process prototype, not production-ready distributed storage: server restart invalidates invites, and multiple instances do not share state or guarantee cross-instance single-use redemption. Before public deployment, replace the maps with a shared atomic store (for example Redis), use a shared rate limiter, configure trusted proxy IP handling and deploy behind HTTPS.

PeerJS IDs are routing addresses, not verified player identities. The returned host PeerJS ID must be checked against the actual PeerJS connection in the next integration block. This invite API does not provide account authentication or authoritative game-state validation.
