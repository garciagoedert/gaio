// Twitch Helix API helper for live streams by game name.
let cachedToken = null;
let tokenExpires = 0;

async function getToken(clientId, clientSecret, request = fetch) {
  if (cachedToken && Date.now() < tokenExpires) return cachedToken;
  const auth = await request("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    cache: "no-store",
    signal: AbortSignal.timeout(6000),
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "client_credentials",
    }),
  });
  if (!auth.ok) throw new Error("Twitch OAuth failed");
  const data = await auth.json();
  if (!data.access_token) throw new Error("Missing Twitch access token");
  cachedToken = data.access_token;
  tokenExpires = Date.now() + 1000 * Math.max(60, Number(data.expires_in || 60) - 60);
  return cachedToken;
}

function normalizeStream(s) {
  const thumb = typeof s.thumbnail_url === "string"
    ? s.thumbnail_url.replace("{width}", "440").replace("{height}", "248")
    : null;
  return {
    id: String(s.id || ""),
    login: s.user_login || "",
    name: s.user_name || s.user_login || "",
    title: s.title || "",
    viewers: Number(s.viewer_count || 0),
    language: s.language || "",
    thumbnail: thumb,
    startedAt: s.started_at || null,
  };
}

export function createStreamsLoader(request = fetch) {
  const cache = new Map();

  return async function loadStreams(env, rawGame = "") {
    const clientId = env.TWITCH_CLIENT_ID;
    const clientSecret = env.TWITCH_CLIENT_SECRET;
    if (!clientId || !clientSecret) return { gameId: null, streams: [], source: "unconfigured" };

    const game = String(rawGame || "")
      .replace(/\s*·\s*#\d+$/, "")
      .trim()
      .slice(0, 100);
    if (!game) return { gameId: null, streams: [] };

    const key = game.toLowerCase();
    const hit = cache.get(key);
    if (hit && hit.until > Date.now()) return hit.data;

    try {
      const token = await getToken(clientId, clientSecret, request);
      const headers = {
        "Client-ID": clientId,
        Authorization: `Bearer ${token}`,
      };

      const gameRes = await request(
        `https://api.twitch.tv/helix/games?name=${encodeURIComponent(game)}`,
        { headers, cache: "no-store", signal: AbortSignal.timeout(6000) },
      );
      if (gameRes.status === 401) cachedToken = null;
      if (!gameRes.ok) return { gameId: null, streams: [] };
      const gameJson = await gameRes.json();
      const gameId = gameJson?.data?.[0]?.id || null;
      if (!gameId) {
        const empty = { gameId: null, streams: [] };
        cache.set(key, { until: Date.now() + 5 * 60_000, data: empty });
        return empty;
      }

      let streamsRes = await request(
        `https://api.twitch.tv/helix/streams?game_id=${encodeURIComponent(gameId)}&language=pt&first=8`,
        { headers, cache: "no-store", signal: AbortSignal.timeout(6000) },
      );
      let rows = streamsRes.ok ? (await streamsRes.json())?.data || [] : [];
      if (!rows.length) {
        streamsRes = await request(
          `https://api.twitch.tv/helix/streams?game_id=${encodeURIComponent(gameId)}&first=8`,
          { headers, cache: "no-store", signal: AbortSignal.timeout(6000) },
        );
        rows = streamsRes.ok ? (await streamsRes.json())?.data || [] : [];
      }

      const data = {
        gameId,
        streams: rows.filter((r) => r.user_login).map(normalizeStream),
      };
      if (cache.size >= 100) cache.delete(cache.keys().next().value);
      cache.set(key, { until: Date.now() + 90_000, data });
      return data;
    } catch {
      return { gameId: null, streams: [] };
    }
  };
}

export async function followedStreams(env, names, request=fetch) {
  const unique=[...new Set(names.map(n=>String(n).toLowerCase()).filter(n=>/^[a-z0-9_]{2,25}$/.test(n)))].slice(0,100);
  if(!unique.length)return [];
  const token=await getToken(env.TWITCH_CLIENT_ID,env.TWITCH_CLIENT_SECRET,request);
  const params=new URLSearchParams({first:"100"});
  for(const name of unique)params.append("user_login",name);
  const response=await request("https://api.twitch.tv/helix/streams?"+params,{
    headers:{"Client-ID":env.TWITCH_CLIENT_ID,Authorization:"Bearer "+token},
    signal:AbortSignal.timeout(6500),cache:"no-store",
  });
  if(!response.ok){if(response.status===401)cachedToken=null;throw Error("Twitch")}
  return (await response.json()).data.filter(s=>unique.includes(s.user_login)).map(normalizeStream);
}
