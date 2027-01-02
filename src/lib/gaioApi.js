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
      avatarUrl: profile.avatar_url || "",
      customStatus: profile.custom_status || "",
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
    .select("id, name, slug, icon_text, accent_color, owner_id, is_public, description, invite_code, icon_url, banner_url, category, boost_count, boost_level, created_at")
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
    iconUrl: s.icon_url || "",
    bannerUrl: s.banner_url || "",
    category: s.category || "entretenimento",
    boostCount: s.boost_count || 0,
    boostLevel: s.boost_level || 0,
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
    .select("id, name, slug, icon_text, accent_color, owner_id, is_public, description, invite_code, icon_url, banner_url, category, boost_count, boost_level, created_at")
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
    iconUrl: s.icon_url || "",
    bannerUrl: s.banner_url || "",
  }));
}

export async function ensureMyProfile() {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data } = await supabase.auth.getUser();
  const user = data?.user;
  if (!user) return null;
  const displayName =
    user.user_metadata?.display_name || user.email?.split("@")[0] || "Usuário";
  const username =
    user.user_metadata?.username ||
    user.email?.split("@")[0]?.toLowerCase().replace(/[^a-z0-9_]/g, "") ||
    `user_${user.id.slice(0, 6)}`;
  await supabase.from("profiles").upsert({
    id: user.id,
    username,
    display_name: displayName,
    status: "online",
  });
  return user.id;
}

export async function updateMyProfile(
  userId,
  { displayName, username, avatarUrl, customStatus }
) {
  if (!isSupabaseConfigured || !supabase) throw new Error("Supabase não configurado.");
  const cleanName = (displayName || "").trim();
  const cleanHandle = (username || "")
    .trim()
    .replace(/^@/, "")
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "");
  if (!cleanName) throw new Error("Informe seu nome de exibição.");
  if (!cleanHandle) throw new Error("Informe um @username válido.");
  const { data, error } = await supabase
    .from("profiles")
    .upsert({
      id: userId,
      display_name: cleanName,
      username: cleanHandle,
      avatar_url: (avatarUrl || "").trim() || null,
      custom_status: (customStatus || "").trim() || null,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function createSupabaseServer({
  name,
  accent,
  ownerId,
  isPublic = false,
  description = "",
}) {
  if (!isSupabaseConfigured || !supabase) throw new Error("Supabase não configurado.");
  await ensureMyProfile();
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

export async function updateServerSettings(
  serverId,
  { name, accent, isPublic, description, iconUrl, bannerUrl, category }
) {
  if (!isSupabaseConfigured || !supabase) throw new Error("Supabase não configurado.");
  const patch = {
    is_public: Boolean(isPublic),
    description: (description || "").trim(),
  };
  if (typeof name === "string" && name.trim()) patch.name = name.trim();
  if (typeof accent === "string" && accent.trim()) patch.accent_color = accent.trim();
  if (typeof iconUrl === "string") patch.icon_url = iconUrl.trim() || null;
  if (typeof bannerUrl === "string") patch.banner_url = bannerUrl.trim() || null;
  if (typeof category === "string" && category.trim()) patch.category = category.trim().toLowerCase();
  const { data, error } = await supabase
    .from("servers")
    .update(patch)
    .eq("id", serverId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function loadServerRoles(serverId) {
  if (!isSupabaseConfigured || !supabase || !serverId) return [];
  const { data, error } = await supabase
    .from("roles")
    .select("id, server_id, name, color, position, is_admin")
    .eq("server_id", serverId)
    .order("position", { ascending: false });
  if (error || !data) return [];
  return data.map((r) => ({
    id: r.id,
    serverId: r.server_id,
    name: r.name,
    color: r.color || "#FFD60A",
    position: r.position || 0,
    isAdmin: Boolean(r.is_admin),
  }));
}

export async function createServerRole({ serverId, name, color, isAdmin = false }) {
  if (!isSupabaseConfigured || !supabase) throw new Error("Supabase não configurado.");
  const { data, error } = await supabase
    .from("roles")
    .insert({
      server_id: serverId,
      name: name.trim(),
      color: color || "#FFD60A",
      is_admin: Boolean(isAdmin),
      position: 10,
    })
    .select()
    .single();
  if (error) throw error;
  return {
    id: data.id,
    serverId: data.server_id,
    name: data.name,
    color: data.color,
    position: data.position,
    isAdmin: Boolean(data.is_admin),
  };
}

export async function deleteServerRole(roleId) {
  if (!isSupabaseConfigured || !supabase) throw new Error("Supabase não configurado.");
  const { error } = await supabase.from("roles").delete().eq("id", roleId);
  if (error) throw error;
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

/* ---------- Amigos & Chat Privado (DM) ---------- */

export async function sendFriendRequest(requesterId, username) {
  if (!isSupabaseConfigured || !supabase) throw new Error("Supabase não configurado.");
  await ensureMyProfile();
  const cleanHandle = username.trim().replace(/^@/, "").toLowerCase();
  if (!cleanHandle) throw new Error("Informe um @username válido.");

  const { data: profile, error: findErr } = await supabase
    .from("profiles")
    .select("id, username, display_name, avatar_url")
    .ilike("username", cleanHandle)
    .maybeSingle();

  if (findErr || !profile) {
    throw new Error(`Usuário @${cleanHandle} não encontrado.`);
  }
  if (profile.id === requesterId) {
    throw new Error("Você não pode adicionar a si mesmo.");
  }

  const { data: existing } = await supabase
    .from("friendships")
    .select("id, status")
    .or(
      `and(requester_id.eq.${requesterId},addressee_id.eq.${profile.id}),and(requester_id.eq.${profile.id},addressee_id.eq.${requesterId})`
    )
    .maybeSingle();

  if (existing) {
    if (existing.status === "accepted") {
      throw new Error(`Você e @${profile.username} já são amigos!`);
    }
    if (existing.status === "pending") {
      throw new Error(`Já existe um pedido pendente com @${profile.username}.`);
    }
  }

  const { error } = await supabase.from("friendships").insert({
    requester_id: requesterId,
    addressee_id: profile.id,
    status: "pending",
  });
  if (error) throw error;
  return profile;
}

export async function loadFriendships(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return { friends: [], incoming: [], outgoing: [] };
  }
  const { data, error } = await supabase
    .from("friendships")
    .select(
      "id, requester_id, addressee_id, status, created_at, requester:requester_id(id, username, display_name, avatar_url, status, custom_status, bio), addressee:addressee_id(id, username, display_name, avatar_url, status, custom_status, bio)"
    )
    .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
    .order("created_at", { ascending: false });

  if (error || !data) {
    return { friends: [], incoming: [], outgoing: [] };
  }

  const friends = [];
  const incoming = [];
  const outgoing = [];

  for (const row of data) {
    const isRequester = row.requester_id === userId;
    const other = isRequester ? row.addressee : row.requester;
    if (!other) continue;
    const mapped = {
      bio: other.bio || "",
      friendshipId: row.id,
      id: other.id,
      name: other.display_name || other.username || "Usuário",
      handle: other.username || "usuario",
      avatarUrl: other.avatar_url || "",
      avatarText: makeInitials(other.display_name || other.username || "US"),
      status: other.status || "online",
      customStatus: other.custom_status || "",
    };
    if (row.status === "accepted") {
      friends.push(mapped);
    } else if (row.status === "pending") {
      if (isRequester) outgoing.push(mapped);
      else incoming.push(mapped);
    }
  }

  return { friends, incoming, outgoing };
}

export async function respondFriendRequest(friendshipId, accept) {
  if (!isSupabaseConfigured || !supabase) throw new Error("Supabase não configurado.");
  if (accept) {
    const { error } = await supabase
      .from("friendships")
      .update({ status: "accepted" })
      .eq("id", friendshipId);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from("friendships")
      .delete()
      .eq("id", friendshipId);
    if (error) throw error;
  }
}

export async function removeFriendship(friendshipId) {
  if (!isSupabaseConfigured || !supabase) throw new Error("Supabase não configurado.");
  const { error } = await supabase
    .from("friendships")
    .delete()
    .eq("id", friendshipId);
  if (error) throw error;
}

export async function loadDirectMessages(userId, friendId) {
  if (!isSupabaseConfigured || !supabase || !userId || !friendId) return [];
  const { data, error } = await supabase
    .from("direct_messages")
    .select("id, sender_id, receiver_id, content, created_at")
    .or(
      `and(sender_id.eq.${userId},receiver_id.eq.${friendId}),and(sender_id.eq.${friendId},receiver_id.eq.${userId})`
    )
    .order("created_at", { ascending: true })
    .limit(200);
  if (error || !data) return [];
  return data.map((m) => ({
    id: m.id,
    senderId: m.sender_id,
    receiverId: m.receiver_id,
    content: m.content,
    timestamp: new Date(m.created_at).toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  }));
}

export async function sendDirectMessage({ senderId, receiverId, content }) {
  if (!isSupabaseConfigured || !supabase) throw new Error("Supabase não configurado.");
  const clean = (content || "").trim();
  if (!clean) return null;
  const { data, error } = await supabase
    .from("direct_messages")
    .insert({
      sender_id: senderId,
      receiver_id: receiverId,
      content: clean,
    })
    .select()
    .single();
  if (error) throw error;
  return {
    id: data.id,
    senderId: data.sender_id,
    receiverId: data.receiver_id,
    content: data.content,
    timestamp: new Date(data.created_at).toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}

export async function uploadMediaFile(file) {
  if (!file) throw new Error("Arquivo inválido.");
  const maxBytes = 15 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error("O arquivo deve ter no máximo 15 MB.");
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const isImage = file.type.startsWith("image/");
  const isAudio = file.type.startsWith("audio/");

  // Tenta subir no Supabase Storage (bucket gaio-media)
  if (isSupabaseConfigured && supabase) {
    try {
      const path = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${safeName}`;
      const { error: upErr } = await supabase.storage
        .from("gaio-media")
        .upload(path, file, { cacheControl: "3600", upsert: false });
      if (!upErr) {
        const { data } = supabase.storage.from("gaio-media").getPublicUrl(path);
        if (data?.publicUrl) {
          if (isImage) return `[img:${data.publicUrl}]`;
          if (isAudio) return `[audio:${file.name}|${data.publicUrl}]`;
          return `[file:${file.name}|${data.publicUrl}]`;
        }
      }
    } catch {
      // Fallback para data URL em imagens abaixo
    }
  }

  // Fallback instantâneo para imagens caso o bucket ainda não esteja criado
  if (isImage) {
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Erro ao ler imagem."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Imagem inválida."));
        img.onload = () => {
          const ratio = Math.min(1, 1200 / img.width, 1200 / img.height);
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(img.width * ratio));
          canvas.height = Math.max(1, Math.round(img.height * ratio));
          canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/webp", 0.85));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
    return `[img:${dataUrl}]`;
  }

  throw new Error("Crie o bucket 'gaio-media' no Supabase Storage para enviar áudios e arquivos.");
}

/* ---------- Moderação (Reports) ---------- */

export async function submitReport({ reporterId, targetType, targetId, reason, details }) {
  if (!isSupabaseConfigured || !supabase) throw new Error("Supabase não configurado.");
  const { error } = await supabase.from("reports").insert({
    reporter_id: reporterId,
    target_type: targetType,
    target_id: targetId,
    reason,
    details: (details || "").trim(),
    status: "open",
  });
  if (error) throw error;
}

export async function loadAllReports() {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from("reports")
    .select("id, reporter_id, target_type, target_id, reason, details, status, created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return data || [];
}

export async function updateReportStatus(reportId, status) {
  if (!isSupabaseConfigured || !supabase) throw new Error("Supabase não configurado.");
  const { error } = await supabase
    .from("reports")
    .update({ status })
    .eq("id", reportId);
  if (error) throw error;
}

/* ---------- Administração: Usuários ---------- */

export async function loadAdminUsers() {
  if (!isSupabaseConfigured || !supabase) return [];
  const full = await supabase
    .from("profiles")
    .select("id, username, display_name, status, is_platform_admin, plan, plus_since, account_status, created_at")
    .order("created_at", { ascending: false })
    .limit(500);
  if (!full.error) return full.data || [];

  // Fallback caso migration_v7 ainda não tenha sido aplicada
  const fallback = await supabase
    .from("profiles")
    .select("id, username, display_name, status, is_platform_admin, plan, plus_since, created_at")
    .order("created_at", { ascending: false })
    .limit(500);
  if (fallback.error) throw fallback.error;
  return (fallback.data || []).map((u) => ({ ...u, account_status: "active" }));
}

export async function updateAdminUser(userId, patch) {
  if (!isSupabaseConfigured || !supabase) throw new Error("Supabase não configurado.");
  const { data, error } = await supabase
    .from("profiles")
    .update(patch)
    .eq("id", userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

/* ---------- Administração: Pagamentos Gaio Plus ---------- */

export async function loadPlusPayments() {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from("plus_payments")
    .select("id, user_id, plan, amount_cents, currency, status, provider, external_id, notes, paid_at, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) {
    if (error.code === "42P01" || String(error.message || "").includes("plus_payments")) {
      return [];
    }
    throw error;
  }
  return data || [];
}

export async function createPlusPayment(payment) {
  if (!isSupabaseConfigured || !supabase) throw new Error("Supabase não configurado.");
  const { data, error } = await supabase
    .from("plus_payments")
    .insert({
      user_id: payment.user_id || null,
      plan: "plus",
      amount_cents: Number(payment.amount_cents) || 1490,
      currency: payment.currency || "BRL",
      status: payment.status || "pending",
      provider: payment.provider || "manual",
      external_id: (payment.external_id || "").trim(),
      notes: (payment.notes || "").trim(),
      paid_at: payment.status === "paid" ? new Date().toISOString() : null,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updatePlusPaymentStatus(paymentId, status) {
  if (!isSupabaseConfigured || !supabase) throw new Error("Supabase não configurado.");
  const patch = {
    status,
    paid_at: status === "paid" ? new Date().toISOString() : null,
  };
  const { data, error } = await supabase
    .from("plus_payments")
    .update(patch)
    .eq("id", paymentId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

/* ---------- Webmail @gaio.app ---------- */

export async function loadWebmailMessages(folder = "inbox", mailbox = null) {
  if (!isSupabaseConfigured || !supabase) return { messages: [], tableReady: false };
  let query = supabase
    .from("webmail_messages")
    .select("id, folder, mailbox, from_address, to_address, cc_address, subject, body, is_read, is_starred, created_at")
    .eq("folder", folder)
    .order("created_at", { ascending: false })
    .limit(200);
  if (mailbox && mailbox !== "all") {
    query = query.eq("mailbox", mailbox);
  }
  const { data, error } = await query;
  if (error) {
    if (error.code === "42P01" || String(error.message || "").includes("webmail_messages")) {
      return { messages: [], tableReady: false };
    }
    throw error;
  }
  return { messages: data || [], tableReady: true };
}

export async function createWebmailMessage(msg) {
  if (!isSupabaseConfigured || !supabase) throw new Error("Supabase não configurado.");
  const { data, error } = await supabase
    .from("webmail_messages")
    .insert({
      folder: msg.folder || "sent",
      mailbox: msg.mailbox || "contato@gaio.app",
      from_address: msg.from_address,
      to_address: msg.to_address,
      cc_address: (msg.cc_address || "").trim(),
      subject: (msg.subject || "").trim() || "(Sem assunto)",
      body: msg.body || "",
      is_read: msg.folder !== "inbox",
      is_starred: Boolean(msg.is_starred),
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateWebmailMessage(id, patch) {
  if (!isSupabaseConfigured || !supabase) throw new Error("Supabase não configurado.");
  const { data, error } = await supabase
    .from("webmail_messages")
    .update(patch)
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteWebmailMessage(id) {
  if (!isSupabaseConfigured || !supabase) throw new Error("Supabase não configurado.");
  const { error } = await supabase.from("webmail_messages").delete().eq("id", id);
  if (error) throw error;
}

/* ---------- XP, Convites & Lojinha ---------- */

const DEFAULT_SHOP_ITEMS = [
  {
    id: "local-fundos",
    slug: "fundos-call-exclusivos",
    title: "Fundos exclusivos para call",
    description: "Desbloqueie cenários especiais para usar com a câmera desligada.",
    category: "visual",
    cost_xp: 150,
    badge_label: "VISUAL",
  },
  {
    id: "local-selo",
    slug: "selo-pioneiro",
    title: 'Selo "Pioneiro" no perfil',
    description: "Mostre que você ajudou a construir o Gaio desde o começo.",
    category: "perfil",
    cost_xp: 250,
    badge_label: "EXCLUSIVO",
  },
  {
    id: "local-plus-7d",
    slug: "gaio-plus-7d",
    title: "7 dias de Gaio Plus",
    description: "Experimente os recursos Plus por uma semana usando seu XP.",
    category: "beneficio",
    cost_xp: 400,
    badge_label: "PLUS",
  },
  {
    id: "local-plus-30d",
    slug: "gaio-plus-30d",
    title: "30 dias de Gaio Plus",
    description: "Um mês inteiro de Gaio Plus sem pagar nada em reais.",
    category: "beneficio",
    cost_xp: 1200,
    badge_label: "POPULAR",
  },
];

export async function ensureReferralCode(userId, username = "gaio") {
  if (!isSupabaseConfigured || !supabase || !userId) return null;
  const cleanBase = String(username || "gaio")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 10) || "gaio";
  const generated = `${cleanBase}-${userId.slice(0, 4)}`;
  const { data, error } = await supabase
    .from("profiles")
    .select("referral_code, xp_balance")
    .eq("id", userId)
    .single();
  if (!error && data?.referral_code) return data;

  const upd = await supabase
    .from("profiles")
    .update({ referral_code: generated })
    .eq("id", userId)
    .select("referral_code, xp_balance")
    .single();
  if (!upd.error && upd.data) return upd.data;
  return { referral_code: generated, xp_balance: data?.xp_balance || 0 };
}

export async function loadXpLedger(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return [];
  const { data, error } = await supabase
    .from("xp_ledger")
    .select("id, amount, reason, kind, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) return [];
  return data || [];
}

export async function loadMyReferrals(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return [];
  const { data, error } = await supabase
    .from("referrals")
    .select("id, invitee_id, code, status, xp_awarded, created_at")
    .eq("inviter_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) return [];
  return data || [];
}

export async function loadShopItems() {
  if (!isSupabaseConfigured || !supabase) return DEFAULT_SHOP_ITEMS;
  const { data, error } = await supabase
    .from("shop_items")
    .select("id, slug, title, description, category, cost_xp, badge_label")
    .eq("active", true)
    .order("sort_order", { ascending: true });
  if (error || !data || data.length === 0) return DEFAULT_SHOP_ITEMS;
  return data;
}

export async function loadMyRedemptions(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return [];
  const { data, error } = await supabase
    .from("shop_redemptions")
    .select("id, item_id, cost_xp, status, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) return [];
  return data || [];
}

export async function redeemShopItem({ userId, item, currentXp }) {
  if (!isSupabaseConfigured || !supabase) throw new Error("Supabase não configurado.");
  if ((currentXp || 0) < item.cost_xp) {
    throw new Error("XP insuficiente para resgatar este item.");
  }
  const nextXp = currentXp - item.cost_xp;
  const { error: rErr } = await supabase.from("shop_redemptions").insert({
    user_id: userId,
    item_id: item.id,
    cost_xp: item.cost_xp,
    status: "fulfilled",
  });
  if (rErr) throw rErr;

  await supabase.from("xp_ledger").insert({
    user_id: userId,
    amount: -item.cost_xp,
    reason: `Resgate na Lojinha: ${item.title}`,
    kind: "purchase",
    ref_id: item.slug,
  });

  const { error: uErr } = await supabase
    .from("profiles")
    .update({ xp_balance: nextXp })
    .eq("id", userId);
  if (uErr) throw uErr;

  return nextXp;
}

export async function boostCommunity(communityId, source = "xp") {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error("Supabase não configurado.");
  }
  const { data, error } = await supabase.rpc("boost_community", {
    p_community_id: communityId,
    p_source: source,
  });
  if (error) throw error;
  return data;
}

export async function leaveServer(serverId, userId) {
  if (!isSupabaseConfigured || !supabase || !serverId || !userId) {
    throw new Error("Dados inválidos para sair da comunidade.");
  }
  const { error } = await supabase
    .from("members")
    .delete()
    .eq("server_id", serverId)
    .eq("user_id", userId);
  if (error) throw error;
  return true;
}

export async function loadNotifications(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return [];
  const { data, error } = await supabase
    .from("notifications")
    .select("id, user_id, from_user_id, type, title, body, server_id, channel_id, is_read, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(40);
  if (error) throw error;
  return data || [];
}

export async function createNotification({ userId, fromUserId, type, title, body = "", serverId = null, channelId = null }) {
  if (!isSupabaseConfigured || !supabase || !userId || userId === fromUserId) return null;
  const { data, error } = await supabase
    .from("notifications")
    .insert({
      user_id: userId,
      from_user_id: fromUserId || null,
      type,
      title,
      body: String(body || "").slice(0, 180),
      server_id: serverId,
      channel_id: channelId,
    })
    .select()
    .single();
  if (error) return null;
  return data;
}

export async function markNotificationRead(id) {
  if (!isSupabaseConfigured || !supabase || !id) return;
  await supabase.from("notifications").update({ is_read: true }).eq("id", id);
}

export async function markAllNotificationsRead(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return;
  await supabase.from("notifications").update({ is_read: true }).eq("user_id", userId).eq("is_read", false);
}
