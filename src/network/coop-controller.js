import { createInvitation, parseInvitation } from "./invite-code.js";
import { createNetworkSession } from "./network-session.js";
import { createPeerJsTransport, NETWORK_CONTROL_CHANNEL, NETWORK_REALTIME_CHANNEL } from "./network-peerjs.js";
import { createNetworkMessage, validateNetworkMessage } from "./network-protocol.js";

const PEER_OPEN_TIMEOUT_MS = 15_000;
const CONNECTION_OPEN_TIMEOUT_MS = 20_000;
const RECONNECT_GRACE_MS = 30_000;
const RECONNECT_INTERVAL_MS = 2_000;

function removeBindings(target, bindings) {
  const remove = target.off ?? target.removeListener;
  if (typeof remove === "function") for (const [event, handler] of bindings) remove.call(target, event, handler);
}
function listenOnce(target, eventName, timeoutMs, setTimeoutFn, clearTimeoutFn, signal) {
  return new Promise((resolve, reject) => {
    let timer, done = false;
    const finish = (fn, value) => {
      if (done) return;
      done = true;
      if (timer !== undefined) clearTimeoutFn(timer);
      removeBindings(target, bindings);
      signal?.removeEventListener("abort", onAbort);
      fn(value);
    };
    const onEvent = value => finish(resolve, value);
    const onError = error => finish(reject, error instanceof Error ? error : new Error("PeerJS sa nepodarilo pripojiť."));
    const onClose = () => finish(reject, new Error("peer_destroyed"));
    const onAbort = () => finish(reject, new Error("lobby_cancelled"));
    const bindings = [[eventName, onEvent], ["error", onError], ["close", onClose]];
    if (signal?.aborted) { onAbort(); return; }
    for (const [event, handler] of bindings) target.on(event, handler);
    signal?.addEventListener("abort", onAbort, { once: true });
    timer = setTimeoutFn(() => finish(reject, new Error("Vypršal čas na vytvorenie PeerJS spojenia.")), timeoutMs);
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
  let peerCleanup = null;
  let peerOpenAbort = null;
  let operationGeneration = 0;
  let session = null;
  let invitation = null;
  let expectedGuestPeerId = null;
  let localPeerId = null;
  let activeRole = null;
  let graceTimer = null;
  let connectionTimer = null;
  let connectionDeadline = null;
  let graceDeadline = null;
  let reconnectTimer = null;
  let reconnectDeadline = null;
  let reconnectingSignal = false;
  let pendingGuestConnection = false;
  let realtimeConnection = null;
  let realtimeCleanup = null;
  let realtimeOpenTimer = null;
  let realtimeOpenDeadline = null;
  let realtimeSequence = 0;
  let lastRealtimeSequence = -1;
  let realtimeRetryTimer = null;
  let realtimeRetryDeadline = null;
  let pendingRealtimeConnection = false;

  function report(state, detail = {}) {
    onStatus(Object.freeze({ state, role: activeRole, localPeerId, ...detail }));
  }
  function clearConnectionTimer() {
    connectionDeadline = null;
    if (connectionTimer !== null) clearTimeoutFn(connectionTimer);
    connectionTimer = null;
  }
  function clearGrace() {
    graceDeadline = null;
    if (graceTimer !== null) clearTimeoutFn(graceTimer);
    graceTimer = null;
  }
  function clearRealtimeRetry() {
    realtimeRetryDeadline = null;
    if (realtimeRetryTimer !== null) clearIntervalFn(realtimeRetryTimer);
    realtimeRetryTimer = null;
  }
  function clearRealtimeOpenTimer() {
    realtimeOpenDeadline = null;
    if (realtimeOpenTimer !== null) clearTimeoutFn(realtimeOpenTimer);
    realtimeOpenTimer = null;
  }
  function closeRealtime(closeTransport = true) {
    const previous = realtimeConnection;
    realtimeConnection = null;
    pendingRealtimeConnection = false;
    clearRealtimeOpenTimer();
    const detach = realtimeCleanup;
    realtimeCleanup = null;
    detach?.();
    realtimeSequence = 0;
    lastRealtimeSequence = -1;
    if (closeTransport && previous) {
      try { previous.close(); } catch (error) { onError({ code: "realtime_close_failed", error }); }
    }
  }
  function clearReconnect() {
    reconnectDeadline = null;
    if (reconnectTimer !== null) clearIntervalFn(reconnectTimer);
    reconnectTimer = null;
    pendingGuestConnection = false;
  }
  function destroyPeer() {
    clearReconnect();
    clearRealtimeRetry();
    closeRealtime();
    const previousPeer = peer, detach = peerCleanup, abort = peerOpenAbort;
    peer = null;
    peerCleanup = null;
    peerOpenAbort = null;
    localPeerId = null;
    reconnectingSignal = false;
    detach?.();
    abort?.abort();
    if (previousPeer && !previousPeer.destroyed) {
      try { transport.destroy(previousPeer); } catch (error) { onError({ code: "peer_destroy_failed", error }); }
    }
  }
  function clearSession(reason, notifyRemote = false) {
    clearGrace();
    clearConnectionTimer();
    clearReconnect();
    clearRealtimeRetry();
    closeRealtime();
    const previous = session;
    session = null; // suppress the old session's terminal status callback
    invitation = null;
    expectedGuestPeerId = null;
    previous?.close(reason, notifyRemote);
    destroyPeer();
  }
  function endTerminalSession(reason) {
    operationGeneration += 1;
    clearSession(reason);
    report("disconnected", { reason });
  }
  function endExpiredSession() {
    endTerminalSession("reconnect_grace_expired");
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
    if (realtimeConnection === connection) return true;
    if (realtimeConnection) {
      if (realtimeConnection.open) { try { connection.close(); } catch {} return false; }
      closeRealtime();
    }
    realtimeConnection = connection;
    realtimeSequence = 0;
    lastRealtimeSequence = -1;
    const source = connection;
    const onData = raw => {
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
    };
    const onOpen = () => {
      if (source !== realtimeConnection) return;
      pendingRealtimeConnection = false;
      clearRealtimeOpenTimer();
      clearRealtimeRetry();
    };
    const onClose = () => {
      if (source !== realtimeConnection) return;
      closeRealtime(false);
      startRealtimeRetry();
    };
    const onRealtimeError = error => {
      if (source !== realtimeConnection) return;
      onError({ code: "realtime_connection_error", error });
      if (source === realtimeConnection && !source.open) {
        closeRealtime();
        startRealtimeRetry();
      }
    };
    const bindings = [["data",onData],["open",onOpen],["close",onClose],["error",onRealtimeError]];
    realtimeCleanup = () => removeBindings(source, bindings);
    for (const [event, handler] of bindings) source.on(event, handler);
    if (source.open) onOpen();
    else {
      clearRealtimeOpenTimer();
      const deadline = realtimeOpenDeadline = {};
      realtimeOpenTimer = setTimeoutFn(() => {
        if (deadline !== realtimeOpenDeadline || source !== realtimeConnection || source.open) return;
        closeRealtime();
        startRealtimeRetry();
      }, CONNECTION_OPEN_TIMEOUT_MS);
    }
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
      const attached = attachRealtimeConnection(connection, { sessionId: invitation.sessionId, remotePeerId: invitation.hostPeerId });
      if (!attached) pendingRealtimeConnection = false;
      return attached;
    } catch (error) {
      pendingRealtimeConnection = false;
      onError({ code: "realtime_connect_failed", error });
      return false;
    }
  }
  function startRealtimeRetry() {
    if (activeRole !== "guest" || session?.getSnapshot().state !== "connected" || realtimeConnection?.open) return;
    if (realtimeRetryTimer === null) {
      const currentSession = session, deadline = realtimeRetryDeadline = {};
      realtimeRetryTimer = setIntervalFn(() => {
        if (deadline === realtimeRetryDeadline && session === currentSession) attemptRealtimeConnection();
      }, RECONNECT_INTERVAL_MS);
    }
    attemptRealtimeConnection();
  }
  function watchConnectionOpen(currentSession) {
    if (session !== currentSession) return;
    clearConnectionTimer();
    if (currentSession.getSnapshot().state !== "connecting") return;
    const generation = currentSession.getSnapshot().generation;
    const deadline = connectionDeadline = {};
    connectionTimer = setTimeoutFn(() => {
      const snapshot = currentSession.getSnapshot();
      if (deadline !== connectionDeadline || session !== currentSession || snapshot.generation !== generation || !["connecting", "degraded"].includes(snapshot.state)) return;
      currentSession.disconnect("connection_timeout");
    }, CONNECTION_OPEN_TIMEOUT_MS);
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
      const currentSession = session;
      currentSession.attach(connection);
      watchConnectionOpen(currentSession);
      return true;
    }
    const currentSession = createNetworkSession({
      sessionId, localPeerId, remotePeerId, role,
      displayName: role === "host" ? "Hostiteľ [TWU8]" : "Hosť [TWU8]",
      now, setIntervalFn, clearIntervalFn,
      onStatus: (snapshot) => {
        if (session !== currentSession) return;
        if (snapshot.state === "connected") {
          clearConnectionTimer();
          clearGrace();
          clearReconnect();
          report("connected", { sessionId, remotePeerId, localPlayerSlot: role === "host" ? "player-1" : "player-2",
            remotePlayerSlot: snapshot.detail?.remotePlayerSlot ?? (role === "host" ? "player-2" : "player-1"),
            connectionGeneration: snapshot.generation,supportsNewPresentation:currentSession.getSnapshot().supportsNewPresentation });
          if (role === "guest") startRealtimeRetry();
        } else if (snapshot.state === "disconnected") {
          clearConnectionTimer();
          pendingGuestConnection = false;
          clearRealtimeRetry();
          closeRealtime();
          report("reconnecting", { sessionId, remotePeerId, reason: snapshot.detail, gracePeriodMs: RECONNECT_GRACE_MS });
          if (session !== currentSession) return;
          if (graceTimer === null) {
            const deadline = graceDeadline = {};
            graceTimer = setTimeoutFn(() => {
              if (deadline === graceDeadline && session === currentSession) endExpiredSession();
            }, RECONNECT_GRACE_MS);
          }
          if (role === "guest") startGuestReconnect();
          else ensureSignaling();
        } else if (snapshot.state === "closed") {
          endTerminalSession(snapshot.detail ?? "connection_closed");
        } else {
          report(snapshot.state === "connecting" && snapshot.generation > 1 ? "reconnecting" : "connecting",
            { sessionId, remotePeerId, localPlayerSlot: role === "host" ? "player-1" : "player-2" });
        }
      },
      onError,
      onMessage,
    });
    session = currentSession;
    currentSession.attach(connection);
    watchConnectionOpen(currentSession);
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
      if (!attachConnection(connection, { role: "guest", sessionId: invitation.sessionId, remotePeerId: invitation.hostPeerId })) pendingGuestConnection = false;
    } catch (error) {
      pendingGuestConnection = false;
      onError({ code: "peer_retry_failed", error });
    }
  }
  function startGuestReconnect() {
    if (reconnectTimer !== null || activeRole !== "guest") return;
    const currentSession = session, deadline = reconnectDeadline = {};
    reconnectTimer = setIntervalFn(() => {
      if (deadline === reconnectDeadline && session === currentSession) attemptGuestReconnect();
    }, RECONNECT_INTERVAL_MS);
    attemptGuestReconnect();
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
  async function openPeer(operation) {
    const currentPeer = peer = transport.createPeer();
    const abort = peerOpenAbort = new AbortController();
    const isCurrent = () => peer === currentPeer && operationGeneration === operation;
    const onPeerError = error => {
      if (!isCurrent()) return;
      onError({ code: "peer_error", error });
      if (isCurrent() && currentPeer.destroyed) endTerminalSession("peer_destroyed");
    };
    const onPeerClose = () => { if (isCurrent()) endTerminalSession("peer_destroyed"); };
    const onPeerDisconnected = () => {
      if (!isCurrent()) return;
      reconnectingSignal = false;
      report("reconnecting", { reason: "signaling_disconnected" });
      if (isCurrent()) ensureSignaling();
    };
    const onPeerOpen = () => {
      if (!isCurrent()) return;
      reconnectingSignal = false;
      if (activeRole === "guest" && session?.getSnapshot().state === "disconnected") attemptGuestReconnect();
    };
    const bindings = [["error",onPeerError],["close",onPeerClose],["disconnected",onPeerDisconnected],["open",onPeerOpen]];
    peerCleanup = () => removeBindings(currentPeer, bindings);
    for (const [event, handler] of bindings) currentPeer.on(event, handler);
    const id = currentPeer.open && currentPeer.id ? currentPeer.id : await listenOnce(currentPeer, "open", PEER_OPEN_TIMEOUT_MS, setTimeoutFn, clearTimeoutFn, abort.signal);
    if (!isCurrent()) throw new Error("lobby_cancelled");
    peerOpenAbort = null;
    if (typeof id !== "string" || !/^[A-Za-z0-9_-]{8,128}$/.test(id)) throw new Error("PeerJS vrátil neplatný identifikátor zariadenia.");
    localPeerId = id;
    return id;
  }
  async function host({ ttlMs } = {}) {
    cancel();
    const operation = operationGeneration;
    activeRole = "host";
    report("starting");
    if (operation !== operationGeneration) return { ok:false,error:"lobby_cancelled" };
    try {
      const idPromise = openPeer(operation);
      const currentPeer = peer;
      if (currentPeer) {
        const detachIncoming = transport.onIncoming(currentPeer, connection => {
          if (peer === currentPeer && operationGeneration === operation) handleIncoming(connection);
          else try { connection?.close(); } catch {}
        });
        const detachPeer = peerCleanup;
        peerCleanup = () => { detachIncoming(); detachPeer?.(); };
      }
      const hostPeerId = await idPromise;
      if (operation !== operationGeneration) return { ok:false,error:"lobby_cancelled" };
      const created = invitation = createInvitation({ hostPeerId, now, ...(ttlMs === undefined ? {} : { ttlMs }) });
      report("waiting", { code: created.code, expiresAt: created.expiresAt, sessionId: created.sessionId });
      return operation === operationGeneration ? { ok: true, code: created.code, expiresAt: created.expiresAt, sessionId: created.sessionId, localPlayerSlot: "player-1" } : { ok:false,error:"lobby_cancelled" };
    } catch (error) {
      if (operation !== operationGeneration) return { ok:false,error:"lobby_cancelled" };
      onError({ code: "host_setup_failed", error });
      await cancel();
      return { ok: false, error: error?.message || "host_setup_failed" };
    }
  }
  async function join({ code } = {}) {
    cancel();
    const operation = operationGeneration;
    activeRole = "guest";
    report("starting");
    if (operation !== operationGeneration) return { ok:false,error:"lobby_cancelled" };
    try {
      invitation = parseInvitation(code, { now });
      await openPeer(operation);
      if (operation !== operationGeneration) return { ok:false,error:"lobby_cancelled" };
      const connection = transport.connect(peer, invitation.hostPeerId, {
        version: 1, sessionId: invitation.sessionId, token: invitation.token,
      });
      attachConnection(connection, { role: "guest", sessionId: invitation.sessionId, remotePeerId: invitation.hostPeerId });
      if (operation !== operationGeneration) return { ok:false,error:"lobby_cancelled" };
      return { ok: true, sessionId: invitation.sessionId, localPlayerSlot: "player-2" };
    } catch (error) {
      if (operation !== operationGeneration) return { ok:false,error:"lobby_cancelled" };
      onError({ code: "guest_setup_failed", error });
      await cancel();
      return { ok: false, error: error?.message || "guest_setup_failed" };
    }
  }
  async function cancel() {
    operationGeneration += 1;
    clearSession("lobby_cancelled", true);
    activeRole = null;
    report("idle");
  }
  function sendRealtime(type, payload) {
    if (!session || session.getSnapshot().state !== "connected" || !realtimeConnection?.open
      || !["player_snapshot", "entity_snapshot"].includes(type)) return false;
    const channel = realtimeConnection.dataChannel;
    if (Number.isFinite(channel?.bufferedAmount) && channel.bufferedAmount > 64 * 1024) return false;
    try {
      // Peers without the optional presentation capability may reject its keys. Keep the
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
