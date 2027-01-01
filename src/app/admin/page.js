"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Shield, ArrowLeft, Check, Archive, Eye, Flag, Lock } from "lucide-react";
import { loadAllReports, updateReportStatus } from "../../lib/gaioApi";
import { supabase } from "../../lib/supabase";

const STATUS_META = {
  open: { label: "Aberta", color: "#f24848" },
  reviewing: { label: "Em análise", color: "#FFD60A" },
  resolved: { label: "Resolvida", color: "#00D26A" },
  dismissed: { label: "Arquivada", color: "#94A3B8" },
};

export default function AdminPage() {
  const [authState, setAuthState] = useState("checking"); // "checking" | "authorized" | "denied"
  const [reports, setReports] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function refresh() {
    setLoading(true);
    setError("");
    try {
      const list = await loadAllReports();
      setReports(list);
    } catch (err) {
      setError(err?.message || "Acesso restrito ou erro ao carregar denúncias.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function checkAccess() {
      try {
        const { data: userData } = await supabase.auth.getUser();
        const user = userData?.user;
        if (!user) {
          if (active) setAuthState("denied");
          return;
        }
        const { data: profile, error: pErr } = await supabase
          .from("profiles")
          .select("is_platform_admin")
          .eq("id", user.id)
          .single();

        if (pErr || !profile?.is_platform_admin) {
          if (active) setAuthState("denied");
          return;
        }
        if (active) {
          setAuthState("authorized");
          refresh();
        }
      } catch {
        if (active) setAuthState("denied");
      }
    }
    checkAccess();
    return () => {
      active = false;
    };
  }, []);

  if (authState === "checking") {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "var(--bg-main)",
          color: "var(--text)",
          fontSize: 14,
          opacity: 0.75,
        }}
      >
        Verificando permissões...
      </div>
    );
  }

  if (authState === "denied") {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "var(--bg-main)",
          color: "var(--text)",
          padding: 24,
        }}
      >
        <div
          style={{
            maxWidth: 420,
            width: "100%",
            padding: 28,
            borderRadius: 16,
            background: "var(--bg-elevated)",
            border: "1px solid var(--border)",
            display: "grid",
            gap: 14,
            textAlign: "center",
            justifyItems: "center",
          }}
        >
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 14,
              background: "rgba(242,72,72,0.14)",
              color: "#f24848",
              display: "grid",
              placeItems: "center",
            }}
          >
            <Lock size={22} />
          </div>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 900 }}>Acesso restrito</h1>
          <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)", lineHeight: 1.5 }}>
            Esta área é exclusiva para administradores da plataforma Gaio.
          </p>
          <Link href="/" className="pill-btn primary" style={{ textDecoration: "none", marginTop: 4 }}>
            <ArrowLeft size={14} /> Voltar ao app
          </Link>
        </div>
      </div>
    );
  }

  async function handleStatus(id, nextStatus) {
    try {
      await updateReportStatus(id, nextStatus);
      setReports((prev) => prev.map((r) => (r.id === id ? { ...r, status: nextStatus } : r)));
    } catch (err) {
      setError(err?.message || "Erro ao atualizar status.");
    }
  }

  const visible = filter === "all" ? reports : reports.filter((r) => r.status === filter);

  return (
    <div
      style={{
        minHeight: "100vh",
        height: "100vh",
        overflowY: "auto",
        background: "var(--bg-main)",
        color: "var(--text)",
        padding: "28px 32px 60px",
      }}
    >
      <div style={{ maxWidth: 980, margin: "0 auto", display: "grid", gap: 20 }}>
        <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: "rgba(242,72,72,0.14)",
                color: "#f24848",
                display: "grid",
                placeItems: "center",
              }}
            >
              <Shield size={20} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>Moderação Gaio</h1>
              <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
                Fila interna de denúncias (Trust &amp; Safety)
              </p>
            </div>
          </div>

          <Link href="/" className="pill-btn" style={{ textDecoration: "none" }}>
            <ArrowLeft size={14} /> Voltar ao app
          </Link>
        </header>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {[
            { id: "all", label: `Todas (${reports.length})` },
            { id: "open", label: "Abertas" },
            { id: "reviewing", label: "Em análise" },
            { id: "resolved", label: "Resolvidas" },
            { id: "dismissed", label: "Arquivadas" },
          ].map((f) => (
            <button
              key={f.id}
              className={`pill-btn ${filter === f.id ? "primary" : ""}`}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>

        {error && <div className="media-error">{error}</div>}

        {loading ? (
          <div style={{ opacity: 0.7, fontSize: 13 }}>Carregando denúncias...</div>
        ) : visible.length === 0 ? (
          <div
            style={{
              padding: 32,
              borderRadius: 14,
              background: "var(--bg-elevated)",
              border: "1px dashed var(--border)",
              textAlign: "center",
              opacity: 0.75,
              fontSize: 14,
            }}
          >
            Nenhuma denúncia nesta fila.
          </div>
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            {visible.map((r) => {
              const meta = STATUS_META[r.status] || STATUS_META.open;
              return (
                <article
                  key={r.id}
                  style={{
                    padding: 18,
                    borderRadius: 14,
                    background: "var(--bg-elevated)",
                    border: "1px solid var(--border)",
                    display: "grid",
                    gap: 10,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <Flag size={14} color={meta.color} />
                      <span style={{ fontWeight: 800, fontSize: 14 }}>{r.reason}</span>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 800,
                          padding: "3px 8px",
                          borderRadius: 999,
                          background: `${meta.color}22`,
                          color: meta.color,
                          textTransform: "uppercase",
                        }}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                      {new Date(r.created_at).toLocaleString("pt-BR")}
                    </span>
                  </div>

                  <div style={{ fontSize: 12, color: "var(--text-soft)" }}>
                    <strong>Alvo:</strong> {r.target_type} ({r.target_id})
                  </div>

                  {r.details && (
                    <div
                      style={{
                        padding: "10px 12px",
                        borderRadius: 10,
                        background: "var(--bg-main)",
                        border: "1px solid var(--border)",
                        fontSize: 13,
                      }}
                    >
                      {r.details}
                    </div>
                  )}

                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    <button className="pill-btn" onClick={() => handleStatus(r.id, "reviewing")}>
                      <Eye size={13} /> Em análise
                    </button>
                    <button className="pill-btn primary" onClick={() => handleStatus(r.id, "resolved")}>
                      <Check size={13} /> Resolver
                    </button>
                    <button className="pill-btn" onClick={() => handleStatus(r.id, "dismissed")}>
                      <Archive size={13} /> Arquivar
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
