import { createNetworkSession } from "./network-session.js";
import { createPeerJsTransport, NETWORK_CONTROL_CHANNEL } from "./network-peerjs.js";

const PEER_OPEN_TIMEOUT_MS = 15_000;
const INVITE_POLL_INTERVAL_MS = 2_000;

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

export function createCoopController({
  Peer,
  lobbyApi,
  onStatus = () => {},
  onError = () => {},
  setIntervalFn = (callback, delay) => globalThis.setInterval(callback, delay),
  clearIntervalFn = (handle) => globalThis.clearInterval(handle),
  setTimeoutFn = (callback, delay) => globalThis.setTimeout(callback, delay),
  clearTimeoutFn = (handle) => globalThis.clearTimeout(handle),
} = {}) {
  if (typeof Peer !== "function" || !lobbyApi
    || typeof lobbyApi.createInvitation !== "function"
    || typeof lobbyApi.redeemInvitation !== "function"
    || typeof lobbyApi.getInvitationStatus !== "function"
    || typeof lobbyApi.revokeInvitation !== "function"
    || typeof onStatus !== "function" || typeof onError !== "function") {
    throw new TypeError("Neplatná konfigurácia CO-OP lobby.");
  }

  const transport = createPeerJsTransport({ Peer });
  let peer = null;
  let session = null;
  let invitation = null;
  let expectedGuestPeerId = null;
  const pendingIncoming = new Map();
  let pollTimer = null;
  let pollInProgress = false;
  let connectionTimer = null;
  let localPeerId = null;
  let activeRole = null;

  function report(state, detail = {}) {
    onStatus(Object.freeze({ state, role: activeRole, localPeerId, ...detail }));
  }

  function clearPoll() {
    if (pollTimer !== null) clearIntervalFn(pollTimer);
    pollTimer = null;
    pollInProgress = false;
  }

  function closePending() {
    for (const connection of pendingIncoming.values()) {
      try { connection.close(); } catch {}
    }
    pendingIncoming.clear();
  }

  function destroyPeer() {
    if (peer) transport.destroy(peer);
    peer = null;
    localPeerId = null;
  }

  function attachConnection(connection, { role, sessionId, remotePeerId }) {
    if (session || !connection || connection.peer !== remotePeerId
      || connection.label !== NETWORK_CONTROL_CHANNEL) {
      try { connection?.close(); } catch {}
      return false;
    }
    if (connectionTimer !== null) clearTimeoutFn(connectionTimer);
    connectionTimer = null;
    const localPlayerSlot = role === "host" ? "player-1" : "player-2";
    session = createNetworkSession({
      sessionId,
      localPeerId,
      remotePeerId,
      role,
      displayName: role === "host" ? "Hostiteľ" : "Hosť",
      onStatus: (snapshot) => {
        if (snapshot.state === "connected") {
          clearPoll();
          if (connectionTimer !== null) clearTimeoutFn(connectionTimer);
          connectionTimer = null;
          report("connected", {
            sessionId,
            remotePeerId,
            localPlayerSlot,
            remotePlayerSlot: snapshot.detail?.remotePlayerSlot ?? (role === "host" ? "player-2" : "player-1"),
          });
        } else if (snapshot.state === "closed") {
          clearPoll();
          if (connectionTimer !== null) clearTimeoutFn(connectionTimer);
          connectionTimer = null;
          report("disconnected", { reason: snapshot.detail ?? "connection_closed" });
        } else {
          report("connecting", { sessionId, remotePeerId, localPlayerSlot });
        }
      },
      onError,
    });
    session.attach(connection);
    connectionTimer = setTimeoutFn(() => {
      if (session?.getSnapshot().state !== "connected") session?.close("connection_timeout");
    }, 20_000);
    return true;
  }

  function handleIncoming(connection) {
    if (connection?.label !== NETWORK_CONTROL_CHANNEL || !connection?.peer) {
      try { connection?.close(); } catch {}
      return;
    }
    if (expectedGuestPeerId) {
      if (connection.peer !== expectedGuestPeerId) {
        try { connection.close(); } catch {}
        return;
      }
      attachConnection(connection, { role: "host", sessionId: invitation.sessionId, remotePeerId: expectedGuestPeerId });
      return;
    }
    if (pendingIncoming.has(connection.peer) || pendingIncoming.size >= 4) {
      try { connection.close(); } catch {}
      return;
    }
    pendingIncoming.set(connection.peer, connection);
  }

  async function pollHostInvite() {
    if (pollInProgress || !invitation || expectedGuestPeerId || session) return;
    pollInProgress = true;
    try {
      const result = await lobbyApi.getInvitationStatus({
        sessionId: invitation.sessionId,
        ownerToken: invitation.ownerToken,
      });
      if (!result.ok) {
        if (result.error === "invalid_owner_credentials") {
          const expiredCode = invitation.code;
          await cancel();
          report("expired", { code: expiredCode });
        } else if (result.error !== "network_unavailable") {
          report("waiting", { code: invitation.code, warning: result.error });
        }
        return;
      }
      if (result.state === "claimed" && typeof result.guestPeerId === "string") {
        clearPoll();
        expectedGuestPeerId = result.guestPeerId;
        connectionTimer = setTimeoutFn(() => {
          if (!session) report("disconnected", { reason: "peer_connection_timeout" });
        }, 20_000);
        report("guest-found", { code: invitation.code });
        const candidate = pendingIncoming.get(expectedGuestPeerId) ?? null;
        pendingIncoming.delete(expectedGuestPeerId);
        closePending();
        if (candidate && !attachConnection(candidate, {
          role: "host",
          sessionId: invitation.sessionId,
          remotePeerId: expectedGuestPeerId,
        })) report("waiting", { code: invitation.code, warning: "peer_id_mismatch" });
      }
    } catch (error) {
      onError({ code: "invite_status_failed", error });
    } finally {
      pollInProgress = false;
    }
  }

  async function openPeer() {
    peer = transport.createPeer();
    peer.on("error", (error) => onError({ code: "peer_error", error }));
    const id = peer.open && peer.id ? peer.id : await listenOnce(
      peer, "open", PEER_OPEN_TIMEOUT_MS, setTimeoutFn, clearTimeoutFn,
    );
    if (typeof id !== "string" || !/^[A-Za-z0-9_-]{8,128}$/.test(id)) {
      throw new Error("PeerJS vrátil neplatný identifikátor zariadenia.");
    }
    localPeerId = id;
    return id;
  }

  async function host({ ttlSeconds = 600 } = {}) {
    await cancel();
    activeRole = "host";
    report("starting");
    try {
      const idPromise = openPeer();
      transport.onIncoming(peer, handleIncoming);
      const hostPeerId = await idPromise;
      const result = await lobbyApi.createInvitation({ hostPeerId, ttlSeconds });
      if (!result.ok) throw new Error(result.error || "invite_create_failed");
      invitation = result;
      report("waiting", { code: result.code, expiresAt: result.expiresAt, sessionId: result.sessionId });
      pollTimer = setIntervalFn(pollHostInvite, INVITE_POLL_INTERVAL_MS);
      return { ok: true, ...result, localPlayerSlot: "player-1" };
    } catch (error) {
      onError({ code: "host_setup_failed", error });
      await cancel();
      return { ok: false, error: error?.message || "host_setup_failed" };
    }
  }

  async function join({ code } = {}) {
    await cancel();
    disposed = false;
    activeRole = "guest";
    report("starting");
    try {
      const guestPeerId = await openPeer();
      const result = await lobbyApi.redeemInvitation({ code, guestPeerId });
      if (!result.ok) throw new Error(result.error || "invite_redeem_failed");
      invitation = { sessionId: result.sessionId, hostPeerId: result.hostPeerId };
      const connection = transport.connect(peer, result.hostPeerId);
      attachConnection(connection, {
        role: "guest",
        sessionId: result.sessionId,
        remotePeerId: result.hostPeerId,
      });
      report("connecting", {
        sessionId: result.sessionId,
        remotePeerId: result.hostPeerId,
        localPlayerSlot: "player-2",
      });
      return { ok: true, sessionId: result.sessionId, localPlayerSlot: "player-2" };
    } catch (error) {
      onError({ code: "guest_setup_failed", error });
      await cancel();
      return { ok: false, error: error?.message || "guest_setup_failed" };
    }
  }

  async function cancel() {
    clearPoll();
    if (connectionTimer !== null) clearTimeoutFn(connectionTimer);
    connectionTimer = null;
    if (session) {
      session.close("lobby_cancelled");
      session = null;
    }
    closePending();
    if (invitation?.ownerToken && invitation?.sessionId) {
      try {
        await lobbyApi.revokeInvitation({
          sessionId: invitation.sessionId,
          ownerToken: invitation.ownerToken,
        });
      } catch (error) {
        onError({ code: "invite_revoke_failed", error });
      }
    }
    invitation = null;
    expectedGuestPeerId = null;
    destroyPeer();
    activeRole = null;
    report("idle");
  }

  function getSnapshot() {
    return Object.freeze({
      role: activeRole,
      localPeerId,
      session: session?.getSnapshot() ?? null,
      invitation: invitation ? { sessionId: invitation.sessionId, code: invitation.code ?? null } : null,
      localPlayerSlot: activeRole === "host" ? "player-1" : activeRole === "guest" ? "player-2" : null,
    });
  }

  return Object.freeze({ host, join, cancel, getSnapshot });
}
