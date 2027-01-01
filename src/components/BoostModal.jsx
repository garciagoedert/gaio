"use client";

import { useState } from "react";
import { X, Zap } from "lucide-react";
import { boostCommunity } from "../lib/gaioApi";

export default function BoostModal({ open, onClose, server, isAdmin = false, onBoosted }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  if (!open || !server) return null;

  const count = server.boostCount || 0;
  const level = server.boostLevel || 0;
  const nextTarget = count < 2 ? 2 : 5;
  const progress = Math.min(100, Math.round((count / nextTarget) * 100));

  async function handleBoost() {
    if (!server?.id || server.source !== "supabase") {
      setError("Apenas comunidades salvas no servidor podem receber impulsos.");
      return;
    }
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      let res;
      if (isAdmin) {
        res = await boostCommunity(server.id, "admin");
      } else {
        try {
          res = await boostCommunity(server.id, "admin");
        } catch (adminErr) {
          const msg = adminErr?.message || "";
          if (/not_admin|unauthorized|permission|admin/i.test(msg)) {
            res = await boostCommunity(server.id, "xp");
          } else {
            throw adminErr;
          }
        }
      }
      const nextCount = res?.boost_count ?? count + 1;
      const nextLevel = res?.boost_level ?? level;
      if (onBoosted) onBoosted(server.id, { boostCount: nextCount, boostLevel: nextLevel });
      setSuccess("Impulso aplicado com sucesso! Válido por 30 dias.");
    } catch (err) {
      setError(err?.message || "Não foi possível impulsionar esta comunidade.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Impulsionar ${server.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card" style={{ maxWidth: 460 }}>
        <div className="modal-head">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Zap size={18} color="#c084fc" />
            <span>Impulsionar — {server.name}</span>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        <div style={{ display: "grid", gap: 16 }}>
          <div
            style={{
              padding: "16px",
              borderRadius: 14,
              background: "linear-gradient(135deg, rgba(168,85,247,0.18), rgba(29,123,255,0.12))",
              border: "1px solid rgba(168,85,247,0.32)",
              display: "grid",
              gap: 10,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <strong style={{ fontSize: 16, color: "#f3e8ff" }}>
                {count} {count === 1 ? "impulso ativo" : "impulsos ativos"}
              </strong>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  padding: "3px 10px",
                  borderRadius: 999,
                  background: level >= 2 ? "rgba(168,85,247,0.35)" : level >= 1 ? "rgba(59,130,246,0.3)" : "rgba(255,255,255,0.1)",
                  color: "#fff",
                }}
              >
                {level >= 2 ? "Nível 2" : level >= 1 ? "Nível 1" : "Sem nível"}
              </span>
            </div>

            <div style={{ height: 8, borderRadius: 999, background: "rgba(255,255,255,0.12)", overflow: "hidden" }}>
              <div
                style={{
                  width: `${progress}%`,
                  height: "100%",
                  borderRadius: 999,
                  background: "linear-gradient(90deg, #a855f7, #3b82f6)",
                  transition: "width 0.25s ease",
                }}
              />
            </div>

            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.75)", lineHeight: 1.5 }}>
              Cada impulso dura <strong>30 dias</strong>.<br />
              • <strong>Nível 1 (2 boosts):</strong> ícone animado<br />
              • <strong>Nível 2 (5 boosts):</strong> banner animado
            </div>
          </div>

          {error && (
            <div
              style={{
                fontSize: 12,
                color: "#fca5a5",
                background: "rgba(239,68,68,0.12)",
                border: "1px solid rgba(239,68,68,0.3)",
                borderRadius: 8,
                padding: "8px 10px",
              }}
            >
              {error}
            </div>
          )}

          {success && (
            <div
              style={{
                fontSize: 12,
                color: "#86efac",
                background: "rgba(34,197,94,0.12)",
                border: "1px solid rgba(34,197,94,0.3)",
                borderRadius: 8,
                padding: "8px 10px",
              }}
            >
              {success}
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
              {isAdmin ? "Modo Admin: grátis e ilimitado" : "Custo: 200 XP por impulso"}
            </span>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="pill-btn" onClick={onClose}>
                Fechar
              </button>
              <button
                type="button"
                className="pill-btn"
                disabled={loading}
                onClick={handleBoost}
                style={{
                  background: "linear-gradient(135deg, #9333ea, #6366f1)",
                  borderColor: "rgba(192,132,252,0.6)",
                  color: "#fff",
                  fontWeight: 800,
                }}
              >
                {loading ? "Impulsionando..." : "⚡ Impulsionar"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
