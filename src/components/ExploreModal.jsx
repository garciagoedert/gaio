"use client";

import { useEffect, useState } from "react";
import { Compass, X, Globe, Lock, UserPlus, Check, Mail } from "lucide-react";
import {
  loadExploreServers,
  joinServer,
  inviteUserByUsername,
  loadMyInvites,
  respondToInvite,
  updateServerSettings,
} from "../lib/gaioApi";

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
            Nenhuma comunidade pública ainda. Crie uma ou ative &ldquo;Aparecer no Explorar&rdquo; nas configurações.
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
                        flexShrink: 0,
                      }}
                    >
                      {srv.short}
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

export function InviteModal({ open, onClose, server, user, onAccepted }) {
  const [username, setUsername] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [invites, setInvites] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !user?.id) return;
    setStatus("");
    setError("");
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
      const profile = await inviteUserByUsername({
        serverId: server.id,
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
              <div style={{ fontSize: 12, opacity: 0.7, marginTop: 6 }}>
                Código da sala: <code>{server.inviteCode}</code>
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
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, opacity: 0.8, marginBottom: 8 }}>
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
  const [isPublic, setIsPublic] = useState(Boolean(server?.isPublic));
  const [description, setDescription] = useState(server?.description || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setIsPublic(Boolean(server?.isPublic));
    setDescription(server?.description || "");
    setError("");
  }, [server, open]);

  if (!open || !server) return null;

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await updateServerSettings(server.id, { isPublic, description });
      if (onUpdated) onUpdated(server.id, { isPublic, description });
      onClose();
    } catch (err) {
      setError(err?.message || "Erro ao salvar configurações.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <span>Configurações — {server.name}</span>
          <button className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSave} style={{ display: "grid", gap: 14 }}>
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

          <div>
            <label className="field-label">Descrição da comunidade</label>
            <input
              className="field-input"
              placeholder="Sobre o que é essa comunidade?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {error && <div className="media-error">{error}</div>}

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button type="button" className="icon-btn" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
