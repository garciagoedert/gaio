import { games } from "../../../../components/games";
import { createCatalog, slugs } from "../../../../lib/igdb.mjs";
export const dynamic = "force-dynamic";
const catalog = createCatalog(fetch, slugs(games));
export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const media = await catalog(
    process.env,
    params.get("q") || "",
    Number(params.get("page") || 0),
    params.get("id") || "",
    params.get("upcoming") === "1",
  );
  return Response.json(media, {
    headers: {
      "Cache-Control": Object.keys(media).length
        ? "public, s-maxage=3600, stale-while-revalidate=86400"
        : "no-store",
    },
  });
}
