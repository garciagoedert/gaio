"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  User,
  Sparkles,
  Link2,
  ShoppingBag,
  Crown,
  ArrowLeft,
  Copy,
  Check,
  Gift,
  Shield,
  Save,
  TrendingUp,
} from "lucide-react";
import {
  ensureReferralCode,
  loadXpLedger,
  loadMyReferrals,
  loadShopItems,
  loadMyRedemptions,
  redeemShopItem,
} from "../../lib/gaioApi";
import { supabase } from "../../lib/supabase";
import Mascots, { HomeMascot } from "../../components/Mascots";

const DARK = {
  rail: "#090e12",
  sidebar: "#10171d",
  main: "#141c24",
  elevated: "#1b242e",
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

function cardStyle(extra = {}) {
  return {
    background: DARK.elevated,
    border: `1px solid ${DARK.border}`,
    borderRadius: 16,
    padding: 20,
    ...extra,
  };
}

function btnStyle(variant = "default", extra = {}) {
  const base = {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    padding: "9px 14px",
    borderRadius: 999,
    border: `1px solid ${DARK.border}`,
    background: DARK.input,
    color: DARK.text,
    fontSize: 12,
    fontWeight: 700,
    cursor: "pointer",
    textDecoration: "none",
  };
  if (variant === "primary") {
    return { ...base, background: DARK.blue, borderColor: DARK.blue, color: "#fff", ...extra };
  }
  if (variant === "success") {
    return { ...base, background: DARK.greenSoft, borderColor: `${DARK.green}55`, color: DARK.green, ...extra };
  }
  return { ...base, ...extra };
}

export default function PerfilPage() {
  const [authState, setAuthState] = useState("checking"); // "checking" | "ready" | "guest"
  const [tab, setTab] = useState("xp"); // "profile" | "xp" | "invites" | "shop" | "account"
  const [userId, setUserId] = useState(null);
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ display_name: "", username: "", status: "" });
  const [xpBalance, setXpBalance] = useState(0);
  const [referralCode, setReferralCode] = useState("");
  const [ledger, setLedger] = useState([]);
  const [referrals, setReferrals] = useState([]);
  const [shopItems, setShopItems] = useState([]);
  const [redemptions, setRedemptions] = useState([]);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const { data: userData } = await supabase.auth.getUser();
        const user = userData?.user;
        if (!user) {
          if (active) setAuthState("guest");
          return;
        }
        const { data: prof } = await supabase
          .from("profiles")
          .select("id, display_name, username, status, plan, is_platform_admin, created_at")
          .eq("id", user.id)
          .single();

        if (!active) return;
        setUserId(user.id);
        setProfile(prof || { id: user.id, display_name: user.email?.split("@")[0] || "Usuário" });
        setForm({
          display_name: prof?.display_name || "",
          username: prof?.username || "",
          status: prof?.status || "",
        });

        const [refInfo, xpList, refList, items, redList] = await Promise.all([
          ensureReferralCode(user.id, prof?.username || "gaio"),
          loadXpLedger(user.id),
          loadMyReferrals(user.id),
          loadShopItems(),
          loadMyRedemptions(user.id),
        ]);

        if (!active) return;
        setReferralCode(refInfo?.referral_code || `${(prof?.username || "gaio").slice(0, 8)}-${user.id.slice(0, 4)}`);
        setXpBalance(refInfo?.xp_balance || 0);
        setLedger(xpList);
        setReferrals(refList);
        setShopItems(items);
        setRedemptions(redList);
        setAuthState("ready");
      } catch (err) {
        if (active) {
          setError(err?.message || "Erro ao carregar perfil.");
          setAuthState("guest");
        }
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const inviteUrl = useMemo(() => {
    if (!referralCode) return "https://gaio.app";
    return `https://gaio.app/?ref=${encodeURIComponent(referralCode)}`;
  }, [referralCode]);

  const level = Math.floor(xpBalance / 500) + 1;
  const levelProgress = Math.min(100, Math.round(((xpBalance % 500) / 500) * 100));

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Não foi possível copiar o link.");
    }
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    if (!userId) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const { error: uErr } = await supabase
        .from("profiles")
        .update({
          display_name: form.display_name.trim(),
          username: form.username.trim().toLowerCase(),
          status: form.status.trim(),
        })
        .eq("id", userId);
      if (uErr) throw uErr;
      setProfile((p) => ({ ...p, ...form }));
      setNotice("Perfil atualizado com sucesso!");
    } catch (err) {
      setError(err?.message || "Erro ao salvar perfil.");
    } finally {
      setSaving(false);
    }
  }

  async function handleRedeem(item) {
    setError("");
    setNotice("");
    try {
      const nextXp = await redeemShopItem({ userId, item, currentXp: xpBalance });
      setXpBalance(nextXp);
      setNotice(`Item "${item.title}" resgatado com sucesso!`);
      const [xpList, redList] = await Promise.all([loadXpLedger(userId), loadMyRedemptions(userId)]);
      setLedger(xpList);
      setRedemptions(redList);
    } catch (err) {
      setError(
        err?.message ||
          "Não foi possível resgatar agora. Execute supabase/migration_v8_xp_referrals_shop.sql no Supabase."
      );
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
        }}
      >
        <div style={{ display: "grid", justifyItems: "center", gap: 12 }}>
          <HomeMascot />
          <span style={{ fontSize: 13 }}>Carregando seu perfil...</span>
        </div>
      </div>
    );
  }

  if (authState === "guest") {
    return (
      <div
        data-theme="dark"
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: DARK.rail,
          color: DARK.text,
          padding: 24,
        }}
      >
        <div style={cardStyle({ maxWidth: 420, width: "100%", textAlign: "center", display: "grid", gap: 14, justifyItems: "center" })}>
          <HomeMascot />
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 900 }}>Entre na sua conta</h1>
          <p style={{ margin: 0, fontSize: 13, color: DARK.muted }}>
            Faça login no Gaio para ver seu XP, links de convite e a lojinha de recompensas.
          </p>
          <Link href="/" style={btnStyle("primary")}>
            <ArrowLeft size={14} /> Voltar ao app
          </Link>
        </div>
      </div>
    );
  }

  const navItems = [
    { id: "xp", label: "XP & Conquistas", icon: Sparkles },
    { id: "invites", label: "Meus Convites", icon: Link2 },
    { id: "shop", label: "Lojinha de XP", icon: ShoppingBag },
    { id: "profile", label: "Perfil & Aparência", icon: User },
    { id: "account", label: "Conta & Gaio Plus", icon: Crown },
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
          gap: 16,
          overflowY: "auto",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "2px 6px 6px" }}>
          <div style={{ width: 38, height: 38, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", transform: "scale(0.68)" }}>
            <HomeMascot />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 900, fontSize: 15, lineHeight: 1.2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {profile?.display_name || profile?.username || "Meu Perfil"}
            </div>
            <div style={{ fontSize: 11, color: DARK.yellow, fontWeight: 800 }}>
              Nível {level} • {xpBalance} XP
            </div>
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
                <Icon size={16} color={active ? DARK.blue : DARK.muted} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div style={{ marginTop: "auto", display: "grid", gap: 8 }}>
          {profile?.is_platform_admin && (
            <Link href="/admin" style={btnStyle("default", { justifyContent: "center" })}>
              <Shield size={14} /> Painel Admin
            </Link>
          )}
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
        <div style={{ maxWidth: 980, margin: "0 auto", display: "grid", gap: 20 }}>
          {error && (
            <div style={{ padding: "12px 14px", borderRadius: 12, background: DARK.dangerSoft, border: `1px solid ${DARK.danger}55`, color: "#ffb4b4", fontSize: 13 }}>
              {error}
            </div>
          )}
          {notice && (
            <div style={{ padding: "12px 14px", borderRadius: 12, background: DARK.greenSoft, border: `1px solid ${DARK.green}55`, color: "#9ef6c7", fontSize: 13 }}>
              {notice}
            </div>
          )}

          {/* XP & CONQUISTAS */}
          {tab === "xp" && (
            <div style={{ display: "grid", gap: 18 }}>
              <div
                style={cardStyle({
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 20,
                  background: `linear-gradient(120deg, rgba(255,214,10,0.12), rgba(29,123,255,0.10)), ${DARK.elevated}`,
                })}
              >
                <div style={{ display: "grid", gap: 8, maxWidth: 520 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, color: DARK.yellow, fontSize: 12, fontWeight: 800 }}>
                    <TrendingUp size={14} /> Nível {level} no Gaio
                  </div>
                  <h1 style={{ margin: 0, fontSize: 30, fontWeight: 900 }}>{xpBalance} XP</h1>
                  <p style={{ margin: 0, fontSize: 13, color: DARK.soft }}>
                    Ganhe <strong>+100 XP</strong> por amigo que se cadastrar pelo seu link de convite e troque na Lojinha.
                  </p>
                  <div style={{ width: "100%", maxWidth: 340, height: 8, borderRadius: 999, background: DARK.input, overflow: "hidden", marginTop: 4 }}>
                    <div style={{ width: `${levelProgress}%`, height: "100%", background: `linear-gradient(90deg, ${DARK.blue}, ${DARK.green})`, borderRadius: 999 }} />
                  </div>
                  <span style={{ fontSize: 11, color: DARK.muted }}>
                    {500 - (xpBalance % 500)} XP para o Nível {level + 1}
                  </span>
                </div>
                <div style={{ transform: "scale(0.85)", transformOrigin: "right center" }}>
                  <Mascots hero />
                </div>
              </div>

              <div style={cardStyle({ display: "grid", gap: 12 })}>
                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>Extrato de XP</h2>
                {ledger.length === 0 ? (
                  <div style={{ fontSize: 13, color: DARK.muted }}>
                    Nenhuma movimentação de XP ainda. Compartilhe seu link de convite para começar!
                  </div>
                ) : (
                  <div style={{ display: "grid", gap: 8 }}>
                    {ledger.map((entry) => (
                      <div
                        key={entry.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "10px 12px",
                          borderRadius: 10,
                          background: DARK.input,
                          border: `1px solid ${DARK.border}`,
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700 }}>{entry.reason}</div>
                          <div style={{ fontSize: 11, color: DARK.muted }}>
                            {new Date(entry.created_at).toLocaleString("pt-BR")}
                          </div>
                        </div>
                        <strong style={{ fontSize: 14, color: entry.amount >= 0 ? DARK.green : DARK.danger }}>
                          {entry.amount >= 0 ? `+${entry.amount}` : entry.amount} XP
                        </strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* CONVITES */}
          {tab === "invites" && (
            <div style={{ display: "grid", gap: 18 }}>
              <div style={cardStyle({ display: "grid", gap: 12 })}>
                <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>Seu link de convite</h1>
                <p style={{ margin: 0, fontSize: 13, color: DARK.soft }}>
                  Envie para seus amigos. Quando eles confirmarem a conta, você ganha <strong>+100 XP</strong> e eles ganham <strong>+50 XP</strong> de boas-vindas!
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
                  <input
                    readOnly
                    value={inviteUrl}
                    style={{
                      flex: 1,
                      minWidth: 240,
                      background: DARK.input,
                      border: `1px solid ${DARK.border}`,
                      borderRadius: 10,
                      padding: "10px 12px",
                      color: DARK.text,
                      fontSize: 13,
                    }}
                  />
                  <button style={btnStyle(copied ? "success" : "primary")} onClick={handleCopy}>
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    {copied ? "Copiado!" : "Copiar link"}
                  </button>
                </div>
              </div>

              <div style={cardStyle({ display: "grid", gap: 12 })}>
                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>
                  Amigos convidados ({referrals.length})
                </h2>
                {referrals.length === 0 ? (
                  <div style={{ fontSize: 13, color: DARK.muted }}>
                    Nenhum convite registrado ainda. Copie seu link acima e compartilhe!
                  </div>
                ) : (
                  <div style={{ display: "grid", gap: 8 }}>
                    {referrals.map((r) => (
                      <div
                        key={r.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "10px 12px",
                          borderRadius: 10,
                          background: DARK.input,
                          border: `1px solid ${DARK.border}`,
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700 }}>Código: {r.code}</div>
                          <div style={{ fontSize: 11, color: DARK.muted }}>
                            {new Date(r.created_at).toLocaleDateString("pt-BR")}
                          </div>
                        </div>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 800,
                            padding: "3px 9px",
                            borderRadius: 999,
                            background: r.status === "confirmed" ? DARK.greenSoft : DARK.yellowSoft,
                            color: r.status === "confirmed" ? DARK.green : DARK.yellow,
                          }}
                        >
                          {r.status === "confirmed" ? `+${r.xp_awarded || 100} XP` : "Pendente"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* LOJINHA */}
          {tab === "shop" && (
            <div style={{ display: "grid", gap: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                <div>
                  <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>Lojinha de XP</h1>
                  <p style={{ margin: "3px 0 0", fontSize: 13, color: DARK.muted }}>
                    Troque seu XP acumulado por benefícios exclusivos e brindes.
                  </p>
                </div>
                <div style={{ padding: "8px 14px", borderRadius: 999, background: DARK.yellowSoft, color: DARK.yellow, fontWeight: 900, fontSize: 13 }}>
                  Saldo: {xpBalance} XP
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 14 }}>
                {shopItems.map((item) => {
                  const canAfford = xpBalance >= item.cost_xp;
                  return (
                    <div key={item.id} style={cardStyle({ display: "grid", gap: 10 })}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <Gift size={20} color={DARK.blue} />
                        {item.badge_label && (
                          <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 999, background: DARK.blueSoft, color: DARK.blue }}>
                            {item.badge_label}
                          </span>
                        )}
                      </div>
                      <strong style={{ fontSize: 15 }}>{item.title}</strong>
                      <p style={{ margin: 0, fontSize: 12, color: DARK.soft, lineHeight: 1.5 }}>
                        {item.description}
                      </p>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 4 }}>
                        <strong style={{ fontSize: 14, color: DARK.yellow }}>{item.cost_xp} XP</strong>
                        <button
                          disabled={!canAfford}
                          onClick={() => handleRedeem(item)}
                          style={btnStyle(canAfford ? "primary" : "default", {
                            opacity: canAfford ? 1 : 0.45,
                            cursor: canAfford ? "pointer" : "not-allowed",
                          })}
                        >
                          Resgatar
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {redemptions.length > 0 && (
                <div style={cardStyle({ display: "grid", gap: 10 })}>
                  <h2 style={{ margin: 0, fontSize: 15, fontWeight: 900 }}>Meus resgates</h2>
                  {redemptions.map((r) => (
                    <div key={r.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: DARK.soft }}>
                      <span>{new Date(r.created_at).toLocaleDateString("pt-BR")}</span>
                      <strong>-{r.cost_xp} XP • {r.status}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PERFIL */}
          {tab === "profile" && (
            <form onSubmit={handleSaveProfile} style={cardStyle({ display: "grid", gap: 14, maxWidth: 560 })}>
              <h1 style={{ margin: 0, fontSize: 20, fontWeight: 900 }}>Perfil &amp; Aparência</h1>
              <label style={{ display: "grid", gap: 6, fontSize: 12, color: DARK.soft }}>
                Nome de exibição
                <input
                  value={form.display_name}
                  onChange={(e) => setForm((f) => ({ ...f, display_name: e.target.value }))}
                  style={{ background: DARK.input, border: `1px solid ${DARK.border}`, borderRadius: 10, padding: "10px 12px", color: DARK.text }}
                />
              </label>
              <label style={{ display: "grid", gap: 6, fontSize: 12, color: DARK.soft }}>
                @username
                <input
                  value={form.username}
                  onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
                  style={{ background: DARK.input, border: `1px solid ${DARK.border}`, borderRadius: 10, padding: "10px 12px", color: DARK.text }}
                />
              </label>
              <label style={{ display: "grid", gap: 6, fontSize: 12, color: DARK.soft }}>
                Status personalizado
                <input
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                  placeholder="ex.: Online no Gaio"
                  style={{ background: DARK.input, border: `1px solid ${DARK.border}`, borderRadius: 10, padding: "10px 12px", color: DARK.text }}
                />
              </label>
              <button type="submit" disabled={saving} style={btnStyle("primary", { width: "fit-content" })}>
                <Save size={14} /> {saving ? "Salvando..." : "Salvar perfil"}
              </button>
            </form>
          )}

          {/* CONTA */}
          {tab === "account" && (
            <div style={cardStyle({ display: "grid", gap: 12, maxWidth: 560 })}>
              <h1 style={{ margin: 0, fontSize: 20, fontWeight: 900 }}>Conta &amp; Gaio Plus</h1>
              <div style={{ fontSize: 13, color: DARK.soft }}>
                Plano atual:{" "}
                <strong style={{ color: profile?.plan === "plus" ? DARK.yellow : DARK.text }}>
                  {profile?.plan === "plus" ? "Gaio Plus" : "Gratuito"}
                </strong>
              </div>
              <div style={{ fontSize: 12, color: DARK.muted }}>
                ID da conta: <code>{userId}</code>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
