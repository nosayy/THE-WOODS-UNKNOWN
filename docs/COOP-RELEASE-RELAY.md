# CO-OP ICE configuration — deployment boundary

This change removes the previously embedded TURN credential retrieval key from static game source. No provider account secret, retrieval key, TURN username/password or ICE list is stored in the repository or written to application logs. Historical Git commits still contain the former credential-scoped key; **the repository owner must revoke/rotate it with their provider** before making the public Android release. This does not claim that any provider-side action has been performed.

## Default (no relay provisioned)

Solo does not fetch ICE configuration or import PeerJS until the CO-OP lobby is requested. In a new CO-OP room the client can use the existing PeerJS signaling service and a public STUN server for direct WebRTC connection. If no relay endpoint is configured, the lobby explicitly says TURN is unavailable and recommends the same Wi-Fi network. This can work on a compatible network, but restrictive NAT/firewalls, mobile data or different providers **are not guaranteed**. It is not equivalent to the original relay availability.

## Optional relay configuration

The owner can configure a deployment-specific **nonsecret** HTTPS endpoint in the HTML:

```html
<meta name="woods-turn-endpoint" content="https://your-controlled-host.example/ice">
```

This example is intentionally not a live service. The endpoint must be backed by infrastructure the owner explicitly approves and controls, with an appropriate usage limit, abuse protection, credential rotation and CORS policy for the real web/Android origin. No new hosting, billing, provider accounts or relay service were provisioned by this change.

The endpoint returns a short-lived array of WebRTC ICE configuration objects, for example a STUN entry and one or more TURN entries with valid transport URLs and temporary username/password. Configure those servers on the backend, **not** by committing credential values to client HTML/JS. Keep provider account credentials server-side. Return `Cache-Control: no-store`, use HTTPS, avoid query-string secrets, and make the relay credentials expire/rotate with acceptable overlap. Restrict abusive usage and review provider quota/billing before inviting public players.

The game validates the whole response, strips unknown fields, rejects missing TURN credentials, and accepts single ICE URLs or URL arrays. It bounds fetching and response decoding to 4 seconds per attempt by default, retries transient HTTP 408/429/5xx/network failures once, and aborts setup immediately when the lobby is cancelled. Invalid response format, missing endpoint or an authorization/expiry error returned by the endpoint fall back to direct/STUN with a visible warning. The lobby distinguishes an absent relay setting from an unavailable configured service and never equates a successful configuration download with a verified TURN connection. Valid-looking but expired TURN credentials may still fail during ICE negotiation; opening a new lobby fetches fresh configuration rather than reusing stale credentials. Only bounded internal error codes are logged.

Provider documentation: [Metered credential API and scope](https://www.metered.ca/docs/turn-rest-api/), [production credential rotation](https://www.metered.ca/docs/turnserver-guides/rotating-turn-credentials/). These links explain the mechanism; they do not imply an approved account or quota.

## Checkpoint and session behavior

Local saves retain the existing version-1 schema, database names, current/backup pairs and review isolation. A snapshot is captured before waiting for storage. A failed write aborts the whole generation; stale IndexedDB connections can reopen; invalid/cyclic records cannot block valid backup recovery. The save button remains disabled if a session is suspended while a write is completing.

Temporary control channel loss can reconnect in the same room; in-flight supply transfer/escrow retries its authoritative result and acknowledgements, with no duplicate transfer per session. A permanently ended or reloaded host is not a persistent server: clients must return to the menu, and no new checkpoint is written while the session is suspended or unresolved supply transfer is locked. The previous confirmed local checkpoint remains independent. Independent local databases do not implement distributed durable transactions across a full process reload; don't promise restored shared world or global exactly-once transfers across abandoned rooms.

## Local verification and release gates

- `node --test src/network/turn-config.test.js src/network/coop-support.test.js src/persistence/save-system.test.js`
- `python tools/check-save-recovery.py CHROMIUM` exercises native IndexedDB in a fresh browser context, including abort/rollback, invalid cyclic data, old backup, closed connection and immutable snapshot recovery.
- `python tools/check-coop-browser.py THREE CHROMIUM . --relay --lobby-config-only` invokes the real lobby through cancellation/expired fixture/reauthorization; the injected local signaling and endpoint are not a public TURN test.
- `python tools/check-coop-browser.py THREE CHROMIUM . --relay --support-only` tests the real game opening/transfer controls with local simulated transport.
- Release remains gated on a real two-Android same-Wi-Fi and separate-internet test (including restrictive NAT), a confirmed owner-approved relay endpoint or clearly specified direct-only support, provider key rotation, and verified quota/rate limits. No external provider tests or paid actions were performed by this block. As of the DEEP-09 audit of b34ac01, no live relay endpoint is configured in the checkout, and no existing owner-authorized live relay is verified. Public PeerJS signaling is not a TURN relay. See [PeerJS FAQ](https://peerjs.com/client/faq) and [WebRTC TURN overview](https://webrtc.org/getting-started/turn-server).
- For a real relay acceptance test, verify selected ICE candidate types (`relay` for at least one endpoint) on both game channels, not merely a downloaded credential response or successful direct connection. Keep statistics limited to coarse candidate types; do not export addresses, credentials or invitation codes. Test UDP and TCP/TLS according to the actual relay configuration, as well as a connection retry with renewed credentials. A relay-only policy is useful for a controlled acceptance run but should not become the ordinary game default.
