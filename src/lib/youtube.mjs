// YouTube Data API v3 helper with in-memory caching.
export function createYouTubeLoader(request = fetch) {
  const cache = new Map();

  return async function loadYouTube(env, { q = "", type = "video", limit = 6 } = {}) {
    const apiKey = env.YOUTUBE_API_KEY;
    if (!apiKey) {
      return { items: [], configured: false };
    }

    const query = String(q || "").trim().slice(0, 80);
    if (!query) return { items: [], configured: true };

    const safeLimit = Math.min(12, Math.max(1, Number(limit || 6)));
    const safeType = type === "live" ? "live" : "video";
    const key = `${safeType}:${safeLimit}:${query.toLowerCase()}`;
    const hit = cache.get(key);
    if (hit && hit.until > Date.now()) return hit.data;

    try {
      const url = new URL("https://www.googleapis.com/youtube/v3/search");
      url.searchParams.set("part", "snippet");
      url.searchParams.set("type", "video");
      url.searchParams.set("maxResults", String(safeLimit));
      url.searchParams.set("relevanceLanguage", "pt");
      url.searchParams.set("regionCode", "BR");
      url.searchParams.set("q", query);
      if (safeType === "live") {
        url.searchParams.set("eventType", "live");
      }
      url.searchParams.set("key", apiKey);

      const res = await request(url.toString(), {
        cache: "no-store",
        signal: AbortSignal.timeout(7000),
      });
      if (!res.ok) {
        return { items: [], configured: true };
      }
      const json = await res.json();
      const items = (json.items || [])
        .filter((it) => it?.id?.videoId && it?.snippet)
        .map((it) => ({
          id: it.id.videoId,
          title: it.snippet.title || "",
          channelId: it.snippet.channelId || "",
          channel: it.snippet.channelTitle || "",
          thumbnail:
            it.snippet.thumbnails?.high?.url ||
            it.snippet.thumbnails?.medium?.url ||
            it.snippet.thumbnails?.default?.url ||
            null,
          publishedAt: it.snippet.publishedAt || null,
          isLive: it.snippet.liveBroadcastContent === "live",
          url: `https://www.youtube.com/watch?v=${encodeURIComponent(it.id.videoId)}`,
        }));

      const data = { items, configured: true };
      if (cache.size >= 100) cache.delete(cache.keys().next().value);
      cache.set(key, { until: Date.now() + 10 * 60_000, data });
      return data;
    } catch {
      return { items: [], configured: true };
    }
  };
}
