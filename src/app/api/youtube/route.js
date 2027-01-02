import { createYouTubeLoader } from "../../../lib/youtube.mjs";

export const dynamic = "force-dynamic";

const loadYouTube = createYouTubeLoader(fetch);

export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const q = params.get("q") || "";
  const type = params.get("type") === "live" ? "live" : "video";
  const limit = Number(params.get("limit") || 6);

  const data = await loadYouTube(process.env, { q, type, limit });
  return Response.json(data, {
    headers: {
      "Cache-Control": data.items?.length
        ? "public, s-maxage=600, stale-while-revalidate=1200"
        : "no-store",
    },
  });
}
