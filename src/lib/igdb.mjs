// Only server-owned slugs enter the IGDB query.
const titles = {
  roblox: "Roblox",
  valorant: "VALORANT",
  "stardew-valley": "Stardew Valley",
  "counter-strike-2": "Counter-Strike 2",
  "league-of-legends": "League of Legends",
  minecraft: "Minecraft",
  "grand-theft-auto-v": "Grand Theft Auto V",
  fortnite: "Fortnite",
  "dota-2": "Dota 2",
  "rocket-league": "Rocket League",
  overwatch: "Overwatch",
  "elden-ring": "ELDEN RING",
  "apex-legends": "Apex Legends",
};
function image(id, size) {
  return typeof id === "string" && /^[a-zA-Z0-9_-]{1,64}$/.test(id)
    ? `https://images.igdb.com/igdb/image/upload/t_${size}/${id}.jpg`
    : null;
}
export function normalize(rows, local = titles) {
  const result = {};
  for (const row of rows) {
    if (
      !/^[a-z0-9-]+$/.test(row.slug) ||
      !Number.isSafeInteger(row.id) ||
      !row.name
    )
      continue;
    const key = Object.hasOwn(local, row.slug)
      ? local[row.slug]
      : row.name.slice(0, 75) + " · #" + row.id;
    const video = row.videos?.find(
      (v) => /trailer/i.test(v.name) && /^[\w-]{11}$/.test(v.video_id),
    );
    const shots = (row.screenshots || [])
      .slice(0, 5)
      .map((s) => image(s.image_id, "screenshot_big"))
      .filter(Boolean);
    result[key] = {
      title: row.name,
      summary: row.summary || "",
      modes: (row.game_modes || []).map((m) => m.name),
      url: "https://www.igdb.com/games/" + row.slug,
      cover: image(row.cover?.image_id, "cover_big_2x"),
      banner:
        image(row.artworks?.[0]?.image_id, "720p") || shots.shift() || null,
      shots,
      video: video?.video_id || null,
      release: row.first_release_date ? row.first_release_date * 1000 : null,
      year: row.first_release_date
        ? new Date(row.first_release_date * 1000).getUTCFullYear()
        : null,
      platforms: (row.platforms || [])
        .map((p) => p.abbreviation || p.name)
        .filter(Boolean),
      genres: (row.genres || []).map((g) => g.name),
      studio:
        row.involved_companies?.find((c) => c.developer)?.company?.name || null,
      related: (row.similar_games || [])
        .map((s) => (Object.hasOwn(local, s.slug) ? local[s.slug] : null))
        .filter(Boolean)
        .slice(0, 4),
    };
  }
  return result;
}
export function createCatalog(request = fetch, local = titles) {
  const pages = new Map();
  let next = 0;
  let token,
    expires = 0;
  async function load(id, secret, query) {
    for (let attempt = 0; attempt < 2; attempt++) {
      if (!token || Date.now() >= expires) {
        const auth = await request("https://id.twitch.tv/oauth2/token", {
          method: "POST",
          cache: "no-store",
          signal: AbortSignal.timeout(6000),
          body: new URLSearchParams({
            client_id: id,
            client_secret: secret,
            grant_type: "client_credentials",
          }),
        });
        if (!auth.ok) throw Error("Twitch");
        const data = await auth.json();
        if (!data.access_token) throw Error("Token");
        token = data.access_token;
        expires = Date.now() + 1000 * (Number(data.expires_in || 60) - 60);
      }
      const res = await request("https://api.igdb.com/v4/games", {
        method: "POST",
        cache: "no-store",
        signal: AbortSignal.timeout(9000),
        headers: {
          "Client-ID": id,
          Authorization: "Bearer " + token,
          "Content-Type": "text/plain",
        },
        body: `fields name,summary,game_modes.name,slug,cover.image_id,artworks.image_id,screenshots.image_id,videos.name,videos.video_id,first_release_date,platforms.abbreviation,platforms.name,genres.name,involved_companies.developer,involved_companies.company.name,similar_games.slug; ${query};`,
      });
      if (res.status === 401) {
        token = null;
        continue;
      }
      if (!res.ok) throw Error("IGDB");
      return normalize(await res.json(), local);
    }
    throw Error("Unauthorized");
  }
  return async function catalog(env, term = "", page = 0, lookup = "", upcoming = false) {
    if (
      env.IGDB_ENABLED !== "true" ||
      !env.TWITCH_CLIENT_ID ||
      !env.TWITCH_CLIENT_SECRET
    )
      return {};

    const safe = term
      .normalize("NFKC")
      .replace(/[^\p{L}\p{N} .'-]/gu, " ")
      .trim()
      .slice(0, 64);
    if (
      !Number.isInteger(page) ||
      page < 0 ||
      page > 100 ||
      (term && safe.length < 2)
    )
      return {};
    if (lookup && !/^[1-9]\d{0,9}$/.test(lookup)) return {};
    const tomorrow = (Math.floor(Date.now() / 86400000) + 1) * 86400;
    const query = upcoming
      ? "where first_release_date >= " + tomorrow + " & cover != null; sort first_release_date asc; limit 24"
      : lookup
      ? "where id = " + lookup + "; limit 1"
      : safe
        ? "search " + JSON.stringify(safe) + "; limit 24; offset " + page * 24
        : page
          ? "where cover != null & total_rating_count > 0; sort total_rating_count desc; limit 24; offset " +
            (page - 1) * 24
          : "where slug = (" +
            Object.keys(local)
              .map((k) => JSON.stringify(k))
              .join(",") +
            "); limit 200";
    const entry = pages.get(query);
    if (entry && entry.until > Date.now()) return entry.data;
    if (Date.now() < next) return entry?.data || {};
    next = Date.now() + 300;
    if (pages.size >= 80) pages.delete(pages.keys().next().value);
    const record = { until: Date.now() + 3600000 };
    record.data = load(
      env.TWITCH_CLIENT_ID,
      env.TWITCH_CLIENT_SECRET,
      query,
    ).catch(() => {
      record.until = Date.now() + 30000;
      return entry?.data || {};
    });
    pages.set(query, record);
    return record.data;
  };
}
export function slugs(games) {
  return {
    ...Object.fromEntries(
      games.map((g) => [
        g.name
          .toLowerCase()
          .replace(/['’!]/g, "")
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/-$/, ""),
        g.name,
      ]),
    ),
    ...titles,
  };
}
