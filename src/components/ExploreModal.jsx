"use client";

import { useEffect, useState } from "react";
import {
  Compass,
  X,
  Globe,
  Lock,
  UserPlus,
  Check,
  Mail,
  Copy,
  Shield,
  Trash2,
  Plus,
  Palette,
  Upload,
} from "lucide-react";

function compressImageToDataUrl(file, maxWidth, maxHeight, quality = 0.85) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      reject(new Error("Selecione um arquivo de imagem válido (PNG, JPG ou WebP)."));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Não foi possível ler o arquivo."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Arquivo de imagem inválido."));
      img.onload = () => {
        const ratio = Math.min(1, maxWidth / img.width, maxHeight / img.height);
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL("image/webp", quality);
        resolve(dataUrl.startsWith("data:image/webp") ? dataUrl : canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
import {
  loadExploreServers,
  joinServer,
  inviteUserByUsername,
  loadMyInvites,
  respondToInvite,
  updateServerSettings,
  loadServerRoles,
  createServerRole,
  deleteServerRole,
  createSupabaseServer,
  updateMyProfile,
  boostCommunity,
} from "../lib/gaioApi";

const ROLE_COLORS = ["#00D26A", "#FFD60A", "#1D7BFF", "#F97316", "#EC4899", "#A855F7", "#94A3B8"];

export const VOICE_BACKGROUNDS = [
  { id: "none", label: "Padrão", value: "" },
  {
    id: "aurora",
    label: "Aurora",
    value: "linear-gradient(135deg, #071a14 0%, #00d26a33 50%, #1d7bff33 100%)",
  },
  {
    id: "brasil",
    label: "Brasil",
    value: "linear-gradient(135deg, #042f1a 0%, #00d26a44 50%, #ffd60a33 100%)",
  },
  {
    id: "night",
    label: "Noite",
    value: "linear-gradient(135deg, #090d16 0%, #1e293b 50%, #0f172a 100%)",
  },
  {
    id: "sunset",
    label: "Pôr do sol",
    value: "linear-gradient(135deg, #1f0c1c 0%, #ec489944 50%, #f9731644 100%)",
  },
  {
    id: "neon",
    label: "Roxo",
    value: "linear-gradient(135deg, #140a24 0%, #a855f744 55%, #1d7bff33 100%)",
  },
];

export function ProfileModal({ open, onClose, user, onUpdated }) {
  const [displayName, setDisplayName] = useState(user?.name || "");
  const [username, setUsername] = useState(user?.handle || (user?.tag || "").replace(/^@/, ""));
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || "");
  const [avatarBg, setAvatarBg] = useState(user?.avatarBg || "#00D26A");
  const [voiceBg, setVoiceBg] = useState(user?.voiceBg || "");
  const [customStatus, setCustomStatus] = useState(user?.customStatus || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedMsg, setSavedMsg] = useState("");

  useEffect(() => {
    if (!open || !user) return;
    setDisplayName(user.name || "");
    setUsername(user.handle || (user.tag || "").replace(/^@/, ""));
    setAvatarUrl(user.avatarUrl || "");
    setAvatarBg(user.avatarBg || "#00D26A");
    setVoiceBg(user.voiceBg || "");
    setCustomStatus(user.customStatus || "");
    setError("");
    setSavedMsg("");
  }, [open, user]);

  if (!open || !user) return null;

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSavedMsg("");
    const cleanName = displayName.trim() || user.name;
    const cleanHandle = username.trim().replace(/^@/, "").toLowerCase();
    try {
      if (String(user.id).includes("-")) {
        await updateMyProfile(user.id, {
          displayName: cleanName,
          username: cleanHandle,
          avatarUrl,
          customStatus,
        });
      }
      if (onUpdated) {
        onUpdated(user.id, {
          name: cleanName,
          handle: cleanHandle,
          tag: `@${cleanHandle}`,
          avatarUrl: avatarUrl.trim(),
          avatarBg,
          voiceBg,
          customStatus: customStatus.trim(),
        });
      }
      setSavedMsg("Perfil salvo!");
      setTimeout(() => onClose(), 500);
    } catch (err) {
      setError(err?.message || "Erro ao salvar perfil.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <span className="modal-title">Meu perfil</span>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSave} style={{ display: "grid", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              className="avatar"
              style={{
                width: 56,
                height: 56,
                fontSize: 18,
                background: avatarBg,
                overflow: "hidden",
                flexShrink: 0,
              }}
            >
              {avatarUrl.trim() ? (
                <img
                  src={avatarUrl.trim()}
                  alt={displayName || "Avatar"}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : (
                (displayName || user.name || "GA").slice(0, 2).toUpperCase()
              )}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 800, fontSize: 15 }}>{displayName || user.name}</div>
              <div style={{ fontSize: 12, opacity: 0.7 }}>
                @{username.replace(/^@/, "") || "usuario"}
                {customStatus.trim() ? ` • ${customStatus.trim()}` : ""}
              </div>
            </div>
          </div>

          <div>
            <label className="field-label">Nome de exibição</label>
            <input
              className="field-input"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="field-label">@username</label>
            <input
              className="field-input"
              value={username}
              onChange={(e) => setUsername(e.target.value.replace(/^@/, ""))}
              required
            />
          </div>

          <div>
            <label className="field-label">Foto de perfil (256×256 ou 512×512)</label>
            <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6 }}>
              <label className="pill-btn" style={{ cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Upload size={13} /> Fazer upload
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      setError("");
                      const dataUrl = await compressImageToDataUrl(file, 512, 512);
                      setAvatarUrl(dataUrl);
                    } catch (err) {
                      setError(err?.message || "Erro ao carregar imagem.");
                    }
                    e.target.value = "";
                  }}
                />
              </label>
              {avatarUrl.trim() && (
                <button type="button" className="pill-btn" onClick={() => setAvatarUrl("")}>
                  Remover
                </button>
              )}
            </div>
            <input
              className="field-input"
              placeholder="Ou cole uma URL direta de imagem (https://...)"
              value={avatarUrl.startsWith("data:") ? "" : avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
            />
          </div>

          <div>
            <label className="field-label">Status personalizado</label>
            <input
              className="field-input"
              placeholder="ex: Online no Gaio"
              value={customStatus}
              onChange={(e) => setCustomStatus(e.target.value)}
            />
          </div>

          <div>
            <label className="field-label">Cor do avatar (quando sem foto)</label>
            <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
              {ROLE_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setAvatarBg(c)}
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: "50%",
                    background: c,
                    border: avatarBg === c ? "2px solid #fff" : "2px solid transparent",
                    cursor: "pointer",
                  }}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="field-label">Fundo na call de voz (quando câmera desligada)</label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginTop: 6 }}>
              {VOICE_BACKGROUNDS.map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => setVoiceBg(bg.value)}
                  style={{
                    height: 36,
                    borderRadius: 8,
                    background: bg.value || "var(--bg-elevated)",
                    border: voiceBg === bg.value ? "2px solid #00D26A" : "1px solid rgba(255,255,255,0.12)",
                    color: "#fff",
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {bg.label}
                </button>
              ))}
            </div>
          </div>

          {error && <div className="media-error">{error}</div>}
          {savedMsg && <div style={{ fontSize: 12, color: "#00D26A" }}>{savedMsg}</div>}

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button type="button" className="pill-btn" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? "Salvando..." : "Salvar perfil"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ExploreModal({ open, onClose, user, joinedServerIds, onJoined }) {
  const [servers, setServers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setError("");
    loadExploreServers()
      .then((list) => setServers(list))
      .catch((err) => setError(err?.message || "Erro ao carregar comunidades."))
      .finally(() => setLoading(false));
  }, [open]);

  if (!open) return null;

  async function handleJoin(srv) {
    if (!user?.id) return;
    setBusyId(srv.id);
    setError("");
    try {
      await joinServer(srv.id, user.id);
      if (onJoined) await onJoined(srv.id);
      onClose();
    } catch (err) {
      setError(err?.message || "Não foi possível entrar na comunidade.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 620 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Compass size={18} color="#00D26A" />
            <span>Explorar comunidades</span>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={16} />
          </button>
        </div>

        <p style={{ fontSize: 13, opacity: 0.75, margin: "0 0 14px" }}>
          Comunidades públicas que ativaram a opção de aparecer na aba Explorar.
        </p>

        {error && (
          <div className="media-error" style={{ marginBottom: 12 }}>
            {error}
          </div>
        )}

        {loading ? (
          <div style={{ padding: 24, textAlign: "center", opacity: 0.7 }}>
            Carregando comunidades...
          </div>
        ) : servers.length === 0 ? (
          <div style={{ padding: 24, textAlign: "center", opacity: 0.7 }}>
            Nenhuma comunidade pública ainda. Ative &ldquo;Aparecer no Explorar&rdquo; nas configurações de uma comunidade.
          </div>
        ) : (
          <div style={{ display: "grid", gap: 10, maxHeight: 360, overflowY: "auto" }}>
            {servers.map((srv) => {
              const isMember = joinedServerIds.includes(srv.id);
              return (
                <div
                  key={srv.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    padding: "12px 14px",
                    borderRadius: 12,
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(255,255,255,0.08)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 12,
                        background: srv.accent || "#00D26A",
                        color: "#081013",
                        fontWeight: 800,
                        display: "grid",
                        placeItems: "center",
                        overflow: "hidden",
                        flexShrink: 0,
                      }}
                    >
                      {srv.iconUrl ? (
                        <img
                          src={srv.iconUrl}
                          alt={srv.name}
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        />
                      ) : (
                        srv.short
                      )}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{srv.name}</div>
                      <div style={{ fontSize: 12, opacity: 0.7 }}>{srv.description}</div>
                    </div>
                  </div>
                  <button
                    className="btn-primary"
                    style={{ padding: "7px 14px", fontSize: 12 }}
                    disabled={isMember || busyId === srv.id}
                    onClick={() => handleJoin(srv)}
                  >
                    {isMember ? "Membro" : busyId === srv.id ? "Entrando..." : "Entrar"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function InviteModal({ open, onClose, server, user, onAccepted, onServerSynced }) {
  const [username, setUsername] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [invites, setInvites] = useState([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || !user?.id) return;
    setStatus("");
    setError("");
    setCopied(false);
    loadMyInvites(user.id)
      .then((list) => setInvites(list))
      .catch(() => setInvites([]));
  }, [open, user?.id]);

  if (!open) return null;

  async function handleInvite(e) {
    e.preventDefault();
    if (!server?.id || !user?.id) return;
    setError("");
    setStatus("");
    setLoading(true);
    try {
      let targetServerId = server.id;
      if (server.source !== "supabase") {
        if (!String(user.id).includes("-")) {
          setError("Faça login com sua conta do Supabase para convidar outros usuários.");
          setLoading(false);
          return;
        }
        const synced = await createSupabaseServer({
          name: server.name,
          accent: server.accent || "#00D26A",
          ownerId: user.id,
          isPublic: Boolean(server.isPublic),
          description: server.description || "",
        });
        targetServerId = synced.id;
        if (onServerSynced) onServerSynced(server.id, synced);
      }
      const profile = await inviteUserByUsername({
        serverId: targetServerId,
        inviterId: user.id,
        username,
      });
      setStatus(`Convite enviado para @${profile.username}!`);
      setUsername("");
    } catch (err) {
      setError(err?.message || "Erro ao enviar convite.");
    } finally {
      setLoading(false);
    }
  }

  function handleCopyCode() {
    const code = server?.inviteCode || server?.id || "";
    if (!code) return;
    navigator.clipboard?.writeText(server.inviteCode ? window.location.origin + "/?convite=" + encodeURIComponent(code) : code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function handleRespond(inv, accept) {
    try {
      await respondToInvite(inv.id, inv.serverId, user.id, accept);
      setInvites((prev) => prev.filter((x) => x.id !== inv.id));
      if (accept && onAccepted) await onAccepted(inv.serverId);
    } catch (err) {
      setError(err?.message || "Erro ao responder convite.");
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <UserPlus size={18} color="#FFD60A" />
            <span>Convites</span>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={16} />
          </button>
        </div>

        {server && (
          <form onSubmit={handleInvite} style={{ marginBottom: 18 }}>
            <label className="field-label">
              Convidar para <strong>{server.name}</strong> por @username
            </label>
            <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
              <input
                className="field-input"
                placeholder="ex: @garcia"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
              <button className="btn-primary" type="submit" disabled={loading}>
                {loading ? "..." : "Convidar"}
              </button>
            </div>

            {server.inviteCode && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginTop: 10,
                  padding: "8px 10px",
                  borderRadius: 8,
                  background: "rgba(255,255,255,0.04)",
                  fontSize: 12,
                }}
              >
                <span>
                  Código: <strong>{server.inviteCode}</strong>
                </span>
                <button
                  type="button"
                  className="pill-btn"
                  style={{ padding: "4px 10px", fontSize: 11 }}
                  onClick={handleCopyCode}
                >
                  {copied ? <Check size={12} /> : <Copy size={12} />}{" "}
                  {copied ? "Copiado!" : server.inviteCode ? "Copiar link" : "Copiar código"}
                </button>
              </div>
            )}
          </form>
        )}

        {status && (
          <div style={{ fontSize: 12, color: "#00D26A", marginBottom: 10 }}>
            {status}
          </div>
        )}
        {error && (
          <div className="media-error" style={{ marginBottom: 10 }}>
            {error}
          </div>
        )}

        <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: 12 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontSize: 12,
              fontWeight: 700,
              opacity: 0.8,
              marginBottom: 8,
            }}
          >
            <Mail size={14} /> Convites recebidos ({invites.length})
          </div>
          {invites.length === 0 ? (
            <div style={{ fontSize: 12, opacity: 0.6 }}>Nenhum convite pendente.</div>
          ) : (
            <div style={{ display: "grid", gap: 8 }}>
              {invites.map((inv) => (
                <div
                  key={inv.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                    padding: "8px 10px",
                    borderRadius: 10,
                    background: "rgba(255,255,255,0.04)",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{inv.serverName}</div>
                    <div style={{ fontSize: 11, opacity: 0.7 }}>
                      Convite de {inv.inviterName} (@{inv.inviterHandle})
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      className="btn-primary"
                      style={{ padding: "5px 10px", fontSize: 11 }}
                      onClick={() => handleRespond(inv, true)}
                    >
                      <Check size={13} />
                    </button>
                    <button
                      className="icon-btn"
                      onClick={() => handleRespond(inv, false)}
                      aria-label="Recusar"
                    >
                      <X size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ServerSettingsModal({ open, onClose, server, onUpdated }) {
  const [tab, setTab] = useState("general"); // "general" | "roles"
  const [name, setName] = useState(server?.name || "");
  const [description, setDescription] = useState(server?.description || "");
  const [accent, setAccent] = useState(server?.accent || "#00D26A");
  const [iconUrl, setIconUrl] = useState(server?.iconUrl || "");
  const [bannerUrl, setBannerUrl] = useState(server?.bannerUrl || "");
  const [isPublic, setIsPublic] = useState(Boolean(server?.isPublic));
  const [category, setCategory] = useState(server?.category || "entretenimento");
  const [boostCount, setBoostCount] = useState(server?.boostCount || 0);
  const [boostLevel, setBoostLevel] = useState(server?.boostLevel || 0);
  const [boosting, setBoosting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Cargos
  const [roles, setRoles] = useState([]);
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleColor, setNewRoleColor] = useState("#FFD60A");
  const [newRoleAdmin, setNewRoleAdmin] = useState(false);

  useEffect(() => {
    if (!open || !server) return;
    setName(server.name || "");
    setDescription(server.description || "");
    setAccent(server.accent || "#00D26A");
    setIconUrl(server.iconUrl || "");
    setBannerUrl(server.bannerUrl || "");
    setIsPublic(Boolean(server.isPublic));
    setCategory(server.category || "entretenimento");
    setBoostCount(server.boostCount || 0);
    setBoostLevel(server.boostLevel || 0);
    setError("");
    setTab("general");
    if (server.source === "supabase") {
      loadServerRoles(server.id).then(setRoles).catch(() => setRoles([]));
    } else {
      setRoles(server.roles || []);
    }
  }, [server, open]);

  if (!open || !server) return null;

  async function handleSaveGeneral(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const patch = {
      name: name.trim() || server.name,
      description,
      accent,
      iconUrl,
      bannerUrl,
      isPublic,
      category,
    };
    try {
      if (server.source === "supabase") {
        await updateServerSettings(server.id, patch);
      }
      if (onUpdated) onUpdated(server.id, patch);
      onClose();
    } catch (err) {
      setError(err?.message || "Erro ao salvar configurações.");
    } finally {
      setSaving(false);
    }
  }

  async function handleBoostServer() {
    if (!server?.id || server.source !== "supabase") {
      setError("Apenas comunidades salvas no servidor podem receber impulsos.");
      return;
    }
    setBoosting(true);
    setError("");
    try {
      let res;
      try {
        res = await boostCommunity(server.id, "admin");
      } catch (adminErr) {
        console.warn("Admin boost fallback:", adminErr);
        const msg = adminErr?.message || "";
        if (/not_admin|unauthorized|permission|admin/i.test(msg)) {
          res = await boostCommunity(server.id, "xp");
        } else {
          throw adminErr;
        }
      }
      const nextCount = res?.boost_count ?? boostCount + 1;
      const nextLevel = res?.boost_level ?? boostLevel;
      setBoostCount(nextCount);
      setBoostLevel(nextLevel);
      if (onUpdated) onUpdated(server.id, { boostCount: nextCount, boostLevel: nextLevel });
    } catch (err) {
      setError(err?.message || "Não foi possível impulsionar esta comunidade.");
    } finally {
      setBoosting(false);
    }
  }

  async function handleAddRole(e) {
    e.preventDefault();
    const clean = newRoleName.trim();
    if (!clean) return;
    setError("");
    try {
      if (server.source === "supabase") {
        const created = await createServerRole({
          serverId: server.id,
          name: clean,
          color: newRoleColor,
          isAdmin: newRoleAdmin,
        });
        setRoles((prev) => [created, ...prev]);
      } else {
        const localRole = {
          id: `r-${Date.now()}`,
          name: clean,
          color: newRoleColor,
          isAdmin: newRoleAdmin,
        };
        const next = [localRole, ...roles];
        setRoles(next);
        if (onUpdated) onUpdated(server.id, { roles: next });
      }
      setNewRoleName("");
      setNewRoleAdmin(false);
    } catch (err) {
      setError(err?.message || "Erro ao criar cargo.");
    }
  }

  async function handleRemoveRole(roleId) {
    try {
      if (server.source === "supabase") {
        await deleteServerRole(roleId);
      }
      const next = roles.filter((r) => r.id !== roleId);
      setRoles(next);
      if (server.source !== "supabase" && onUpdated) {
        onUpdated(server.id, { roles: next });
      }
    } catch (err) {
      setError(err?.message || "Erro ao remover cargo.");
    }
  }

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      style={{
        display: "flex",
        justifyContent: "flex-end",
        alignItems: "stretch",
        padding: 0,
      }}
    >
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "min(500px, 100vw)",
          maxWidth: "none",
          height: "100vh",
          maxHeight: "100vh",
          borderRadius: 0,
          borderTop: "none",
          borderRight: "none",
          borderBottom: "none",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          padding: "20px 22px 0",
          boxShadow: "-18px 0 48px rgba(0,0,0,0.45)",
        }}
      >
        <div className="modal-head" style={{ flexShrink: 0 }}>
          <span>Configurações — {server.name}</span>
          <button className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={16} />
          </button>
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 14, flexShrink: 0 }}>
          <button
            type="button"
            className={`pill-btn ${tab === "general" ? "primary" : ""}`}
            onClick={() => setTab("general")}
          >
            <Palette size={13} /> Geral & Visual
          </button>
          <button
            type="button"
            className={`pill-btn ${tab === "roles" ? "primary" : ""}`}
            onClick={() => setTab("roles")}
          >
            <Shield size={13} /> Cargos ({roles.length})
          </button>
        </div>

        {error && (
          <div className="media-error" style={{ marginBottom: 10 }}>
            {error}
          </div>
        )}

        {tab === "general" ? (
          <form
            onSubmit={handleSaveGeneral}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 12,
              flex: 1,
              minHeight: 0,
              overflowY: "auto",
              paddingRight: 4,
              paddingBottom: 16,
            }}
          >
            <div>
              <label className="field-label">Nome da comunidade</label>
              <input
                className="field-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="field-label">Descrição</label>
              <input
                className="field-input"
                placeholder="Sobre o que é essa comunidade?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div>
                <label className="field-label">Ícone (512×512 px)</label>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 10,
                      background: accent || "#00D26A",
                      color: "#081013",
                      fontWeight: 800,
                      fontSize: 13,
                      display: "grid",
                      placeItems: "center",
                      overflow: "hidden",
                      flexShrink: 0,
                    }}
                  >
                    {iconUrl.trim() ? (
                      <img src={iconUrl.trim()} alt="Ícone" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    ) : (
                      (name || server.short || "GA").slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <label className="pill-btn" style={{ cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11, padding: "5px 10px" }}>
                    <Upload size={12} /> Upload
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: "none" }}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          setError("");
                          const dataUrl = await compressImageToDataUrl(file, 512, 512);
                          setIconUrl(dataUrl);
                        } catch (err) {
                          setError(err?.message || "Erro ao carregar ícone.");
                        }
                        e.target.value = "";
                      }}
                    />
                  </label>
                  {iconUrl.trim() && (
                    <button type="button" className="icon-btn" onClick={() => setIconUrl("")} title="Remover ícone">
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
                <input
                  className="field-input"
                  placeholder="Ou URL direta (https://...)"
                  value={iconUrl.startsWith("data:") ? "" : iconUrl}
                  onChange={(e) => setIconUrl(e.target.value)}
                />
              </div>

              <div>
                <label className="field-label">Banner (960×540 ou 1200×400)</label>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <div
                    style={{
                      width: 64,
                      height: 38,
                      borderRadius: 8,
                      background: "rgba(255,255,255,0.06)",
                      border: "1px solid rgba(255,255,255,0.1)",
                      overflow: "hidden",
                      display: "grid",
                      placeItems: "center",
                      fontSize: 10,
                      opacity: 0.85,
                      flexShrink: 0,
                    }}
                  >
                    {bannerUrl.trim() ? (
                      <img src={bannerUrl.trim()} alt="Banner" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    ) : (
                      "16:9"
                    )}
                  </div>
                  <label className="pill-btn" style={{ cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11, padding: "5px 10px" }}>
                    <Upload size={12} /> Upload
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: "none" }}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          setError("");
                          const dataUrl = await compressImageToDataUrl(file, 1200, 480);
                          setBannerUrl(dataUrl);
                        } catch (err) {
                          setError(err?.message || "Erro ao carregar banner.");
                        }
                        e.target.value = "";
                      }}
                    />
                  </label>
                  {bannerUrl.trim() && (
                    <button type="button" className="icon-btn" onClick={() => setBannerUrl("")} title="Remover banner">
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
                <input
                  className="field-input"
                  placeholder="Ou URL direta (https://...)"
                  value={bannerUrl.startsWith("data:") ? "" : bannerUrl}
                  onChange={(e) => setBannerUrl(e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: "grid", gap: 8 }}>
              <label className="field-label">
                Presets animados (Boost)
              </label>
              <div style={{ display: "grid", gap: 8 }}>
                <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
                  Ícones animados · {boostLevel >= 1 ? "Liberado (Nível 1+)" : "Requer Nível 1 (2 boosts)"}
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {[
                    { id: "preset:aurora", label: "Aurora", cls: "gaio-icon-preset-aurora" },
                    { id: "preset:pulso-neon", label: "Pulso Neon", cls: "gaio-icon-preset-pulso-neon" },
                    { id: "preset:orbita-esmeralda", label: "Esmeralda", cls: "gaio-icon-preset-orbita-esmeralda" },
                    { id: "preset:ouro", label: "Ouro", cls: "gaio-icon-preset-ouro" },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      disabled={boostLevel < 1}
                      onClick={() => setIconUrl(p.id)}
                      title={p.label}
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 12,
                        border: iconUrl === p.id ? "2px solid #fff" : "1px solid rgba(255,255,255,0.2)",
                        cursor: boostLevel >= 1 ? "pointer" : "not-allowed",
                        opacity: boostLevel >= 1 ? 1 : 0.45,
                      }}
                      className={p.cls}
                    />
                  ))}
                </div>
                <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>
                  Banners animados · {boostLevel >= 2 ? "Liberado (Nível 2)" : "Requer Nível 2 (5 boosts)"}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
                  {[
                    { id: "preset:banner-aurora", label: "Aurora", cls: "gaio-banner-preset-aurora" },
                    { id: "preset:banner-nebulosa", label: "Nebulosa", cls: "gaio-banner-preset-nebulosa" },
                    { id: "preset:banner-ondas", label: "Ondas", cls: "gaio-banner-preset-ondas" },
                    { id: "preset:banner-dourado", label: "Dourado", cls: "gaio-banner-preset-dourado" },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      disabled={boostLevel < 2}
                      onClick={() => setBannerUrl(p.id)}
                      title={p.label}
                      className={p.cls}
                      style={{
                        height: 36,
                        borderRadius: 10,
                        border: bannerUrl === p.id ? "2px solid #fff" : "1px solid rgba(255,255,255,0.2)",
                        cursor: boostLevel >= 2 ? "pointer" : "not-allowed",
                        opacity: boostLevel >= 2 ? 1 : 0.45,
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="field-label">Cor de destaque</label>
              <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                {ROLE_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setAccent(c)}
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: "50%",
                      background: c,
                      border: accent === c ? "2px solid #fff" : "2px solid transparent",
                      cursor: "pointer",
                    }}
                  />
                ))}
              </div>
            </div>

            <div style={{ display: "grid", gap: 6 }}>
              <label className="field-label">Categoria na aba Explorar</label>
              <select
                className="field-input"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="gamer">Gamer</option>
                <option value="musica">Música</option>
                <option value="entretenimento">Entretenimento</option>
                <option value="tecnologia">Tecnologia</option>
                <option value="educacao">Educação</option>
              </select>
            </div>

            <label
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "10px 12px",
                borderRadius: 10,
                background: "rgba(255,255,255,0.04)",
                cursor: "pointer",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                {isPublic ? <Globe size={18} color="#00D26A" /> : <Lock size={18} color="#FFD60A" />}
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>Aparecer na aba Explorar</div>
                  <div style={{ fontSize: 11, opacity: 0.7 }}>
                    {isPublic
                      ? "Qualquer usuário pode encontrar e entrar"
                      : "Comunidade privada (apenas por convite)"}
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
              />
            </label>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                padding: "12px 14px",
                borderRadius: 10,
                background: "rgba(168,85,247,0.08)",
                border: "1px solid rgba(168,85,247,0.28)",
              }}
            >
              <div style={{ display: "grid", gap: 2 }}>
                <div style={{ fontWeight: 800, fontSize: 13, color: "#e9d5ff" }}>
                  ⚡ Impulsos da comunidade · {boostCount} {boostLevel >= 2 ? "(Nível 2)" : boostLevel >= 1 ? "(Nível 1)" : "(Sem nível)"}
                </div>
                <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
                  Nível 1 (2 boosts): ícone animado · Nível 2 (5 boosts): banner animado
                </div>
              </div>
              <button
                type="button"
                className="pill-btn"
                disabled={boosting}
                onClick={handleBoostServer}
                style={{
                  borderColor: "rgba(168,85,247,0.45)",
                  color: "#e9d5ff",
                  background: "rgba(168,85,247,0.18)",
                  whiteSpace: "nowrap",
                  cursor: boosting ? "wait" : "pointer",
                  opacity: server?.source !== "supabase" ? 0.65 : 1,
                }}
              >
                {boosting ? "Impulsionando..." : "⚡ Impulsionar"}
              </button>
            </div>
            {error && (
              <div style={{ fontSize: 12, color: "#fca5a5", background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 8, padding: "8px 10px" }}>
                {error}
              </div>
            )}

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 8,
                position: "sticky",
                bottom: 0,
                marginTop: "auto",
                padding: "14px 0 18px",
                background: "var(--bg-elevated, #121722)",
                borderTop: "1px solid var(--border)",
              }}
            >
              <button type="button" className="pill-btn" onClick={onClose}>
                Cancelar
              </button>
              <button type="submit" className="pill-btn primary" disabled={saving}>
                {saving ? "Salvando..." : "Salvar"}
              </button>
            </div>
          </form>
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            <form onSubmit={handleAddRole} style={{ display: "grid", gap: 8 }}>
              <label className="field-label">Criar novo cargo</label>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  className="field-input"
                  placeholder="ex: Moderador, VIP, Designer"
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  required
                />
                <button type="submit" className="pill-btn primary">
                  <Plus size={14} /> Criar
                </button>
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", gap: 6 }}>
                  {ROLE_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewRoleColor(c)}
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: "50%",
                        background: c,
                        border: newRoleColor === c ? "2px solid #fff" : "2px solid transparent",
                        cursor: "pointer",
                      }}
                    />
                  ))}
                </div>
                <label style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={newRoleAdmin}
                    onChange={(e) => setNewRoleAdmin(e.target.checked)}
                  />
                  Admin
                </label>
              </div>
            </form>

            <div style={{ display: "grid", gap: 6, maxHeight: 220, overflowY: "auto" }}>
              {roles.length === 0 ? (
                <div style={{ fontSize: 12, opacity: 0.6 }}>Nenhum cargo criado ainda.</div>
              ) : (
                roles.map((r) => (
                  <div
                    key={r.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "8px 10px",
                      borderRadius: 8,
                      background: "rgba(255,255,255,0.04)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: "50%",
                          background: r.color || "#FFD60A",
                        }}
                      />
                      <span style={{ fontWeight: 700, fontSize: 13 }}>{r.name}</span>
                      {r.isAdmin && (
                        <span style={{ fontSize: 10, opacity: 0.75, padding: "1px 6px", borderRadius: 6, background: "rgba(255,214,10,0.16)", color: "#FFD60A" }}>
                          ADMIN
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => handleRemoveRole(r.id)}
                      aria-label="Excluir cargo"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
