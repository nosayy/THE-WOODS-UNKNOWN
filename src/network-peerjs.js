// PeerJS adapter kept separate from gameplay and from the session protocol.
export const NETWORK_CONTROL_CHANNEL = "twu-control-v6";
export const NETWORK_REALTIME_CHANNEL = "twu-realtime-v6";

export function createPeerJsTransport({ Peer, peerOptions = {} } = {}) {
  if (typeof Peer !== "function" || peerOptions === null || typeof peerOptions !== "object") throw new TypeError("PeerJS musí byť dodaný ako konštruktor Peer.");
  function createPeer(overrides = {}) {
    if (overrides === null || typeof overrides !== "object") throw new TypeError("Neplatné nastavenia PeerJS.");
    const hasIceConfig = Object.prototype.hasOwnProperty.call(peerOptions, "config") || Object.prototype.hasOwnProperty.call(overrides, "config");
    const options = { ...peerOptions, ...overrides };
    if (hasIceConfig) options.config = { ...(peerOptions.config ?? {}), ...(overrides.config ?? {}) };
    else delete options.config;
    return new Peer(undefined, options);
  }
  function connect(peer, remotePeerId, metadata) {
    if (!peer || typeof peer.connect !== "function" || typeof remotePeerId !== "string"
      || !/^[A-Za-z0-9_-]{8,128}$/.test(remotePeerId)
      || (metadata !== undefined && (!metadata || typeof metadata !== "object" || Array.isArray(metadata)))) throw new TypeError("Neplatný PeerJS cieľ.");
    return peer.connect(remotePeerId, { label: NETWORK_CONTROL_CHANNEL, serialization: "json", reliable: true, ...(metadata === undefined ? {} : { metadata }) });
  }
  function connectRealtime(peer, remotePeerId, metadata) {
    if (!peer || typeof peer.connect !== "function" || typeof remotePeerId !== "string"
      || !/^[A-Za-z0-9_-]{8,128}$/.test(remotePeerId)
      || (metadata !== undefined && (!metadata || typeof metadata !== "object" || Array.isArray(metadata)))) {
      throw new TypeError("Neplatný cieľ realtime kanála.");
    }
    // PeerJS reliable:false creates an unordered RTCDataChannel. No retransmit
    // limit is set, so delivery remains reliable; stale ticks are filtered by receivers.
    return peer.connect(remotePeerId, {
      label: NETWORK_REALTIME_CHANNEL,
      serialization: "json",
      reliable: false,
      ...(metadata === undefined ? {} : { metadata }),
    });
  }
  function onIncoming(peer, handler) {
    if (!peer || typeof peer.on !== "function" || typeof handler !== "function") throw new TypeError("Neplatný PeerJS listener.");
    peer.on("connection", handler);
    return () => {
      if (typeof peer.off === "function") peer.off("connection", handler);
      else if (typeof peer.removeListener === "function") peer.removeListener("connection", handler);
    };
  }
  function destroy(peer) { if (peer && typeof peer.destroy === "function") peer.destroy(); }
  return Object.freeze({ createPeer, connect, connectRealtime, onIncoming, destroy });
}
