"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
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
} from "../lib/gaioApi";
import { supabase } from "../lib/supabase";
import Mascots from "./Mascots";

const cardStyle = (extra = {}) => ({
  background: "var(--bg-elevated)",
  border: "1px solid var(--border)",
  borderRadius: 16,
  padding: 20,
  ...extra,
});

export default function ProfileView({ user, section = "xp", onOpenOldModal }) {
  const [form, setForm] = useState({
    display_name: user?.name || "",
    username: (user?.tag || "").replace(/^@/, ""),
    status: user?.customStatus || "",
  });
  const [xpBalance, setXpBalance] = useState(0);
  const [referralCode, setReferralCode] = useState("");
  const [ledger, setLedger] = useState([]);
  const [referrals, setReferrals] = useState([]);
  const [shopItems, setShopItems] = useState([]);
  const [redemptions, setRedemptions] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [plan, setPlan] = useState("free");
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user?.id) return;
      try {
        const [{ data: prof }, refInfo, xpList, refList, items, redList] = await Promise.all([
          supabase
            .from("profiles")
            .select("display_name, username, status, plan, is_platform_admin")
            .eq("id", user.id)
            .single(),
          ensureReferralCode(user.id, (user.tag || "gaio").replace(/^@/, "")),
          loadXpLedger(user.id),
          loadMyReferrals(user.id),
          loadShopItems(),
          loadMyRedemptions(user.id),
        ]);
        if (!active) return;
        if (prof) {
          setForm({
            display_name: prof.display_name || user.name || "",
            username: prof.username || "",
            status: prof.status || "",
          });
          setIsAdmin(Boolean(prof.is_platform_admin));
          setPlan(prof.plan || "free");
        }
        setReferralCode(
          refInfo?.referral_code ||
            `${(user.tag || "gaio").replace(/[^a-z0-9]/gi, "").slice(0, 8)}-${user.id.slice(0, 4)}`
        );
        setXpBalance(refInfo?.xp_balance || 0);
        setLedger(xpList);
        setReferrals(refList);
        setShopItems(items);
        setRedemptions(redList);
      } catch (err) {
        if (active) setError(err?.message || "Erro ao carregar dados do perfil.");
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user?.id]);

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
    if (!user?.id) return;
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
        .eq("id", user.id);
      if (uErr) throw uErr;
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
      const nextXp = await redeemShopItem({ userId: user.id, item, currentXp: xpBalance });
      setXpBalance(nextXp);
      setNotice(`Item "${item.title}" resgatado com sucesso!`);
      const [xpList, redList] = await Promise.all([
        loadXpLedger(user.id),
        loadMyRedemptions(user.id),
      ]);
      setLedger(xpList);
      setRedemptions(redList);
    } catch (err) {
      setError(err?.message || "Não foi possível resgatar este item agora.");
    }
  }

  return (
    <div style={{ flex: 1, overflowY: "auto", padding: "24px 28px 60px" }}>
      <div style={{ maxWidth: 960, margin: "0 auto", display: "grid", gap: 18 }}>
        {error && (
          <div style={{ padding: "10px 14px", borderRadius: 10, background: "rgba(242,72,72,0.16)", border: "1px solid rgba(242,72,72,0.35)", color: "#ffb4b4", fontSize: 13 }}>
            {error}
          </div>
        )}
        {notice && (
          <div style={{ padding: "10px 14px", borderRadius: 10, background: "rgba(0,210,106,0.14)", border: "1px solid rgba(0,210,106,0.35)", color: "#9ef6c7", fontSize: 13 }}>
            {notice}
          </div>
        )}

        {section === "xp" && (
          <div style={{ display: "grid", gap: 18 }}>
            <div
              style={cardStyle({
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 20,
                background: "linear-gradient(120deg, rgba(255,214,10,0.12), rgba(29,123,255,0.10)), var(--bg-elevated)",
              })}
            >
              <div style={{ display: "grid", gap: 8, maxWidth: 500 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#ffd60a", fontSize: 12, fontWeight: 800 }}>
                  <TrendingUp size={14} /> Nível {level} no Gaio
                </div>
                <h1 style={{ margin: 0, fontSize: 30, fontWeight: 900 }}>{xpBalance} XP</h1>
                <p style={{ margin: 0, fontSize: 13, color: "var(--text-soft)" }}>
                  Ganhe <strong>+100 XP</strong> por amigo que se cadastrar pelo seu link de convite e troque na Lojinha.
                </p>
                <div style={{ width: "100%", maxWidth: 320, height: 8, borderRadius: 999, background: "var(--bg-input)", overflow: "hidden", marginTop: 4 }}>
                  <div style={{ width: `${levelProgress}%`, height: "100%", background: "linear-gradient(90deg, #1d7bff, #00d26a)", borderRadius: 999 }} />
                </div>
                <span style={{ fontSize: 11, color: "var(--text-muted)" }}>
                  {500 - (xpBalance % 500)} XP para o Nível {level + 1}
                </span>
              </div>
              <div style={{ transform: "scale(0.82)", transformOrigin: "right center" }}>
                <Mascots hero />
              </div>
            </div>

            <div style={cardStyle({ display: "grid", gap: 12 })}>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>Extrato de XP</h2>
              {ledger.length === 0 ? (
                <div style={{ fontSize: 13, color: "var(--text-muted)" }}>
                  Nenhuma movimentação de XP ainda. Compartilhe seu link de convite para começar!
                </div>
              ) : (
                <div style={{ display: "grid", gap: 8 }}>
                  {ledger.map((entry) => (
                    <div key={entry.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", borderRadius: 10, background: "var(--bg-input)", border: "1px solid var(--border)" }}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700 }}>{entry.reason}</div>
                        <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
                          {new Date(entry.created_at).toLocaleString("pt-BR")}
                        </div>
                      </div>
                      <strong style={{ fontSize: 14, color: entry.amount >= 0 ? "#00d26a" : "#f24848" }}>
                        {entry.amount >= 0 ? `+${entry.amount}` : entry.amount} XP
                      </strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {section === "invites" && (
          <div style={{ display: "grid", gap: 18 }}>
            <div style={cardStyle({ display: "grid", gap: 12 })}>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>Seu link de convite</h1>
              <p style={{ margin: 0, fontSize: 13, color: "var(--text-soft)" }}>
                Envie para seus amigos. Quando eles confirmarem a conta, você ganha <strong>+100 XP</strong> e eles ganham <strong>+50 XP</strong> de boas-vindas!
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
                <input
                  readOnly
                  value={inviteUrl}
                  style={{ flex: 1, minWidth: 240, background: "var(--bg-input)", border: "1px solid var(--border)", borderRadius: 10, padding: "10px 12px", fontSize: 13 }}
                />
                <button className="pill-btn primary" onClick={handleCopy}>
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? "Copiado!" : "Copiar link"}
                </button>
              </div>
            </div>

            <div style={cardStyle({ display: "grid", gap: 12 })}>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>Amigos convidados ({referrals.length})</h2>
              {referrals.length === 0 ? (
                <div style={{ fontSize: 13, color: "var(--text-muted)" }}>
                  Nenhum convite registrado ainda. Copie seu link acima e compartilhe!
                </div>
              ) : (
                <div style={{ display: "grid", gap: 8 }}>
                  {referrals.map((r) => (
                    <div key={r.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", borderRadius: 10, background: "var(--bg-input)", border: "1px solid var(--border)" }}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700 }}>Código: {r.code}</div>
                        <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{new Date(r.created_at).toLocaleDateString("pt-BR")}</div>
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 800, padding: "3px 9px", borderRadius: 999, background: r.status === "confirmed" ? "rgba(0,210,106,0.14)" : "rgba(255,214,10,0.15)", color: r.status === "confirmed" ? "#00d26a" : "#ffd60a" }}>
                        {r.status === "confirmed" ? `+${r.xp_awarded || 100} XP` : "Pendente"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {section === "shop" && (
          <div style={{ display: "grid", gap: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <div>
                <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>Lojinha de XP</h1>
                <p style={{ margin: "3px 0 0", fontSize: 13, color: "var(--text-muted)" }}>
                  Troque seu XP acumulado por benefícios exclusivos e brindes.
                </p>
              </div>
              <div style={{ padding: "8px 14px", borderRadius: 999, background: "rgba(255,214,10,0.15)", color: "#ffd60a", fontWeight: 900, fontSize: 13 }}>
                Saldo: {xpBalance} XP
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
              {shopItems.map((item) => {
                const canAfford = xpBalance >= item.cost_xp;
                return (
                  <div key={item.id} style={cardStyle({ display: "grid", gap: 10 })}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <Gift size={20} color="#1d7bff" />
                      {item.badge_label && (
                        <span style={{ fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 999, background: "rgba(29,123,255,0.16)", color: "#1d7bff" }}>
                          {item.badge_label}
                        </span>
                      )}
                    </div>
                    <strong style={{ fontSize: 15 }}>{item.title}</strong>
                    <p style={{ margin: 0, fontSize: 12, color: "var(--text-soft)", lineHeight: 1.5 }}>{item.description}</p>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 4 }}>
                      <strong style={{ fontSize: 14, color: "#ffd60a" }}>{item.cost_xp} XP</strong>
                      <button
                        className={`pill-btn ${canAfford ? "primary" : ""}`}
                        disabled={!canAfford}
                        onClick={() => handleRedeem(item)}
                        style={{ opacity: canAfford ? 1 : 0.45 }}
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
                  <div key={r.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--text-soft)" }}>
                    <span>{new Date(r.created_at).toLocaleDateString("pt-BR")}</span>
                    <strong>-{r.cost_xp} XP • {r.status}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {section === "profile" && (
          <form onSubmit={handleSaveProfile} style={cardStyle({ display: "grid", gap: 14, maxWidth: 560 })}>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 900 }}>Perfil &amp; Aparência</h1>
            <label style={{ display: "grid", gap: 6, fontSize: 12, color: "var(--text-soft)" }}>
              Nome de exibição
              <input value={form.display_name} onChange={(e) => setForm((f) => ({ ...f, display_name: e.target.value }))} style={{ background: "var(--bg-input)", border: "1px solid var(--border)", borderRadius: 10, padding: "10px 12px" }} />
            </label>
            <label style={{ display: "grid", gap: 6, fontSize: 12, color: "var(--text-soft)" }}>
              @username
              <input value={form.username} onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))} style={{ background: "var(--bg-input)", border: "1px solid var(--border)", borderRadius: 10, padding: "10px 12px" }} />
            </label>
            <label style={{ display: "grid", gap: 6, fontSize: 12, color: "var(--text-soft)" }}>
              Status personalizado
              <input value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))} placeholder="ex.: Online no Gaio" style={{ background: "var(--bg-input)", border: "1px solid var(--border)", borderRadius: 10, padding: "10px 12px" }} />
            </label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <button type="submit" disabled={saving} className="pill-btn primary">
                <Save size={14} /> {saving ? "Salvando..." : "Salvar perfil"}
              </button>
              {onOpenOldModal && (
                <button type="button" className="pill-btn" onClick={onOpenOldModal}>
                  Foto e fundo de call
                </button>
              )}
            </div>
          </form>
        )}

        {section === "account" && (
          <div style={cardStyle({ display: "grid", gap: 12, maxWidth: 560 })}>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 900 }}>Conta &amp; Gaio Plus</h1>
            <div style={{ fontSize: 13, color: "var(--text-soft)" }}>
              Plano atual:{" "}
              <strong style={{ color: plan === "plus" ? "#ffd60a" : "var(--text)" }}>
                {plan === "plus" ? "Gaio Plus" : "Gratuito"}
              </strong>
            </div>
            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
              ID da conta: <code>{user?.id}</code>
            </div>
            {isAdmin && (
              <Link href="/admin" className="pill-btn primary" style={{ width: "fit-content", textDecoration: "none", marginTop: 4 }}>
                <Shield size={14} /> Abrir Painel Admin
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
