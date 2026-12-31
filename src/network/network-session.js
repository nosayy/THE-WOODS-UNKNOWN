import { createNetworkMessage, validateNetworkMessage,NETWORK_PROTOCOL_VERSION } from "./network-protocol.js";

const DEFAULTS = Object.freeze({
  heartbeatIntervalMs: 3000,
  heartbeatTimeoutMs: 10000,
  handshakeTimeoutMs: 12000,
  maxBufferedBytes: 256 * 1024,
});
const VALID_ROLES = new Set(["host", "guest"]);

export function createNetworkSession({
  sessionId, localPeerId, remotePeerId, role, displayName = "",
  heartbeatIntervalMs = DEFAULTS.heartbeatIntervalMs,
  heartbeatTimeoutMs = DEFAULTS.heartbeatTimeoutMs,
  handshakeTimeoutMs = DEFAULTS.handshakeTimeoutMs,
  maxBufferedBytes = DEFAULTS.maxBufferedBytes,
  now = () => Date.now(),
  setIntervalFn = (callback, delay) => globalThis.setInterval(callback, delay),
  clearIntervalFn = (handle) => globalThis.clearInterval(handle),
  onStatus = () => {}, onMessage = () => {}, onError = () => {},
} = {}) {
  const validId = (value) => typeof value === "string" && /^[A-Za-z0-9_-]{8,128}$/.test(value);
  if (!validId(sessionId) || sessionId.length > 64 || !validId(localPeerId) || !validId(remotePeerId)
    || localPeerId === remotePeerId || !VALID_ROLES.has(role)
    || ![heartbeatIntervalMs, heartbeatTimeoutMs, handshakeTimeoutMs, maxBufferedBytes].every(Number.isFinite)
    || heartbeatIntervalMs < 500 || heartbeatTimeoutMs <= heartbeatIntervalMs
    || handshakeTimeoutMs < heartbeatIntervalMs || maxBufferedBytes < 1024
    || typeof now !== "function" || typeof setIntervalFn !== "function"
    || typeof clearIntervalFn !== "function" || typeof onStatus !== "function"
    || typeof onMessage !== "function" || typeof onError !== "function") {
    throw new TypeError("Neplatná konfigurácia sieťovej relácie.");
  }

  let state = "idle";
  let connection = null;
  let detachListeners = null;
  let timer = null;
  let sequence = 0;
  let lastRemoteSequence = -1;
  let heartbeatNonce = 0;
  let lastHeartbeatAckAt = 0;
  const pendingHeartbeats = new Set();
  let lastReceivedAt = 0;
  let openedAt = 0;
  let remoteHello = false;
  let remotePlayerSlot = null;
  let supportsNewPresentation=false;
  let localHelloAck = false;
  let closeReason = null;
  let generation = 0;

  function setState(next, detail = null) {
    if (state === next) return;
    state = next;
    onStatus(Object.freeze({ state, detail, at: now(), generation }));
  }
  function stopTimer() {
    if (timer !== null) clearIntervalFn(timer);
    timer = null;
  }
  function resetChannelState() {
    sequence = 0;
    lastRemoteSequence = -1;
    heartbeatNonce = 0;
    lastHeartbeatAckAt = 0;
    pendingHeartbeats.clear();
    lastReceivedAt = 0;
    openedAt = 0;
    remoteHello = false;
    remotePlayerSlot = null;supportsNewPresentation=false;
    localHelloAck = false;
  }
  function send(type, payload = {}) {
    if (!connection?.open) return false;
    const channel = connection.dataChannel;
    if (Number.isFinite(channel?.bufferedAmount) && channel.bufferedAmount > maxBufferedBytes) {
      onError({ code: "backpressure", state, bufferedAmount: channel.bufferedAmount });
      return false;
    }
    const message = createNetworkMessage({
      type, sessionId, senderId: localPeerId, sequence: sequence++, sentAt: now(), payload,
    });
    try {
      connection.send(message);
      if (type === "heartbeat") {
        pendingHeartbeats.add(payload.nonce);
        while (pendingHeartbeats.size > 4) pendingHeartbeats.delete(pendingHeartbeats.values().next().value);
      }
      return true;
    } catch (error) {
      onError({ code: "send_failed", error });
      return false;
    }
  }
  function retireConnection(closeTransport) {
    const previous = connection;
    connection = null;
    stopTimer();
    const detach = detachListeners;
    detachListeners = null;
    detach?.();
    if (closeTransport && previous) {
      try { previous.close(); } catch (error) { onError({ code: "close_failed", error }); }
    }
  }
  function suspend(reason = "connection_lost", closeTransport = false) {
    if (state === "closed" || state === "disconnected") return;
    // Release the old channel before notifying the lobby: a reconnect can
    // synchronously attach its replacement in the status callback.
    retireConnection(closeTransport);
    if (state === "closed") return;
    resetChannelState();
    setState("disconnected", reason);
  }
  function disconnect(reason = "connection_lost") {
    suspend(reason, true);
  }
  function close(reason = "closed", notifyRemote = true) {
    if (state === "closed") return;
    closeReason = reason;
    if (notifyRemote && connection?.open) send("leave", { reason: String(reason).slice(0, 120) });
    retireConnection(true);
    resetChannelState();
    setState("closed", reason);
  }
  function handleMessage(raw, source) {
    if (source !== connection || state === "closed") return;
    const validation = validateNetworkMessage(raw);
    if (!validation.ok) {
      onError({ code: "invalid_message", reason: validation.error });
      if (validation.error === "protocol_mismatch") close("protocol_mismatch");
      return;
    }
    const message = validation.message;
    if (message.sessionId !== sessionId || message.senderId !== remotePeerId) {
      onError({ code: "identity_mismatch" });
      return;
    }
    if (message.sequence <= lastRemoteSequence) {
      onError({ code: "replayed_or_out_of_order_message" });
      return;
    }
    lastRemoteSequence = message.sequence;
    lastReceivedAt = now();

    if (message.type === "hello") {
      if (message.payload.role === role) { close("role_conflict"); return; }
      const expectedRemoteSlot = role === "host" ? "player-2" : "player-1";
      if (message.payload.playerSlot !== expectedRemoteSlot) {
        send("hello_ack", { accepted: false, reason: "player_slot_mismatch" });
        close("player_slot_mismatch");
        return;
      }
      remotePlayerSlot = message.payload.playerSlot;
      supportsNewPresentation=typeof message.payload.displayName==="string"&&message.payload.displayName.endsWith(" [TWU8]");
      remoteHello = true;
      send("hello_ack", { accepted: true });
      if (localHelloAck) setState("connected", { remoteRole: message.payload.role, remotePlayerSlot, displayName: message.payload.displayName ?? "" });
      return;
    }
    if (message.type === "hello_ack") {
      if (!message.payload.accepted) { close(message.payload.reason || "rejected"); return; }
      localHelloAck = true;
      if (remoteHello) setState("connected", { remotePlayerSlot });
      return;
    }
    if (message.type === "heartbeat") { send("heartbeat_ack", { nonce: message.payload.nonce }); return; }
    if (message.type === "heartbeat_ack") {
      if (pendingHeartbeats.delete(message.payload.nonce)) {
        lastHeartbeatAckAt = now();
        if (state === "degraded" && remoteHello && localHelloAck) setState("connected");
      }
      return;
    }
    if (message.type === "leave") { close(message.payload.reason || "remote_left", false); return; }
    onMessage(message);
  }
  function startMonitor(source, isCurrent) {
    if (!isCurrent()) return;
    stopTimer();
    timer = setIntervalFn(() => {
      if (!isCurrent() || state === "closed" || state === "disconnected") return;
      if (!source.open) { disconnect("connection_closed"); return; }
      const currentTime = now();
      if (state !== "connected" && state !== "degraded") {
        if (currentTime - openedAt > handshakeTimeoutMs) disconnect("handshake_timeout");
        return;
      }
      const silence = currentTime - lastHeartbeatAckAt;
      if (silence > heartbeatTimeoutMs) { disconnect("heartbeat_timeout"); return; }
      if (silence > heartbeatIntervalMs * 2 && state === "connected") setState("degraded", "heartbeat_delayed");
      if (isCurrent()) send("heartbeat", { nonce: heartbeatNonce++ });
    }, heartbeatIntervalMs);
  }
  function attach(nextConnection) {
    if (!["idle", "disconnected"].includes(state) || !nextConnection
      || typeof nextConnection.on !== "function" || typeof nextConnection.send !== "function"
      || typeof nextConnection.close !== "function") {
      throw new TypeError("Neplatné alebo už použité dátové spojenie.");
    }
    generation += 1;
    connection = nextConnection;
    resetChannelState();
    const source = nextConnection, sourceGeneration = generation;
    const isCurrent = () => source === connection && sourceGeneration === generation && state !== "closed";
    let opened = false;
    const onOpen = () => {
      if (!isCurrent() || opened) return;
      opened = true;
      openedAt = now();
      lastReceivedAt = openedAt;
      lastHeartbeatAckAt = openedAt;
      send("hello", { role, displayName: String(displayName).slice(0, 24), playerSlot: role === "host" ? "player-1" : "player-2" });
      startMonitor(source, isCurrent);
    };
    const onData = message => { if (isCurrent()) handleMessage(message, source); };
    const onClose = () => { if (isCurrent()) suspend("connection_closed"); };
    const onConnectionError = error => {
      if (!isCurrent()) return;
      onError({ code: "connection_error", error });
      if (!isCurrent()) return;
      if (state === "connecting" && !source.open) disconnect("connection_error");
      else if (state !== "closed") setState("degraded", "connection_error");
    };
    const bindings = [["open", onOpen], ["data", onData], ["close", onClose], ["error", onConnectionError]];
    detachListeners = () => {
      const remove = source.off ?? source.removeListener;
      if (typeof remove === "function") for (const [event, handler] of bindings) remove.call(source, event, handler);
    };
    for (const [event, handler] of bindings) source.on(event, handler);
    setState("connecting");
    if (source.open) onOpen();
    return api;
  }
  const api = Object.freeze({
    attach, send, close, disconnect,
    getSnapshot: () => Object.freeze({
      state, sessionId, localPeerId, remotePeerId, role, lastReceivedAt, closeReason,
      remotePlayerSlot, localPlayerSlot: role === "host" ? "player-1" : "player-2",
      protocolVersion: NETWORK_PROTOCOL_VERSION, generation,supportsNewPresentation,
    }),
  });
  return api;
}
