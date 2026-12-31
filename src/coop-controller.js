import { createInvitation, parseInvitation } from "./invite-code.js";
import { createNetworkSession } from "./network-session.js";
import { createPeerJsTransport, NETWORK_CONTROL_CHANNEL, NETWORK_REALTIME_CHANNEL } from "./network-peerjs.js";
import { createNetworkMessage, validateNetworkMessage } from "./network-protocol.js";

const PEER_OPEN_TIMEOUT_MS = 15_000;
const CONNECTION_OPEN_TIMEOUT_MS = 20_000;
const RECONNECT_GRACE_MS = 30_000;
const RECONNECT_INTERVAL_MS = 2_000;

function listenOnce(target, eventName, timeoutMs, setTimeoutFn, clearTimeoutFn) {
  return new Promise((resolve, reject) => {
    let timer;
    const cleanup = () => {
      if (timer !== undefined) clearTimeoutFn(timer);
      if (typeof target.off === "function") {
        target.off(eventName, onEvent);
        target.off("error", onError);
      } else if (typeof target.removeListener === "function") {
        target.removeListener(eventName, onEvent);
        target.removeListener("error", onError);
      }
    };
    const onEvent = (value) => { cleanup(); resolve(value); };
    const onError = (error) => { cleanup(); reject(error instanceof Error ? error : new Error("PeerJS sa nepodarilo pripojiť.")); };
    target.on(eventName, onEvent);
    target.on("error", onError);
    timer = setTimeoutFn(() => { cleanup(); reject(new Error("Vypršal čas na vytvorenie PeerJS spojenia.")); }, timeoutMs);
  });
}

export function createCoopController({
  Peer, peerOptions = {}, onStatus = () => {}, onError = () => {}, onMessage = () => {}, onRealtimeMessage = () => {},
  now = () => Date.now(),
  setTimeoutFn = (callback, delay) => globalThis.setTimeout(callback, delay),
  clearTimeoutFn = (handle) => globalThis.clearTimeout(handle),
  setIntervalFn = (callback, delay) => globalThis.setInterval(callback, delay),
  clearIntervalFn = (handle) => globalThis.clearInterval(handle),
} = {}) {
  if (typeof Peer !== "function" || typeof onStatus !== "function" || typeof onError !== "function" || typeof onMessage !== "function" || typeof onRealtimeMessage !== "function") {
    throw new TypeError("Neplatná konfigurácia CO-OP lobby.");
  }
  const transport = createPeerJsTransport({ Peer, peerOptions });
  let peer = null;
  let session = null;
  let invitation = null;
  let expectedGuestPeerId = null;
  let localPeerId = null;
  let activeRole = null;
  let graceTimer = null;
  let connectionTimer = null;
  let reconnectTimer = null;
  let reconnectingSignal = false;
  let pendingGuestConnection = false;
  let realtimeConnection = null;
  let realtimeSequence = 0;
  let lastRealtimeSequence = -1;
  let realtimeRetryTimer = null;
  let pendingRealtimeConnection = false;

  function report(state, detail = {}) {
    onStatus(Object.freeze({ state, role: activeRole, localPeerId, ...detail }));
  }
  function clearConnectionTimer() {
    if (connectionTimer !== null) clearTimeoutFn(connectionTimer);
    connectionTimer = null;
  }
  function clearGrace() {
    if (graceTimer !== null) clearTimeoutFn(graceTimer);
    graceTimer = null;
  }
  function clearRealtimeRetry() {
    if (realtimeRetryTimer !== null) clearIntervalFn(realtimeRetryTimer);
    realtimeRetryTimer = null;
    pendingRealtimeConnection = false;
  }
  function closeRealtime() {
    const previous = realtimeConnection;
    realtimeConnection = null;
    realtimeSequence = 0;
    lastRealtimeSequence = -1;
    try { previous?.close(); } catch (error) { onError({ code: "realtime_close_failed", error }); }
  }
  function clearReconnect() {
    if (reconnectTimer !== null) clearIntervalFn(reconnectTimer);
    reconnectTimer = null;
    pendingGuestConnection = false;
  }
  function destroyPeer() {
    clearReconnect();
    clearRealtimeRetry();
    closeRealtime();
    const previousPeer = peer;
    peer = null;
    if (previousPeer) transport.destroy(previousPeer);
    localPeerId = null;
    reconnectingSignal = false;
  }
  function endExpiredSession() {
    clearGrace();
    clearConnectionTimer();
    clearReconnect();
    session?.close("reconnect_grace_expired", false);
    session = null;
    destroyPeer();
    invitation = null;
    expectedGuestPeerId = null;
    report("disconnected", { reason: "reconnect_grace_expired" });
  }
  function ensureSignaling() {
    if (!peer || peer.destroyed || !peer.disconnected || reconnectingSignal) return;
    if (typeof peer.reconnect !== "function") {
      onError({ code: "peer_reconnect_unavailable" });
      return;
    }
    reconnectingSignal = true;
    try { peer.reconnect(); }
    catch (error) { reconnectingSignal = false; onError({ code: "peer_reconnect_failed", error }); }
  }
  function attachRealtimeConnection(connection, { sessionId, remotePeerId }) {
    if (!connection || connection.peer !== remotePeerId || connection.label !== NETWORK_REALTIME_CHANNEL) {
      try { connection?.close(); } catch {}
      return false;
    }
    if (realtimeConnection && realtimeConnection !== connection) {
      if (realtimeConnection.open) { try { connection.close(); } catch {} return false; }
      closeRealtime();
    }
    realtimeConnection = connection;
    realtimeSequence = 0;
    lastRealtimeSequence = -1;
    const source = connection;
    source.on("data", (raw) => {
      if (source !== realtimeConnection) return;
      const validation = validateNetworkMessage(raw);
      if (!validation.ok) { onError({ code: "invalid_realtime_message", reason: validation.error }); return; }
      const message = validation.message;
      if (message.sessionId !== sessionId || message.senderId !== remotePeerId
        || !["player_snapshot", "entity_snapshot"].includes(message.type)) {
        onError({ code: "realtime_identity_or_type_mismatch" });
        return;
      }
      if (message.sequence <= lastRealtimeSequence) return;
      lastRealtimeSequence = message.sequence;
      onRealtimeMessage(message);
    });
    source.on("close", () => {
      if (source !== realtimeConnection) return;
      realtimeConnection = null;
      if (activeRole === "guest") startRealtimeRetry();
    });
    source.on("error", (error) => {
      if (source === realtimeConnection) onError({ code: "realtime_connection_error", error });
    });
    return true;
  }
  function attemptRealtimeConnection() {
    if (activeRole !== "guest" || !peer || peer.destroyed || peer.disconnected || !peer.open
      || !session || session.getSnapshot().state !== "connected" || realtimeConnection || pendingRealtimeConnection || !invitation) return false;
    pendingRealtimeConnection = true;
    try {
      const connection = transport.connectRealtime(peer, invitation.hostPeerId, {
        version: 1, sessionId: invitation.sessionId, token: invitation.token,
      });
      attachRealtimeConnection(connection, { sessionId: invitation.sessionId, remotePeerId: invitation.hostPeerId });
      connection.on("open", () => { pendingRealtimeConnection = false; });
      connection.on("close", () => { pendingRealtimeConnection = false; });
      return true;
    } catch (error) {
      pendingRealtimeConnection = false;
      onError({ code: "realtime_connect_failed", error });
      return false;
    }
  }
  function startRealtimeRetry() {
    if (activeRole !== "guest") return;
    if (realtimeRetryTimer === null) {
      realtimeRetryTimer = setIntervalFn(attemptRealtimeConnection, RECONNECT_INTERVAL_MS);
    }
    attemptRealtimeConnection();
  }
  function watchConnectionOpen(connection){
    clearConnectionTimer();
    const currentSession=session,generation=currentSession.getSnapshot().generation;
    connectionTimer=setTimeoutFn(()=>{
      const snapshot=currentSession.getSnapshot();
      if(session!==currentSession||snapshot.generation!==generation||!["connecting","degraded"].includes(snapshot.state))return;
      // PeerJS does not guarantee a close event for an unopened DataChannel.
      // Transition explicitly so the lobby can recover instead of waiting forever.
      currentSession.disconnect("connection_timeout");
    },CONNECTION_OPEN_TIMEOUT_MS);
  }
  function attachConnection(connection, { role, sessionId, remotePeerId }) {
    if (!connection || connection.peer !== remotePeerId || connection.label !== NETWORK_CONTROL_CHANNEL) {
      try { connection?.close(); } catch {}
      return false;
    }
    if (session) {
      const snapshot = session.getSnapshot();
      if (snapshot.state !== "disconnected" || snapshot.sessionId !== sessionId
        || snapshot.remotePeerId !== remotePeerId || snapshot.role !== role) {
        try { connection.close(); } catch {}
        return false;
      }
      session.attach(connection);
      watchConnectionOpen(connection);
      return true;
    }
    session = createNetworkSession({
      sessionId, localPeerId, remotePeerId, role,
      displayName: role === "host" ? "Hostiteľ [TWU8]" : "Hosť [TWU8]",
      now, setIntervalFn, clearIntervalFn,
      onStatus: (snapshot) => {
        if (snapshot.state === "connected") {
          clearConnectionTimer();
          clearGrace();
          pendingGuestConnection = false;
          report("connected", { sessionId, remotePeerId, localPlayerSlot: role === "host" ? "player-1" : "player-2",
            remotePlayerSlot: snapshot.detail?.remotePlayerSlot ?? (role === "host" ? "player-2" : "player-1"),
            connectionGeneration: snapshot.generation,supportsNewPresentation:session.getSnapshot().supportsNewPresentation });
          if (role === "guest") startRealtimeRetry();
        } else if (snapshot.state === "disconnected") {
          clearConnectionTimer();
          pendingGuestConnection = false;
          report("reconnecting", { sessionId, remotePeerId, reason: snapshot.detail, gracePeriodMs: RECONNECT_GRACE_MS });
          if (graceTimer === null) {
            graceTimer = setTimeoutFn(endExpiredSession, RECONNECT_GRACE_MS);
          }
          if (role === "guest") startGuestReconnect();
          else ensureSignaling();
        } else if (snapshot.state === "closed") {
          clearConnectionTimer();
          clearGrace();
          clearReconnect();
          report("disconnected", { reason: snapshot.detail ?? "connection_closed" });
        } else {
          report(snapshot.state === "connecting" && snapshot.generation > 1 ? "reconnecting" : "connecting",
            { sessionId, remotePeerId, localPlayerSlot: role === "host" ? "player-1" : "player-2" });
        }
      },
      onError,
      onMessage,
    });
    session.attach(connection);
    watchConnectionOpen(connection);
    return true;
  }
  function attemptGuestReconnect() {
    if (!session || session.getSnapshot().state !== "disconnected" || !peer || !invitation) return;
    ensureSignaling();
    if (peer.disconnected || peer.destroyed || !peer.open || pendingGuestConnection) return;
    pendingGuestConnection = true;
    try {
      const connection = transport.connect(peer, invitation.hostPeerId, {
        version: 1, sessionId: invitation.sessionId, token: invitation.token,
      });
      connection.on("open", () => { pendingGuestConnection = false; });
      connection.on("close", () => { pendingGuestConnection = false; });
      attachConnection(connection, { role: "guest", sessionId: invitation.sessionId, remotePeerId: invitation.hostPeerId });
    } catch (error) {
      pendingGuestConnection = false;
      onError({ code: "peer_retry_failed", error });
    }
  }
  function startGuestReconnect() {
    if (reconnectTimer !== null || activeRole !== "guest") return;
    attemptGuestReconnect();
    reconnectTimer = setIntervalFn(attemptGuestReconnect, RECONNECT_INTERVAL_MS);
  }
  function resume() {
    if (!activeRole || !session || session.getSnapshot().state !== "disconnected") return false;
    ensureSignaling();
    if (activeRole === "guest") {
      if (reconnectTimer === null) startGuestReconnect();
      else attemptGuestReconnect();
    }
    return true;
  }
  function handleIncoming(connection) {
    const validChannel = connection?.label === NETWORK_CONTROL_CHANNEL || connection?.label === NETWORK_REALTIME_CHANNEL;
    if (!invitation || (!expectedGuestPeerId && invitation.expiresAt <= now())
      || !validChannel || !connection?.peer
      || connection.metadata?.version !== 1
      || connection.metadata?.sessionId !== invitation.sessionId
      || connection.metadata?.token !== invitation.token
      || connection.peer !== expectedGuestPeerId && expectedGuestPeerId !== null
      || connection.peer === localPeerId) {
      try { connection?.close(); } catch {}
      return;
    }
    if (!expectedGuestPeerId) expectedGuestPeerId = connection.peer;
    if (connection.label === NETWORK_REALTIME_CHANNEL) {
      attachRealtimeConnection(connection, { sessionId: invitation.sessionId, remotePeerId: expectedGuestPeerId });
    } else {
      attachConnection(connection, { role: "host", sessionId: invitation.sessionId, remotePeerId: expectedGuestPeerId });
    }
  }
  async function openPeer() {
    peer = transport.createPeer();
    const currentPeer = peer;
    peer.on("error", (error) => {
      onError({ code: "peer_error", error });
      if (currentPeer.destroyed && peer === currentPeer) {
        clearGrace();
        clearConnectionTimer();
        clearReconnect();
        session?.close("peer_destroyed", false);
        session = null;
        invitation = null;
        expectedGuestPeerId = null;
        peer = null;
        localPeerId = null;
        report("disconnected", { reason: "peer_destroyed" });
      }
    });
    peer.on("close", () => {
      if (peer !== currentPeer || !activeRole) return;
      clearGrace();
      clearConnectionTimer();
      clearReconnect();
      session?.close("peer_destroyed", false);
      session = null;
      invitation = null;
      expectedGuestPeerId = null;
      peer = null;
      localPeerId = null;
      report("disconnected", { reason: "peer_destroyed" });
    });
    peer.on("disconnected", () => {
      reconnectingSignal = false;
      report("reconnecting", { reason: "signaling_disconnected" });
      ensureSignaling();
    });
    peer.on("open", () => {
      reconnectingSignal = false;
      if (activeRole === "guest" && session?.getSnapshot().state === "disconnected") attemptGuestReconnect();
    });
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
      invitation = createInvitation({ hostPeerId, now, ...(ttlMs === undefined ? {} : { ttlMs }) });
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
      invitation = parseInvitation(code, { now });
      await openPeer();
      const connection = transport.connect(peer, invitation.hostPeerId, {
        version: 1, sessionId: invitation.sessionId, token: invitation.token,
      });
      attachConnection(connection, { role: "guest", sessionId: invitation.sessionId, remotePeerId: invitation.hostPeerId });
      startRealtimeRetry();
      return { ok: true, sessionId: invitation.sessionId, localPlayerSlot: "player-2" };
    } catch (error) {
      onError({ code: "guest_setup_failed", error });
      await cancel();
      return { ok: false, error: error?.message || "guest_setup_failed" };
    }
  }
  async function cancel() {
    clearGrace();
    clearRealtimeRetry();
    closeRealtime();
    clearConnectionTimer();
    clearReconnect();
    if (session) { session.close("lobby_cancelled"); session = null; }
    invitation = null;
    expectedGuestPeerId = null;
    destroyPeer();
    activeRole = null;
    report("idle");
  }
  function sendRealtime(type, payload) {
    if (!session || session.getSnapshot().state !== "connected" || !realtimeConnection?.open
      || !["player_snapshot", "entity_snapshot"].includes(type)) return false;
    const channel = realtimeConnection.dataChannel;
    if (Number.isFinite(channel?.bufferedAmount) && channel.bufferedAmount > 64 * 1024) return false;
    try {
      // Old v7 clients reject unknown optional presentation keys. Keep the
      // baseline fields on their realtime channel; new peers opt in at hello.
      if(type==="entity_snapshot"&&!session.getSnapshot().supportsNewPresentation){
        const {visualPhase,attackClip,attackTime,voiceCue,voiceCueSeq,...legacy}=payload;payload=legacy;
      }
      const message = createNetworkMessage({
        type, sessionId: session.getSnapshot().sessionId, senderId: localPeerId,
        sequence: realtimeSequence++, sentAt: now(), payload,
      });
      realtimeConnection.send(message);
      return true;
    } catch (error) {
      onError({ code: "realtime_send_failed", error });
      return false;
    }
  }
  function getSnapshot() {
    return Object.freeze({ role: activeRole, localPeerId, session: session?.getSnapshot() ?? null,
      invitation: invitation ? { sessionId: invitation.sessionId, code: activeRole === "host" ? invitation.code : null } : null,
      localPlayerSlot: activeRole === "host" ? "player-1" : activeRole === "guest" ? "player-2" : null });
  }
  function send(type, payload) {
    if (!session || session.getSnapshot().state !== "connected") return false;
    if(!session.getSnapshot().supportsNewPresentation&&(
      type.startsWith("supply_")||type==="radio_request"||type==="radio_event"||
      ((type==="puzzle_request"||type==="puzzle_state")&&payload?.puzzleId==="lumen-relay-02")
    ))return false;
    return session.send(type, payload);
  }
  return Object.freeze({ host, join, cancel, resume, send, sendRealtime, getSnapshot });
}
