const DEFAULT_PATH = "/api/lobby/invitations";

export function createLobbyApi({ baseUrl = "", fetchImpl = globalThis.fetch, basePath = DEFAULT_PATH } = {}) {
  if (typeof fetchImpl !== "function" || typeof baseUrl !== "string"
    || typeof basePath !== "string" || !basePath.startsWith("/")) {
    throw new TypeError("Neplatná konfigurácia lobby API.");
  }
  const root = baseUrl.replace(/\/$/, "");

  async function request(path, { method = "POST", body, headers = {} } = {}) {
    let response;
    try {
      response = await fetchImpl(`${root}${path}`, {
        method,
        headers: { ...(body === undefined ? {} : { "content-type": "application/json" }), ...headers },
        cache: "no-store",
        credentials: "omit",
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
    } catch (error) {
      return { ok: false, error: "network_unavailable", cause: error };
    }
    let payload;
    try { payload = await response.json(); }
    catch { return { ok: false, error: "invalid_server_response" }; }
    if (!response.ok || !payload || payload.ok !== true) {
      return { ok: false, error: typeof payload?.error === "string" ? payload.error : "request_failed", status: response.status };
    }
    return payload;
  }

  return Object.freeze({
    createInvitation: ({ hostPeerId, ttlSeconds } = {}) => request(basePath, {
      body: { hostPeerId, ...(ttlSeconds === undefined ? {} : { ttlSeconds }) },
    }),
    redeemInvitation: ({ code, guestPeerId } = {}) => request(`${basePath}/redeem`, {
      body: { code, guestPeerId },
    }),
    getInvitationStatus: ({ sessionId, ownerToken } = {}) => request(`${basePath}/${encodeURIComponent(sessionId ?? "")}`, {
      method: "GET",
      headers: { authorization: `Bearer ${ownerToken ?? ""}` },
    }),
    revokeInvitation: ({ sessionId, ownerToken } = {}) => request(basePath, {
      method: "DELETE", body: { sessionId, ownerToken },
    }),
  });
}
