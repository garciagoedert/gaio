import { supabase, isSupabaseConfigured } from "./supabase";

export async function getActiveSessionUser() {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data } = await supabase.auth.getUser();
  const user = data?.user;
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (profile) {
    return {
      id: profile.id,
      name: profile.display_name,
      handle: profile.username,
      email: user.email,
      avatar: makeInitials(profile.display_name),
      color: "#00D26A",
      role: "Membro",
      status: profile.status || "online",
      source: "supabase",
    };
  }

  const displayName =
    user.user_metadata?.display_name || user.email?.split("@")[0] || "Usuário";
  const username =
    user.user_metadata?.username ||
    user.email?.split("@")[0]?.toLowerCase().replace(/[^a-z0-9_]/g, "") ||
    `user_${user.id.slice(0, 6)}`;

  return {
    id: user.id,
    name: displayName,
    handle: username,
    email: user.email,
    avatar: makeInitials(displayName),
    color: "#00D26A",
    role: "Membro",
    status: "online",
    source: "supabase",
  };
}

function makeInitials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "GA";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export async function loadMyServers(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return [];
  const { data: memberships } = await supabase
    .from("members")
    .select("server_id")
    .eq("user_id", userId);

  const memberServerIds = (memberships || []).map((m) => m.server_id);

  let query = supabase
    .from("servers")
    .select("id, name, slug, icon_text, accent_color, owner_id, is_public, description, invite_code, created_at")
    .order("created_at", { ascending: true });

  if (memberServerIds.length > 0) {
    query = query.or(
      `owner_id.eq.${userId},id.in.(${memberServerIds.join(",")})`
    );
  } else {
    query = query.eq("owner_id", userId);
  }

  const { data: servers, error } = await query;
  if (error || !servers) return [];

  const serverIds = servers.map((s) => s.id);
  let channels = [];
  if (serverIds.length > 0) {
    const { data: chData } = await supabase
      .from("channels")
      .select("id, server_id, category, name, type, topic, position")
      .in("server_id", serverIds)
      .order("position", { ascending: true });
    channels = chData || [];
  }

  return servers.map((s) => ({
    id: s.id,
    name: s.name,
    short: s.icon_text,
    accent: s.accent_color || "#00D26A",
    badge: s.is_public ? "PÚBLICA" : "PRIVADA",
    ownerId: s.owner_id,
    isPublic: Boolean(s.is_public),
    description: s.description || "",
    inviteCode: s.invite_code || "",
    source: "supabase",
    channels: channels
      .filter((c) => c.server_id === s.id)
      .map((c) => ({
        id: c.id,
        category: c.category || "COMUNIDADE",
        name: c.name,
        type: c.type,
        topic: c.topic || "",
      })),
  }));
}

export async function loadExploreServers() {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data: servers, error } = await supabase
    .from("servers")
    .select("id, name, slug, icon_text, accent_color, owner_id, is_public, description, invite_code, created_at")
    .eq("is_public", true)
    .order("created_at", { ascending: false });

  if (error || !servers) return [];
  return servers.map((s) => ({
    id: s.id,
    name: s.name,
    short: s.icon_text,
    accent: s.accent_color || "#00D26A",
    ownerId: s.owner_id,
    isPublic: true,
    description: s.description || "Comunidade aberta na aba Explorar do Gaio.",
    inviteCode: s.invite_code || "",
  }));
}

export async function createSupabaseServer({
  name,
  accent,
  ownerId,
  isPublic = false,
  description = "",
}) {
  if (!isSupabaseConfigured || !supabase) throw new Error("Supabase não configurado.");
  const cleanName = name.trim();
  const slugBase = cleanName
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const slug = `${slugBase || "comunidade"}-${Math.random().toString(36).slice(2, 6)}`;
  const iconText = makeInitials(cleanName);

  const { data: server, error } = await supabase
    .from("servers")
    .insert({
      name: cleanName,
      slug,
      icon_text: iconText,
      accent_color: accent || "#00D26A",
      owner_id: ownerId,
      is_public: Boolean(isPublic),
      description: description.trim(),
    })
    .select()
    .single();

  if (error) throw error;

  await supabase.from("members").insert({
    server_id: server.id,
    user_id: ownerId,
  });

  const defaultChannels = [
    { server_id: server.id, category: "COMUNIDADE", name: "geral", type: "text", topic: `Bem-vindo à comunidade ${cleanName}`, position: 0 },
    { server_id: server.id, category: "CANAIS DE VOZ", name: "Resenha Principal", type: "voice", topic: "Voz e vídeo em grupo", position: 1 },
  ];

  const { data: channels } = await supabase
    .from("channels")
    .insert(defaultChannels)
    .select();

  return {
    id: server.id,
    name: server.name,
    short: server.icon_text,
    accent: server.accent_color,
    badge: server.is_public ? "PÚBLICA" : "PRIVADA",
    ownerId: server.owner_id,
    isPublic: Boolean(server.is_public),
    description: server.description || "",
    inviteCode: server.invite_code || "",
    source: "supabase",
    channels: (channels || []).map((c) => ({
      id: c.id,
      category: c.category,
      name: c.name,
      type: c.type,
      topic: c.topic || "",
    })),
  };
}

export async function updateServerSettings(serverId, { isPublic, description }) {
  if (!isSupabaseConfigured || !supabase) throw new Error("Supabase não configurado.");
  const { data, error } = await supabase
    .from("servers")
    .update({
      is_public: Boolean(isPublic),
      description: (description || "").trim(),
    })
    .eq("id", serverId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function joinServer(serverId, userId) {
  if (!isSupabaseConfigured || !supabase) throw new Error("Supabase não configurado.");
  const { error } = await supabase.from("members").upsert({
    server_id: serverId,
    user_id: userId,
  });
  if (error) throw error;
}

export async function createSupabaseChannel({ serverId, category, name, type, topic }) {
  if (!isSupabaseConfigured || !supabase) throw new Error("Supabase não configurado.");
  const { data, error } = await supabase
    .from("channels")
    .insert({
      server_id: serverId,
      category: category || (type === "text" ? "COMUNIDADE" : "CANAIS DE VOZ"),
      name,
      type,
      topic: topic || "",
    })
    .select()
    .single();
  if (error) throw error;
  return {
    id: data.id,
    category: data.category,
    name: data.name,
    type: data.type,
    topic: data.topic || "",
  };
}

export async function loadChannelMessages(channelId) {
  if (!isSupabaseConfigured || !supabase || !channelId) return [];
  const { data, error } = await supabase
    .from("messages")
    .select("id, channel_id, author_id, content, created_at, profiles:author_id(id, username, display_name)")
    .eq("channel_id", channelId)
    .order("created_at", { ascending: true })
    .limit(100);
  if (error || !data) return [];
  return data.map((m) => ({
    id: m.id,
    authorId: m.author_id,
    authorName: m.profiles?.display_name || "Usuário",
    authorHandle: m.profiles?.username || "usuario",
    content: m.content,
    timestamp: new Date(m.created_at).toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  }));
}

export async function sendSupabaseMessage({ channelId, authorId, content }) {
  if (!isSupabaseConfigured || !supabase) throw new Error("Supabase não configurado.");
  const { data, error } = await supabase
    .from("messages")
    .insert({
      channel_id: channelId,
      author_id: authorId,
      content: content.trim(),
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteSupabaseMessage(messageId) {
  if (!isSupabaseConfigured || !supabase) throw new Error("Supabase não configurado.");
  const { error } = await supabase.from("messages").delete().eq("id", messageId);
  if (error) throw error;
}

export async function inviteUserByUsername({ serverId, inviterId, username }) {
  if (!isSupabaseConfigured || !supabase) throw new Error("Supabase não configurado.");
  const cleanHandle = username.trim().replace(/^@/, "").toLowerCase();
  if (!cleanHandle) throw new Error("Informe um @username válido.");

  const { data: profile, error: findErr } = await supabase
    .from("profiles")
    .select("id, username, display_name")
    .ilike("username", cleanHandle)
    .maybeSingle();

  if (findErr || !profile) {
    throw new Error(`Usuário @${cleanHandle} não encontrado.`);
  }
  if (profile.id === inviterId) {
    throw new Error("Você já está nesta comunidade.");
  }

  const { error } = await supabase.from("server_invites").upsert({
    server_id: serverId,
    inviter_id: inviterId,
    invitee_id: profile.id,
    status: "pending",
  });
  if (error) throw error;
  return profile;
}

export async function loadMyInvites(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return [];
  const { data, error } = await supabase
    .from("server_invites")
    .select("id, server_id, inviter_id, status, created_at, servers:server_id(id, name, icon_text, accent_color), inviter:inviter_id(display_name, username)")
    .eq("invitee_id", userId)
    .eq("status", "pending")
    .order("created_at", { ascending: false });
  if (error || !data) return [];
  return data.map((i) => ({
    id: i.id,
    serverId: i.server_id,
    serverName: i.servers?.name || "Comunidade",
    serverShort: i.servers?.icon_text || "GA",
    serverAccent: i.servers?.accent_color || "#00D26A",
    inviterName: i.inviter?.display_name || "Alguém",
    inviterHandle: i.inviter?.username || "",
  }));
}

export async function respondToInvite(inviteId, serverId, userId, accept) {
  if (!isSupabaseConfigured || !supabase) throw new Error("Supabase não configurado.");
  if (accept) {
    await joinServer(serverId, userId);
  }
  const { error } = await supabase
    .from("server_invites")
    .update({ status: accept ? "accepted" : "declined" })
    .eq("id", inviteId);
  if (error) throw error;
}
