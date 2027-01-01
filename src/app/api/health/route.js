import { NextResponse } from "next/server";

export async function GET() {
  const supabaseReady = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  const livekitReady = Boolean(
    process.env.NEXT_PUBLIC_LIVEKIT_URL &&
      process.env.LIVEKIT_API_KEY &&
      process.env.LIVEKIT_API_SECRET
  );

  return NextResponse.json({
    ok: true,
    app: "gaio",
    mode: supabaseReady ? "supabase" : "local",
    services: {
      supabase: supabaseReady,
      livekit: livekitReady,
    },
  });
}
