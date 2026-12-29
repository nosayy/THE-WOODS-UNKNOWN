import { createInvitation, parseInvitation } from "./invite-code.js";
import { createNetworkSession } from "./network-session.js";
import { createPeerJsTransport, NETWORK_CONTROL_CHANNEL } from "./network-peerjs.js";

const PEER_OPEN_TIMEOUT_MS = 15_000;
const CONNECTION_TIMEOUT_MS = 20_000;

function listenOnce(target, eventName, timeoutMs, setTimeoutFn, clearTimeoutFn) {
  return new Promise((resolve, reject) => {
    let timer;
    const cleanup = () => {
      if (timer !== undefined) clearTimeoutFn(timer);
      if (typeof target.off === "function") {
        target.off("open", onOpen);
        target.off("error", onError);
      } else if (typeof target.removeListener === "function") {
        target.removeListener("open", onOpen);
        target.removeListener("error", onError);
      }
    };
    const onOpen = (id) => { cleanup(); resolve(id); };
    const onError = (error) => { cleanup(); reject(error instanceof Error ? error : new Error("PeerJS sa nepodarilo pripojiť.")); };
    target.on(eventName, onOpen);
    target.on("error", onError);
    timer = setTimeoutFn(() => { cleanup(); reject(new Error("Vypršal čas na vytvorenie PeerJS spojenia.")); }, timeoutMs);
  });
}

export function createCoopController({ Peer, onStatus = () => {}, onError = () => {},
  setTimeoutFn = (callback, delay) => globalThis.setTimeout(callback, delay),
  clearTimeoutFn = (handle) => globalThis.clearTimeout(handle) } = {}) {
  if (typeof Peer !== "function" || typeof onStatus !== "function" || typeof onError !== "function") {
    throw new TypeError("Neplatná konfigurácia CO-OP lobby.");
  }
  const transport = createPeerJsTransport({ Peer });
  let peer = null;
  let session = null;
  let invitation = null;
  let expectedGuestPeerId = null;
  let connectionTimer = null;
  let localPeerId = null;
  let activeRole = null;

  function report(state, detail = {}) {
    onStatus(Object.freeze({ state, role: activeRole, localPeerId, ...detail }));
  }
  function clearConnectionTimer() {
    if (connectionTimer !== null) clearTimeoutFn(connectionTimer);
    connectionTimer = null;
  }
  function destroyPeer() {
    if (peer) transport.destroy(peer);
    peer = null;
    localPeerId = null;
  }
  function attachConnection(connection, { role, sessionId, remotePeerId }) {
    if (session || !connection || connection.peer !== remotePeerId || connection.label !== NETWORK_CONTROL_CHANNEL) {
      try { connection?.close(); } catch {}
      return false;
    }
    clearConnectionTimer();
    const localPlayerSlot = role === "host" ? "player-1" : "player-2";
    session = createNetworkSession({
      sessionId, localPeerId, remotePeerId, role,
      displayName: role === "host" ? "Hostiteľ" : "Hosť",
      onStatus: (snapshot) => {
        if (snapshot.state === "connected") {
          clearConnectionTimer();
          report("connected", { sessionId, remotePeerId, localPlayerSlot,
            remotePlayerSlot: snapshot.detail?.remotePlayerSlot ?? (role === "host" ? "player-2" : "player-1") });
        } else if (snapshot.state === "closed") {
          clearConnectionTimer();
          report("disconnected", { reason: snapshot.detail ?? "connection_closed" });
        } else report("connecting", { sessionId, remotePeerId, localPlayerSlot });
      },
      onError,
    });
    session.attach(connection);
    connectionTimer = setTimeoutFn(() => {
      if (session?.getSnapshot().state !== "connected") session?.close("connection_timeout");
    }, CONNECTION_TIMEOUT_MS);
    return true;
  }
  function handleIncoming(connection) {
    if (connection?.label !== NETWORK_CONTROL_CHANNEL || !connection?.peer || !invitation
      || invitation.expiresAt <= Date.now()
      || connection.metadata?.version !== 1
      || connection.metadata?.sessionId !== invitation.sessionId
      || connection.metadata?.token !== invitation.token
      || connection.peer === localPeerId
      || (expectedGuestPeerId && connection.peer !== expectedGuestPeerId)
      || session) {
      try { connection?.close(); } catch {}
      return;
    }
    if (!expectedGuestPeerId) expectedGuestPeerId = connection.peer;
    attachConnection(connection, { role: "host", sessionId: invitation.sessionId, remotePeerId: expectedGuestPeerId });
  }
  async function openPeer() {
    peer = transport.createPeer();
    peer.on("error", (error) => onError({ code: "peer_error", error }));
    const id = peer.open && peer.id ? peer.id : await listenOnce(peer, "open", PEER_OPEN_TIMEOUT_MS, setTimeoutFn, clearTimeoutFn);
    if (typeof id !== "string" || !/^[A-Za-z0-9_-]{8,128}$/.test(id)) throw new Error("PeerJS vrátil neplatný identifikátor zariadenia.");
    localPeerId = id;
    return id;
  }
  async function host({ ttlMs } = {}) {
    await cancel();
    activeRole = "host";
    report("starting");
    try {
      const idPromise = openPeer();
      transport.onIncoming(peer, handleIncoming);
      const hostPeerId = await idPromise;
      invitation = createInvitation({ hostPeerId, ...(ttlMs === undefined ? {} : { ttlMs }) });
      report("waiting", { code: invitation.code, expiresAt: invitation.expiresAt, sessionId: invitation.sessionId });
      return { ok: true, code: invitation.code, sessionId: invitation.sessionId, expiresAt: invitation.expiresAt, localPlayerSlot: "player-1" };
    } catch (error) {
      onError({ code: "host_setup_failed", error });
      await cancel();
      return { ok: false, error: error?.message || "host_setup_failed" };
    }
  }
  async function join({ code } = {}) {
    await cancel();
    activeRole = "guest";
    report("starting");
    try {
      const parsed = parseInvitation(code);
      const guestPeerId = await openPeer();
      invitation = parsed;
      const connection = transport.connect(peer, parsed.hostPeerId, { version: 1, sessionId: parsed.sessionId, token: parsed.token });
      attachConnection(connection, { role: "guest", sessionId: parsed.sessionId, remotePeerId: parsed.hostPeerId });
      report("connecting", { sessionId: parsed.sessionId, remotePeerId: parsed.hostPeerId, localPlayerSlot: "player-2", guestPeerId });
      return { ok: true, sessionId: parsed.sessionId, localPlayerSlot: "player-2" };
    } catch (error) {
      onError({ code: "guest_setup_failed", error });
      await cancel();
      return { ok: false, error: error?.message || "guest_setup_failed" };
    }
  }
  async function cancel() {
    clearConnectionTimer();
    if (session) { session.close("lobby_cancelled"); session = null; }
    invitation = null;
    expectedGuestPeerId = null;
    destroyPeer();
    activeRole = null;
    report("idle");
  }
  function getSnapshot() {
    return Object.freeze({ role: activeRole, localPeerId, session: session?.getSnapshot() ?? null,
      invitation: invitation ? { sessionId: invitation.sessionId, code: activeRole === "host" ? invitation.code : null } : null,
      localPlayerSlot: activeRole === "host" ? "player-1" : activeRole === "guest" ? "player-2" : null });
  }
  return Object.freeze({ host, join, cancel, getSnapshot });
}
