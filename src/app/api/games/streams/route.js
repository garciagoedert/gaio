import { createStreamsLoader } from "../../../../lib/twitch.mjs";

export const dynamic = "force-dynamic";

const loadStreams = createStreamsLoader(fetch);

export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const game = params.get("game") || "";
  const data = await loadStreams(process.env, game);
  return Response.json(data, {
    headers: {
      "Cache-Control": data.streams?.length
        ? "public, s-maxage=60, stale-while-revalidate=120"
        : "no-store",
    },
  });
}
