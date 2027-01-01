import { NextResponse } from "next/server";
import { AccessToken } from "livekit-server-sdk";

export async function POST(req) {
  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  const livekitUrl = process.env.NEXT_PUBLIC_LIVEKIT_URL;

  if (!apiKey || !apiSecret || !livekitUrl) {
    return NextResponse.json(
      { error: "LiveKit não configurado. Defina NEXT_PUBLIC_LIVEKIT_URL, LIVEKIT_API_KEY e LIVEKIT_API_SECRET em .env.local." },
      { status: 503 }
    );
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const room = String(body.room || "").trim();
  const identity = String(body.identity || "").trim();
  const name = String(body.name || identity).trim();

  if (!room || !identity) {
    return NextResponse.json(
      { error: "Campos 'room' e 'identity' são obrigatórios." },
      { status: 400 }
    );
  }

  const at = new AccessToken(apiKey, apiSecret, {
    identity,
    name,
    ttl: "2m",
  });

  at.addGrant({
    roomJoin: true,
    room: `gaio-${room}`,
    canPublish: true,
    canSubscribe: true,
  });

  const token = await at.toJwt();
  return NextResponse.json({ token, url: livekitUrl, room: `gaio-${room}` });
}
