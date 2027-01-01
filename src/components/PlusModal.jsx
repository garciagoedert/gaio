"use client";

import { useState } from "react";
import { Sparkles, X, Check, Upload, Video, Shield, Crown } from "lucide-react";

const BENEFITS = [
  { icon: Upload, text: "Uploads maiores: de 15 MB para até 100 MB por arquivo" },
  { icon: Video, text: "Prioridade e maior qualidade em vídeo e compartilhamento de tela" },
  { icon: Crown, text: "Selo exclusivo Gaio Plus ao lado do seu @username" },
  { icon: Shield, text: "Fundos de voz customizados e destaque extra para comunidades" },
];

export default function PlusModal({ open, onClose }) {
  const [billing, setBilling] = useState("monthly"); // "monthly" | "yearly"
  const [notice, setNotice] = useState("");

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        style={{
          maxWidth: 500,
          border: "1px solid rgba(255,214,10,0.35)",
          background:
            "linear-gradient(160deg, var(--bg-elevated) 0%, rgba(255,214,10,0.06) 100%)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Sparkles size={18} color="#FFD60A" />
            <span style={{ fontWeight: 900 }}>Gaio Plus</span>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={16} />
          </button>
        </div>

        <p style={{ fontSize: 13, opacity: 0.78, margin: "0 0 14px" }}>
          Desbloqueie mais espaço, qualidade de voz/vídeo e personalização exclusiva para apoiar o crescimento do Gaio.
        </p>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 8,
            padding: 4,
            borderRadius: 12,
            background: "var(--bg-rail)",
            border: "1px solid var(--border)",
            marginBottom: 16,
          }}
        >
          <button
            type="button"
            onClick={() => setBilling("monthly")}
            style={{
              padding: "8px 10px",
              borderRadius: 9,
              border: "none",
              fontSize: 12,
              fontWeight: 700,
              cursor: "pointer",
              background: billing === "monthly" ? "var(--br-green)" : "transparent",
              color: billing === "monthly" ? "#081013" : "var(--text-soft)",
            }}
          >
            Mensal • R$ 14,90
          </button>
          <button
            type="button"
            onClick={() => setBilling("yearly")}
            style={{
              padding: "8px 10px",
              borderRadius: 9,
              border: "none",
              fontSize: 12,
              fontWeight: 700,
              cursor: "pointer",
              background: billing === "yearly" ? "var(--br-green)" : "transparent",
              color: billing === "yearly" ? "#081013" : "var(--text-soft)",
            }}
          >
            Anual • R$ 149 (2 meses grátis)
          </button>
        </div>

        <div style={{ display: "grid", gap: 10, marginBottom: 18 }}>
          {BENEFITS.map((b, idx) => {
            const Icon = b.icon;
            return (
              <div key={idx} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13 }}>
                <span
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    background: "rgba(255,214,10,0.14)",
                    color: "#FFD60A",
                    display: "grid",
                    placeItems: "center",
                    flexShrink: 0,
                  }}
                >
                  <Icon size={14} />
                </span>
                <span>{b.text}</span>
              </div>
            );
          })}
        </div>

        {notice && (
          <div
            style={{
              padding: "10px 12px",
              borderRadius: 10,
              background: "rgba(0,210,106,0.12)",
              color: "var(--br-green)",
              fontSize: 12,
              fontWeight: 700,
              marginBottom: 12,
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Check size={14} /> {notice}
          </div>
        )}

        <button
          type="button"
          className="btn-primary"
          style={{ width: "100%", justifyContent: "center", padding: "12px 16px", fontSize: 14 }}
          onClick={() =>
            setNotice(
              `Plano ${billing === "monthly" ? "Mensal (R$ 14,90/mês)" : "Anual (R$ 149/ano)"} selecionado! Falta apenas conectar o webhook Stripe/Mercado Pago para ativar o checkout real.`
            )
          }
        >
          <Sparkles size={15} /> Assinar Gaio Plus
        </button>
      </div>
    </div>
  );
}
