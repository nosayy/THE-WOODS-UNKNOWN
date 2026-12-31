const METERED_CREDENTIAL_API_KEY = "ff67afc6bf4903a0b16f04e9a8d3352f607c";
const METERED_CREDENTIALS_URL = "https://the-woods-unknown.metered.live/api/v1/turn/credentials";

export async function fetchTurnIceServers({ fetchImpl = globalThis.fetch } = {}) {
  if (typeof fetchImpl !== "function") throw new Error("TURN fetch is unavailable.");
  const url = new URL(METERED_CREDENTIALS_URL);
  url.searchParams.set("apiKey", METERED_CREDENTIAL_API_KEY);
  const response = await fetchImpl(url.toString(), { method: "GET", headers: { Accept: "application/json" } });
  if (!response?.ok) throw new Error(`Metered TURN request failed: HTTP ${response?.status ?? "unknown"}`);
  const iceServers = await response.json();
  if (!Array.isArray(iceServers) || iceServers.length === 0
    || !iceServers.some((server) => server && typeof server.urls === "string" && server.urls.startsWith("turn"))) {
    throw new Error("Metered returned an invalid ICE server configuration.");
  }
  return iceServers;
}
