"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Shield,
  ArrowLeft,
  Check,
  Archive,
  Eye,
  Flag,
  Lock,
  Users,
  CreditCard,
  Mail,
  LayoutDashboard,
  Search,
  Sparkles,
  Plus,
  RefreshCw,
  Ban,
  UserCheck,
  Crown,
  ExternalLink,
} from "lucide-react";
import {
  loadAllReports,
  updateReportStatus,
  loadAdminUsers,
  updateAdminUser,
  loadPlusPayments,
  createPlusPayment,
  updatePlusPaymentStatus,
} from "../../lib/gaioApi";
import { supabase } from "../../lib/supabase";
import Mascots, { HomeMascot } from "../../components/Mascots";

const DARK = {
  rail: "#090e12",
  sidebar: "#10171d",
  main: "#141c24",
  elevated: "#1b242e",
  hover: "#212c38",
  input: "#0d1318",
  border: "#23303d",
  blue: "#1d7bff",
  blueSoft: "rgba(29, 123, 255, 0.16)",
  green: "#00d26a",
  greenSoft: "rgba(0, 210, 106, 0.14)",
  yellow: "#ffd60a",
  yellowSoft: "rgba(255, 214, 10, 0.15)",
  danger: "#f24848",
  dangerSoft: "rgba(242, 72, 72, 0.16)",
  text: "#f2f5f8",
  soft: "#b6c2ce",
  muted: "#788796",
};

const REPORT_META = {
  open: { label: "Aberta", color: DARK.danger },
  reviewing: { label: "Em análise", color: DARK.yellow },
  resolved: { label: "Resolvida", color: DARK.green },
  dismissed: { label: "Arquivada", color: "#94a3b8" },
};

const PAYMENT_META = {
  paid: { label: "Pago", color: DARK.green },
  pending: { label: "Pendente", color: DARK.yellow },
  failed: { label: "Falhou", color: DARK.danger },
  refunded: { label: "Reembolsado", color: "#94a3b8" },
};

const brl = (cents) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format((cents || 0) / 100);

function cardStyle(extra = {}) {
  return {
    background: DARK.elevated,
    border: `1px solid ${DARK.border}`,
    borderRadius: 16,
    padding: 18,
    ...extra,
  };
}

function btnStyle(variant = "default", extra = {}) {
  const base = {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    padding: "8px 13px",
    borderRadius: 999,
    border: `1px solid ${DARK.border}`,
    background: DARK.input,
    color: DARK.text,
    fontSize: 12,
    fontWeight: 700,
    cursor: "pointer",
    textDecoration: "none",
    transition: "background 0.15s, border-color 0.15s",
  };
  if (variant === "primary") {
    return { ...base, background: DARK.blue, borderColor: DARK.blue, color: "#fff", ...extra };
  }
  if (variant === "success") {
    return { ...base, background: DARK.greenSoft, borderColor: `${DARK.green}55`, color: DARK.green, ...extra };
  }
  if (variant === "danger") {
    return { ...base, background: DARK.dangerSoft, borderColor: `${DARK.danger}55`, color: DARK.danger, ...extra };
  }
  return { ...base, ...extra };
}

export default function AdminPage() {
  const [authState, setAuthState] = useState("checking"); // "checking" | "authorized" | "denied"
  const [tab, setTab] = useState("overview"); // "overview" | "reports" | "users" | "payments" | "webmail"
  const [reports, setReports] = useState([]);
  const [users, setUsers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [reportFilter, setReportFilter] = useState("all");
  const [userQuery, setUserQuery] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("all");

  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [customMailboxes, setCustomMailboxes] = useState([
    "contato@gaio.app",
    "suporte@gaio.app",
    "financeiro@gaio.app",
    "oi@gaio.app",
  ]);
  const [newMailboxPrefix, setNewMailboxPrefix] = useState("");

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("gaio_custom_mailboxes") || "null");
      if (Array.isArray(saved) && saved.length > 0) {
        setCustomMailboxes(saved);
      }
    } catch {
      // ignore
    }
  }, []);

  function handleAddMailbox(e) {
    e.preventDefault();
    const clean = newMailboxPrefix
      .trim()
      .toLowerCase()
      .replace(/@gaio\.app$/i, "")
      .replace(/[^a-z0-9._-]/g, "");
    if (!clean) return;
    const addr = `${clean}@gaio.app`;
    if (customMailboxes.includes(addr)) {
      setNotice(`A caixa ${addr} já existe.`);
      return;
    }
    const next = [...customMailboxes, addr];
    setCustomMailboxes(next);
    setNewMailboxPrefix("");
    try {
      localStorage.setItem("gaio_custom_mailboxes", JSON.stringify(next));
    } catch {
      // ignore
    }
    setNotice(`Caixa ${addr} criada!`);
  }

  function handleRemoveMailbox(addr) {
    const next = customMailboxes.filter((m) => m !== addr);
    setCustomMailboxes(next);
    try {
      localStorage.setItem("gaio_custom_mailboxes", JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  const [newPayment, setNewPayment] = useState({
    user_id: "",
    amount_reais: "14,90",
    provider: "pix",
    status: "paid",
    external_id: "",
    notes: "",
  });

  async function refreshAll() {
    setLoading(true);
    setError("");
    try {
      const [repList, userList, payList] = await Promise.all([
        loadAllReports(),
        loadAdminUsers(),
        loadPlusPayments(),
      ]);
      setReports(repList);
      setUsers(userList);
      setPayments(payList);
    } catch (err) {
      setError(err?.message || "Erro ao carregar dados administrativos.");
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
          refreshAll();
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

  const stats = useMemo(() => {
    const plusUsers = users.filter((u) => u.plan === "plus").length;
    const openReports = reports.filter((r) => r.status === "open" || r.status === "reviewing").length;
    const paidTotal = payments
      .filter((p) => p.status === "paid")
      .reduce((sum, p) => sum + (Number(p.amount_cents) || 0), 0);
    const pendingPayments = payments.filter((p) => p.status === "pending").length;
    return {
      totalUsers: users.length,
      plusUsers,
      openReports,
      paidTotal,
      pendingPayments,
      estimatedMrr: plusUsers * 1490,
    };
  }, [users, reports, payments]);

  const userMap = useMemo(() => {
    const m = {};
    for (const u of users) m[u.id] = u;
    return m;
  }, [users]);

  const filteredReports = useMemo(
    () => (reportFilter === "all" ? reports : reports.filter((r) => r.status === reportFilter)),
    [reports, reportFilter]
  );

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        (u.display_name || "").toLowerCase().includes(q) ||
        (u.username || "").toLowerCase().includes(q) ||
        (u.id || "").toLowerCase().includes(q)
    );
  }, [users, userQuery]);

  const filteredPayments = useMemo(
    () => (paymentFilter === "all" ? payments : payments.filter((p) => p.status === paymentFilter)),
    [payments, paymentFilter]
  );

  async function handleReportStatus(id, nextStatus) {
    setError("");
    try {
      await updateReportStatus(id, nextStatus);
      setReports((prev) => prev.map((r) => (r.id === id ? { ...r, status: nextStatus } : r)));
    } catch (err) {
      setError(err?.message || "Erro ao atualizar denúncia.");
    }
  }

  async function handleUserPatch(userId, patch, successMsg) {
    setError("");
    setNotice("");
    try {
      const updated = await updateAdminUser(userId, patch);
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, ...updated } : u)));
      setNotice(successMsg);
    } catch (err) {
      setError(
        err?.message ||
          "Erro ao atualizar usuário. Verifique se a migration_v7 foi executada no Supabase."
      );
    }
  }

  async function handleCreatePayment(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    const numeric = Math.round(
      Number(String(newPayment.amount_reais).replace(/[^\d,.-]/g, "").replace(",", ".")) * 100
    );
    if (!numeric || numeric <= 0) {
      setError("Informe um valor válido em reais.");
      return;
    }
    try {
      const created = await createPlusPayment({
        user_id: newPayment.user_id || null,
        amount_cents: numeric,
        provider: newPayment.provider,
        status: newPayment.status,
        external_id: newPayment.external_id,
        notes: newPayment.notes,
      });
      setPayments((prev) => [created, ...prev]);
      setShowPaymentForm(false);
      setNewPayment({
        user_id: "",
        amount_reais: "14,90",
        provider: "pix",
        status: "paid",
        external_id: "",
        notes: "",
      });
      setNotice("Pagamento registrado com sucesso.");
    } catch (err) {
      setError(
        err?.message ||
          "Não foi possível registrar o pagamento. Execute supabase/migration_v7_admin_payments_webmail.sql no Supabase."
      );
    }
  }

  async function handlePaymentStatus(id, status) {
    setError("");
    try {
      const updated = await updatePlusPaymentStatus(id, status);
      setPayments((prev) => prev.map((p) => (p.id === id ? { ...p, ...updated } : p)));
    } catch (err) {
      setError(err?.message || "Erro ao atualizar pagamento.");
    }
  }

  if (authState === "checking") {
    return (
      <div
        data-theme="dark"
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: DARK.rail,
          color: DARK.soft,
          gap: 12,
        }}
      >
        <div style={{ display: "grid", justifyItems: "center", gap: 14 }}>
          <HomeMascot />
          <span style={{ fontSize: 13 }}>Verificando permissões do painel...</span>
        </div>
      </div>
    );
  }

  if (authState === "denied") {
    return (
      <div
        data-theme="dark"
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: `radial-gradient(circle at top, rgba(29,123,255,0.16), transparent 45%), ${DARK.rail}`,
          color: DARK.text,
          padding: 24,
        }}
      >
        <div
          style={cardStyle({
            maxWidth: 420,
            width: "100%",
            padding: 32,
            display: "grid",
            gap: 14,
            textAlign: "center",
            justifyItems: "center",
          })}
        >
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 16,
              background: DARK.dangerSoft,
              color: DARK.danger,
              display: "grid",
              placeItems: "center",
            }}
          >
            <Lock size={22} />
          </div>
          <h1 style={{ margin: 0, fontSize: 21, fontWeight: 900 }}>Acesso restrito</h1>
          <p style={{ margin: 0, fontSize: 13, color: DARK.muted, lineHeight: 1.55 }}>
            Esta área é exclusiva para administradores da plataforma Gaio.
          </p>
          <Link href="/" style={btnStyle("primary", { marginTop: 4 })}>
            <ArrowLeft size={14} /> Voltar ao app
          </Link>
        </div>
      </div>
    );
  }

  const navItems = [
    { id: "overview", label: "Visão Geral", icon: LayoutDashboard },
    { id: "reports", label: "Moderação", icon: Shield, badge: stats.openReports || null },
    { id: "users", label: "Usuários", icon: Users, badge: stats.totalUsers || null },
    { id: "payments", label: "Pagamentos Plus", icon: CreditCard, badge: stats.pendingPayments || null },
    { id: "webmail", label: "Webmail @gaio.app", icon: Mail },
  ];

  return (
    <div
      data-theme="dark"
      style={{
        minHeight: "100vh",
        height: "100vh",
        overflow: "hidden",
        display: "grid",
        gridTemplateColumns: "252px minmax(0, 1fr)",
        background: DARK.main,
        color: DARK.text,
      }}
    >
      {/* Sidebar */}
      <aside
        style={{
          background: DARK.sidebar,
          borderRight: `1px solid ${DARK.border}`,
          padding: "20px 14px",
          display: "flex",
          flexDirection: "column",
          gap: 18,
          overflowY: "auto",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "2px 6px 6px" }}>
          <div style={{ width: 38, height: 38, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", transform: "scale(0.68)", transformOrigin: "center" }}>
            <HomeMascot />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 900, fontSize: 16, letterSpacing: -0.2, lineHeight: 1.2 }}>Gaio Admin</div>
            <div style={{ fontSize: 11, color: DARK.muted, lineHeight: 1.3 }}>Central da plataforma</div>
          </div>
        </div>

        <nav style={{ display: "grid", gap: 4 }}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: 12,
                  border: active ? `1px solid ${DARK.blue}55` : "1px solid transparent",
                  background: active ? DARK.blueSoft : "transparent",
                  color: active ? DARK.text : DARK.soft,
                  fontWeight: active ? 800 : 600,
                  fontSize: 13,
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <Icon size={16} color={active ? DARK.blue : DARK.muted} />
                  {item.label}
                </span>
                {item.badge ? (
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 800,
                      padding: "2px 7px",
                      borderRadius: 999,
                      background: item.id === "reports" ? DARK.dangerSoft : DARK.hover,
                      color: item.id === "reports" ? DARK.danger : DARK.soft,
                    }}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div style={{ marginTop: "auto", display: "grid", gap: 10 }}>
          <Link href="/webmail" style={btnStyle("primary", { justifyContent: "center" })}>
            <Mail size={14} /> Abrir Webmail
          </Link>
          <Link href="/" style={btnStyle("default", { justifyContent: "center" })}>
            <ArrowLeft size={14} /> Voltar ao app
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main
        style={{
          overflowY: "auto",
          padding: "26px 32px 64px",
          background: `radial-gradient(circle at top right, rgba(29,123,255,0.09), transparent 40%), ${DARK.main}`,
        }}
      >
        <div style={{ maxWidth: 1080, margin: "0 auto", display: "grid", gap: 20 }}>
          {/* Header */}
          <header
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div>
              <h1 style={{ margin: 0, fontSize: 24, fontWeight: 900, letterSpacing: -0.4 }}>
                {tab === "overview" && "Visão Geral"}
                {tab === "reports" && "Moderação"}
                {tab === "users" && "Usuários da Plataforma"}
                {tab === "payments" && "Pagamentos Gaio Plus"}
                {tab === "webmail" && "Webmail @gaio.app"}
              </h1>
              <p style={{ margin: "3px 0 0", fontSize: 13, color: DARK.muted }}>
                {tab === "overview" && "Acompanhamento de usuários, receita Plus e segurança."}
                {tab === "reports" && "Fila interna de denúncias (Trust & Safety)."}
                {tab === "users" && "Gerencie contas, plano Plus, administradores e status."}
                {tab === "payments" && "Controle de cobranças, Pix, cartões e assinaturas Plus."}
                {tab === "webmail" && "Acesso às caixas de e-mail oficiais do domínio gaio.app."}
              </p>
            </div>

            <button onClick={refreshAll} style={btnStyle()}>
              <RefreshCw size={13} /> Atualizar
            </button>
          </header>

          {error && (
            <div
              style={{
                padding: "12px 14px",
                borderRadius: 12,
                background: DARK.dangerSoft,
                border: `1px solid ${DARK.danger}55`,
                color: "#ffb4b4",
                fontSize: 13,
              }}
            >
              {error}
            </div>
          )}

          {notice && (
            <div
              style={{
                padding: "12px 14px",
                borderRadius: 12,
                background: DARK.greenSoft,
                border: `1px solid ${DARK.green}55`,
                color: "#9ef6c7",
                fontSize: 13,
              }}
            >
              {notice}
            </div>
          )}

          {/* OVERVIEW */}
          {tab === "overview" && (
            <div style={{ display: "grid", gap: 18 }}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                  gap: 14,
                }}
              >
                {[
                  {
                    label: "Usuários cadastrados",
                    value: stats.totalUsers,
                    sub: `${stats.plusUsers} com Gaio Plus`,
                    color: DARK.blue,
                  },
                  {
                    label: "MRR estimado (Plus)",
                    value: brl(stats.estimatedMrr),
                    sub: "Baseado em R$ 14,90/mês",
                    color: DARK.green,
                  },
                  {
                    label: "Receita registrada",
                    value: brl(stats.paidTotal),
                    sub: `${stats.pendingPayments} pagamento(s) pendente(s)`,
                    color: DARK.yellow,
                  },
                  {
                    label: "Denúncias abertas",
                    value: stats.openReports,
                    sub: `${reports.length} no total`,
                    color: stats.openReports > 0 ? DARK.danger : DARK.green,
                  },
                ].map((kpi) => (
                  <div key={kpi.label} style={cardStyle({ display: "grid", gap: 6 })}>
                    <span style={{ fontSize: 12, color: DARK.muted, fontWeight: 600 }}>
                      {kpi.label}
                    </span>
                    <strong style={{ fontSize: 26, fontWeight: 900, color: kpi.color }}>
                      {kpi.value}
                    </strong>
                    <span style={{ fontSize: 11, color: DARK.soft }}>{kpi.sub}</span>
                  </div>
                ))}
              </div>

              <div
                style={cardStyle({
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 20,
                  background: `linear-gradient(120deg, rgba(29,123,255,0.14), rgba(0,210,106,0.06)), ${DARK.elevated}`,
                })}
              >
                <div style={{ display: "grid", gap: 8, maxWidth: 520 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, color: DARK.blue, fontSize: 12, fontWeight: 800 }}>
                    <Sparkles size={14} /> Identidade visual atualizada
                  </div>
                  <h2 style={{ margin: 0, fontSize: 19, fontWeight: 900 }}>
                    Tudo pronto para gerenciar o Gaio em modo escuro
                  </h2>
                  <p style={{ margin: 0, fontSize: 13, color: DARK.soft, lineHeight: 1.55 }}>
                    Acompanhe usuários, conceda ou revogue o Gaio Plus, modere denúncias e acesse o
                    novo Webmail <strong>@gaio.app</strong>.
                  </p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
                    <button onClick={() => setTab("users")} style={btnStyle("primary")}>
                      <Users size={13} /> Gerenciar usuários
                    </button>
                    <button onClick={() => setTab("payments")} style={btnStyle()}>
                      <CreditCard size={13} /> Ver pagamentos
                    </button>
                    <Link href="/webmail" style={btnStyle()}>
                      <Mail size={13} /> Abrir Webmail
                    </Link>
                  </div>
                </div>
                <div style={{ transform: "scale(0.85)", transformOrigin: "right center" }}>
                  <Mascots hero />
                </div>
              </div>
            </div>
          )}

          {/* REPORTS */}
          {tab === "reports" && (
            <div style={{ display: "grid", gap: 16 }}>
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
                    onClick={() => setReportFilter(f.id)}
                    style={btnStyle(reportFilter === f.id ? "primary" : "default")}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {loading ? (
                <div style={{ color: DARK.muted, fontSize: 13 }}>Carregando denúncias...</div>
              ) : filteredReports.length === 0 ? (
                <div
                  style={cardStyle({
                    padding: 36,
                    textAlign: "center",
                    display: "grid",
                    justifyItems: "center",
                    gap: 12,
                    borderStyle: "dashed",
                  })}
                >
                  <HomeMascot />
                  <div style={{ fontSize: 14, color: DARK.soft, fontWeight: 700 }}>
                    Nenhuma denúncia nesta fila.
                  </div>
                  <div style={{ fontSize: 12, color: DARK.muted }}>
                    A comunidade está tranquila por aqui!
                  </div>
                </div>
              ) : (
                <div style={{ display: "grid", gap: 12 }}>
                  {filteredReports.map((r) => {
                    const meta = REPORT_META[r.status] || REPORT_META.open;
                    return (
                      <article key={r.id} style={cardStyle({ display: "grid", gap: 10 })}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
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
                          <span style={{ fontSize: 12, color: DARK.muted }}>
                            {new Date(r.created_at).toLocaleString("pt-BR")}
                          </span>
                        </div>

                        <div style={{ fontSize: 12, color: DARK.soft }}>
                          <strong>Alvo:</strong> {r.target_type} ({r.target_id})
                        </div>

                        {r.details && (
                          <div
                            style={{
                              padding: "10px 12px",
                              borderRadius: 10,
                              background: DARK.input,
                              border: `1px solid ${DARK.border}`,
                              fontSize: 13,
                              color: DARK.text,
                            }}
                          >
                            {r.details}
                          </div>
                        )}

                        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                          <button style={btnStyle()} onClick={() => handleReportStatus(r.id, "reviewing")}>
                            <Eye size={13} /> Em análise
                          </button>
                          <button style={btnStyle("success")} onClick={() => handleReportStatus(r.id, "resolved")}>
                            <Check size={13} /> Resolver
                          </button>
                          <button style={btnStyle()} onClick={() => handleReportStatus(r.id, "dismissed")}>
                            <Archive size={13} /> Arquivar
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* USERS */}
          {tab === "users" && (
            <div style={{ display: "grid", gap: 16 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  background: DARK.input,
                  border: `1px solid ${DARK.border}`,
                  borderRadius: 12,
                  padding: "9px 12px",
                  maxWidth: 420,
                }}
              >
                <Search size={15} color={DARK.muted} />
                <input
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                  placeholder="Buscar por nome, @username ou ID..."
                  style={{
                    background: "transparent",
                    border: "none",
                    outline: "none",
                    width: "100%",
                    color: DARK.text,
                    fontSize: 13,
                  }}
                />
              </div>

              {loading ? (
                <div style={{ color: DARK.muted, fontSize: 13 }}>Carregando usuários...</div>
              ) : filteredUsers.length === 0 ? (
                <div style={cardStyle({ textAlign: "center", color: DARK.muted, padding: 30 })}>
                  Nenhum usuário encontrado.
                </div>
              ) : (
                <div style={{ display: "grid", gap: 10 }}>
                  {filteredUsers.map((u) => {
                    const isPlus = u.plan === "plus";
                    const isSuspended = u.account_status === "suspended" || u.account_status === "banned";
                    return (
                      <div
                        key={u.id}
                        style={cardStyle({
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          flexWrap: "wrap",
                          gap: 14,
                          padding: "14px 16px",
                        })}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                          <div
                            style={{
                              width: 40,
                              height: 40,
                              borderRadius: 12,
                              background: u.avatar_color || DARK.blue,
                              display: "grid",
                              placeItems: "center",
                              fontWeight: 900,
                              fontSize: 15,
                              color: "#fff",
                            }}
                          >
                            {(u.display_name || u.username || "G").slice(0, 1).toUpperCase()}
                          </div>
                          <div>
                            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                              <strong style={{ fontSize: 14 }}>
                                {u.display_name || u.username || "Usuário"}
                              </strong>
                              {u.username && (
                                <span style={{ fontSize: 12, color: DARK.muted }}>@{u.username}</span>
                              )}
                              {isPlus && (
                                <span
                                  style={{
                                    fontSize: 10,
                                    fontWeight: 800,
                                    padding: "2px 7px",
                                    borderRadius: 999,
                                    background: DARK.yellowSoft,
                                    color: DARK.yellow,
                                  }}
                                >
                                  PLUS
                                </span>
                              )}
                              {u.is_platform_admin && (
                                <span
                                  style={{
                                    fontSize: 10,
                                    fontWeight: 800,
                                    padding: "2px 7px",
                                    borderRadius: 999,
                                    background: DARK.blueSoft,
                                    color: DARK.blue,
                                  }}
                                >
                                  ADMIN
                                </span>
                              )}
                              {isSuspended && (
                                <span
                                  style={{
                                    fontSize: 10,
                                    fontWeight: 800,
                                    padding: "2px 7px",
                                    borderRadius: 999,
                                    background: DARK.dangerSoft,
                                    color: DARK.danger,
                                  }}
                                >
                                  SUSPENSO
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: 11, color: DARK.muted, marginTop: 2 }}>
                              Criado em{" "}
                              {u.created_at ? new Date(u.created_at).toLocaleDateString("pt-BR") : "—"}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                          <button
                            style={btnStyle(isPlus ? "success" : "default")}
                            onClick={() =>
                              handleUserPatch(
                                u.id,
                                {
                                  plan: isPlus ? "free" : "plus",
                                  plus_since: isPlus ? null : new Date().toISOString(),
                                },
                                isPlus ? "Gaio Plus removido." : "Gaio Plus ativado!"
                              )
                            }
                          >
                            <Crown size={13} /> {isPlus ? "Remover Plus" : "Ativar Plus"}
                          </button>

                          <button
                            style={btnStyle()}
                            onClick={() =>
                              handleUserPatch(
                                u.id,
                                { is_platform_admin: !u.is_platform_admin },
                                u.is_platform_admin ? "Admin removido." : "Promovido a admin!"
                              )
                            }
                          >
                            <Shield size={13} /> {u.is_platform_admin ? "Remover admin" : "Tornar admin"}
                          </button>

                          <button
                            style={btnStyle(isSuspended ? "success" : "danger")}
                            onClick={() =>
                              handleUserPatch(
                                u.id,
                                { account_status: isSuspended ? "active" : "suspended" },
                                isSuspended ? "Conta reativada." : "Conta suspensa."
                              )
                            }
                          >
                            {isSuspended ? <UserCheck size={13} /> : <Ban size={13} />}
                            {isSuspended ? "Reativar" : "Suspender"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* PAYMENTS */}
          {tab === "payments" && (
            <div style={{ display: "grid", gap: 16 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 10,
                }}
              >
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {[
                    { id: "all", label: `Todos (${payments.length})` },
                    { id: "paid", label: "Pagos" },
                    { id: "pending", label: "Pendentes" },
                    { id: "failed", label: "Falhos" },
                    { id: "refunded", label: "Reembolsados" },
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setPaymentFilter(f.id)}
                      style={btnStyle(paymentFilter === f.id ? "primary" : "default")}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <button
                  style={btnStyle("primary")}
                  onClick={() => setShowPaymentForm((v) => !v)}
                >
                  <Plus size={14} /> Registrar pagamento
                </button>
              </div>

              {showPaymentForm && (
                <form
                  onSubmit={handleCreatePayment}
                  style={cardStyle({
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                    gap: 12,
                  })}
                >
                  <label style={{ display: "grid", gap: 4, fontSize: 12, color: DARK.soft }}>
                    Usuário
                    <select
                      value={newPayment.user_id}
                      onChange={(e) => setNewPayment((p) => ({ ...p, user_id: e.target.value }))}
                      style={{
                        background: DARK.input,
                        border: `1px solid ${DARK.border}`,
                        borderRadius: 10,
                        padding: "8px 10px",
                        color: DARK.text,
                      }}
                    >
                      <option value="">Selecionar usuário...</option>
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.display_name || u.username || u.id}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label style={{ display: "grid", gap: 4, fontSize: 12, color: DARK.soft }}>
                    Valor (R$)
                    <input
                      value={newPayment.amount_reais}
                      onChange={(e) => setNewPayment((p) => ({ ...p, amount_reais: e.target.value }))}
                      style={{
                        background: DARK.input,
                        border: `1px solid ${DARK.border}`,
                        borderRadius: 10,
                        padding: "8px 10px",
                        color: DARK.text,
                      }}
                    />
                  </label>

                  <label style={{ display: "grid", gap: 4, fontSize: 12, color: DARK.soft }}>
                    Método
                    <select
                      value={newPayment.provider}
                      onChange={(e) => setNewPayment((p) => ({ ...p, provider: e.target.value }))}
                      style={{
                        background: DARK.input,
                        border: `1px solid ${DARK.border}`,
                        borderRadius: 10,
                        padding: "8px 10px",
                        color: DARK.text,
                      }}
                    >
                      <option value="pix">Pix</option>
                      <option value="cartao">Cartão</option>
                      <option value="stripe">Stripe</option>
                      <option value="manual">Manual</option>
                    </select>
                  </label>

                  <label style={{ display: "grid", gap: 4, fontSize: 12, color: DARK.soft }}>
                    Status
                    <select
                      value={newPayment.status}
                      onChange={(e) => setNewPayment((p) => ({ ...p, status: e.target.value }))}
                      style={{
                        background: DARK.input,
                        border: `1px solid ${DARK.border}`,
                        borderRadius: 10,
                        padding: "8px 10px",
                        color: DARK.text,
                      }}
                    >
                      <option value="paid">Pago</option>
                      <option value="pending">Pendente</option>
                      <option value="failed">Falhou</option>
                      <option value="refunded">Reembolsado</option>
                    </select>
                  </label>

                  <label style={{ display: "grid", gap: 4, fontSize: 12, color: DARK.soft }}>
                    Observações
                    <input
                      value={newPayment.notes}
                      onChange={(e) => setNewPayment((p) => ({ ...p, notes: e.target.value }))}
                      placeholder="Ex.: Pix mensal"
                      style={{
                        background: DARK.input,
                        border: `1px solid ${DARK.border}`,
                        borderRadius: 10,
                        padding: "8px 10px",
                        color: DARK.text,
                      }}
                    />
                  </label>

                  <div style={{ display: "flex", alignItems: "end", gap: 8 }}>
                    <button type="submit" style={btnStyle("primary")}>
                      Salvar
                    </button>
                    <button
                      type="button"
                      style={btnStyle()}
                      onClick={() => setShowPaymentForm(false)}
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              )}

              {filteredPayments.length === 0 ? (
                <div
                  style={cardStyle({
                    padding: 34,
                    textAlign: "center",
                    borderStyle: "dashed",
                    display: "grid",
                    gap: 8,
                  })}
                >
                  <strong style={{ fontSize: 14 }}>Nenhum pagamento registrado ainda.</strong>
                  <span style={{ fontSize: 12, color: DARK.muted }}>
                    Execute <code>supabase/migration_v7_admin_payments_webmail.sql</code> no Supabase
                    e registre cobranças do Gaio Plus por aqui.
                  </span>
                </div>
              ) : (
                <div style={{ display: "grid", gap: 10 }}>
                  {filteredPayments.map((p) => {
                    const meta = PAYMENT_META[p.status] || PAYMENT_META.pending;
                    const u = p.user_id ? userMap[p.user_id] : null;
                    return (
                      <div
                        key={p.id}
                        style={cardStyle({
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          flexWrap: "wrap",
                          gap: 12,
                          padding: "14px 16px",
                        })}
                      >
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <strong style={{ fontSize: 15 }}>{brl(p.amount_cents)}</strong>
                            <span
                              style={{
                                fontSize: 10,
                                fontWeight: 800,
                                padding: "2px 8px",
                                borderRadius: 999,
                                background: `${meta.color}22`,
                                color: meta.color,
                                textTransform: "uppercase",
                              }}
                            >
                              {meta.label}
                            </span>
                            <span style={{ fontSize: 11, color: DARK.muted, textTransform: "uppercase" }}>
                              {p.provider}
                            </span>
                          </div>
                          <div style={{ fontSize: 12, color: DARK.soft, marginTop: 3 }}>
                            {u ? u.display_name || u.username : "Sem usuário vinculado"}
                            {p.notes ? ` • ${p.notes}` : ""}
                          </div>
                          <div style={{ fontSize: 11, color: DARK.muted, marginTop: 2 }}>
                            {new Date(p.created_at).toLocaleString("pt-BR")}
                          </div>
                        </div>

                        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                          {p.status !== "paid" && (
                            <button
                              style={btnStyle("success")}
                              onClick={() => handlePaymentStatus(p.id, "paid")}
                            >
                              <Check size={13} /> Marcar pago
                            </button>
                          )}
                          {p.status === "paid" && (
                            <button
                              style={btnStyle()}
                              onClick={() => handlePaymentStatus(p.id, "refunded")}
                            >
                              Reembolsar
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* WEBMAIL PREVIEW */}
          {tab === "webmail" && (
            <div style={cardStyle({ display: "grid", gap: 16, padding: 24 })}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <div style={{ width: 42, height: 42, display: "flex", alignItems: "center", justifyContent: "center", transform: "scale(0.72)" }}>
                    <HomeMascot />
                  </div>
                  <div>
                    <h2 style={{ margin: 0, fontSize: 18, fontWeight: 900 }}>
                      Webmail oficial @gaio.app
                    </h2>
                    <p style={{ margin: "3px 0 0", fontSize: 13, color: DARK.muted }}>
                      Crie e gerencie qualquer caixa de e-mail personalizada no domínio gaio.app
                    </p>
                  </div>
                </div>
                <Link href="/webmail" style={btnStyle("primary")}>
                  Abrir Webmail completo <ExternalLink size={13} />
                </Link>
              </div>

              <form onSubmit={handleAddMailbox} style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    background: DARK.input,
                    border: `1px solid ${DARK.border}`,
                    borderRadius: 10,
                    padding: "0 12px",
                    flex: 1,
                    minWidth: 240,
                  }}
                >
                  <input
                    value={newMailboxPrefix}
                    onChange={(e) => setNewMailboxPrefix(e.target.value)}
                    placeholder="ex.: paulo, parcerias, juridico"
                    style={{
                      flex: 1,
                      background: "transparent",
                      border: "none",
                      outline: "none",
                      color: DARK.text,
                      padding: "10px 0",
                      fontSize: 13,
                    }}
                  />
                  <span style={{ fontSize: 13, color: DARK.muted, fontWeight: 700 }}>@gaio.app</span>
                </div>
                <button type="submit" style={btnStyle("primary")}>
                  <Plus size={14} /> Criar e-mail
                </button>
              </form>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {customMailboxes.map((addr) => (
                  <div
                    key={addr}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                      padding: "6px 12px",
                      borderRadius: 999,
                      background: DARK.input,
                      border: `1px solid ${DARK.border}`,
                      fontSize: 12,
                      fontWeight: 700,
                      color: DARK.text,
                    }}
                  >
                    <Mail size={13} color={DARK.blue} />
                    {addr}
                    {customMailboxes.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveMailbox(addr)}
                        title="Remover caixa"
                        style={{
                          background: "transparent",
                          border: "none",
                          color: DARK.muted,
                          cursor: "pointer",
                          fontSize: 14,
                          lineHeight: 1,
                          padding: 0,
                        }}
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
