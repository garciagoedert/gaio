"use client";

import { useState } from "react";
import { Flag, X, Check } from "lucide-react";
import { submitReport } from "../lib/gaioApi";

const REASONS = [
  "Spam ou golpe",
  "Assédio ou discurso de ódio",
  "Conteúdo impróprio",
  "Violação de privacidade",
  "Outro motivo",
];

export default function ReportModal({ open, onClose, reporterId, target }) {
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  if (!open || !target) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await submitReport({
        reporterId,
        targetType: target.type || "message",
        targetId: String(target.id || "unknown"),
        reason,
        details: details.trim() || target.preview || "",
      });
      setSent(true);
      setTimeout(() => {
        setSent(false);
        setDetails("");
        onClose();
      }, 1100);
    } catch (err) {
      setError(err?.message || "Não foi possível enviar a denúncia.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Flag size={16} color="#f24848" />
            <span>Denunciar {target.type === "server" ? "comunidade" : target.type === "user" ? "usuário" : "mensagem"}</span>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={16} />
          </button>
        </div>

        {sent ? (
          <div style={{ padding: "24px 8px", textAlign: "center", display: "grid", gap: 10, justifyItems: "center" }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: "50%",
                background: "rgba(0,210,106,0.16)",
                color: "#00D26A",
                display: "grid",
                placeItems: "center",
              }}
            >
              <Check size={22} />
            </div>
            <div style={{ fontWeight: 800, fontSize: 15 }}>Denúncia enviada!</div>
            <div style={{ fontSize: 12, opacity: 0.7 }}>Nossa equipe de moderação vai avaliar em breve.</div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: "grid", gap: 12 }}>
            {target.preview && (
              <div
                style={{
                  padding: "10px 12px",
                  borderRadius: 10,
                  background: "var(--bg-elevated)",
                  border: "1px solid var(--border)",
                  fontSize: 12,
                  opacity: 0.85,
                }}
              >
                &ldquo;{target.preview.slice(0, 120)}&rdquo;
              </div>
            )}

            <div>
              <label className="field-label">Motivo</label>
              <select
                className="field-input"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              >
                {REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="field-label">Detalhes (opcional)</label>
              <textarea
                className="field-input"
                rows={3}
                placeholder="Descreva o que aconteceu para ajudar nossa moderação..."
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                style={{ resize: "vertical" }}
              />
            </div>

            {error && <div className="media-error">{error}</div>}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button type="button" className="pill-btn" onClick={onClose}>
                Cancelar
              </button>
              <button
                type="submit"
                className="btn-primary"
                style={{ background: "#f24848", color: "#fff" }}
                disabled={busy}
              >
                {busy ? "Enviando..." : "Enviar denúncia"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
