import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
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

  const room = body?.room;
  const fail = (error, status) => NextResponse.json({ error }, { status });
  const auth = req.headers.get("authorization") || "";
  if (!auth.startsWith("Bearer ")) return fail("Entre novamente.", 401);
  if (typeof room !== "string" || !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(room))
    return fail("Selecione um canal de voz online.", 400);
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: { user } } = await db.auth.getUser(auth.slice(7));
  if (!user) return fail("Sessão inválida.", 401);
  const identity = user.id;
  const temp = body.temporary;
  if(temp && (typeof temp!=="string"||!/^[0-9a-f-]{36}$/i.test(temp))) return fail("Sala inválida.",400);
  const { data: channel } = temp ? await db.from("hub_rooms").select("server_id")
    .eq("device",temp).eq("member_id",identity).eq("room",room)
    .gt("touched",new Date(Date.now()-150000).toISOString()).maybeSingle()
    : await db.from("channels").select("server_id")
    .eq("id",room).in("type",["voice","stage"]).maybeSingle();
  if (!channel) return fail("Canal indisponível.", 403);
  const [{data: member},{data: owner},{data: profile}] = await Promise.all([
    db.from("members").select("user_id").eq("server_id",channel.server_id).eq("user_id",identity).maybeSingle(),
    db.from("servers").select("id").eq("id",channel.server_id).eq("owner_id",identity).maybeSingle(),
    db.from("profiles").select("display_name,username").eq("id",identity).maybeSingle()
  ]);
  if (!member && !owner) return fail("Entre na comunidade primeiro.", 403);
  const {data:allowed,error:ruleError}=await db.rpc("ga_server",{action:"allowed",s:channel.server_id,p:{}});
  if(ruleError||!allowed)return fail("Confira e aceite as regras na Central da comunidade.",403);
  const name = profile?.display_name || profile?.username || identity;

  const at = new AccessToken(apiKey, apiSecret, {
    identity,
    name,
    ttl: "2m",
  });

  const roomName=temp ? `gaio-temp-${channel.server_id}-${room}` : `gaio-${room}`;
  at.addGrant({
    roomJoin: true,
    room: roomName,
    canPublish: true,
    canSubscribe: true,
  });

  const token = await at.toJwt();
  return NextResponse.json({ token, url: livekitUrl, room: roomName });
}
