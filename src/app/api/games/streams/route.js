import { createClient } from "@supabase/supabase-js";
import { followedStreams } from "../../../../lib/twitch.mjs";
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

export async function POST(request) {
  const token = request.headers.get("authorization") || "";
  if (!token.startsWith("Bearer "))
    return Response.json({ error: "Login necessário" }, { status: 401 });
  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const {
    data: { user },
  } = await db.auth.getUser(token.slice(7));
  if (!user)
    return Response.json({ error: "Sessão expirada" }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!Array.isArray(body?.names) || body.names.length > 100)
    return Response.json({ error: "Canais inválidos" }, { status: 400 });
  try {
    return Response.json(
      { streams: await followedStreams(process.env, body.names) },
      { headers: { "Cache-Control": "private,no-store" } },
    );
  } catch {
    return Response.json({ error: "Twitch indisponível" }, { status: 503 });
  }
}
