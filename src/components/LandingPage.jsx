"use client";

import { useState } from "react";
import { ArrowRight, Mic, ShieldCheck, Zap, Sparkles } from "lucide-react";
import { supabase, isSupabaseConfigured } from "../lib/supabase";

const BR_COLORS = ["#00D26A", "#FFD60A", "#1D7BFF", "#4ADE80", "#60A5FA"];

export async function hashPassword(password) {
  const enc = new TextEncoder().encode(`gaio:${password}`);
  const buf = await crypto.subtle.digest("SHA-256", enc);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export default function LandingPage({ accounts, onAuthSuccess }) {
  const [mode, setMode] = useState("signup"); // "signup" | "login"
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [color, setColor] = useState("#00D26A");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password) {
        setError("Preencha e-mail e senha.");
        return;
      }

      if (mode === "signup") {
        const cleanName = name.trim();
        const cleanUser = username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "");
        if (!cleanName || cleanName.length < 2) {
          setError("Informe seu nome (mínimo 2 letras).");
          return;
        }
        if (!cleanUser || cleanUser.length < 3) {
          setError("Escolha um @usuário com pelo menos 3 caracteres.");
          return;
        }
        if (password.length < 6) {
          setError("A senha precisa ter pelo menos 6 caracteres.");
          return;
        }

        const parts = cleanName.split(/\s+/).filter(Boolean);
        const avatarText =
          parts.length >= 2
            ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
            : cleanName.slice(0, 2).toUpperCase();

        if (isSupabaseConfigured && supabase) {
          const { data, error: signUpErr } = await supabase.auth.signUp({
            email: cleanEmail,
            password,
            options: {
              data: {
                display_name: cleanName,
                username: cleanUser,
                avatar_bg: color,
              },
            },
          });
          if (signUpErr) {
            setError(signUpErr.message);
            return;
          }
          const uid = data.user?.id || `u-${Date.now()}`;
          await supabase.from("profiles").upsert({
            id: uid,
            username: cleanUser,
            display_name: cleanName,
            status: "online",
          });
          onAuthSuccess(
            {
              id: uid,
              name: cleanName,
              username: cleanUser,
              email: cleanEmail,
              tag: `@${cleanUser}`,
              role: "Membro",
              roleColor: color,
              avatarText,
              avatarBg: color,
              status: "online",
              createdAt: new Date().toISOString(),
            },
            true
          );
          return;
        }

        if (accounts.some((a) => a.email === cleanEmail)) {
          setError("Já existe uma conta com este e-mail.");
          return;
        }
        if (accounts.some((a) => a.username === cleanUser)) {
          setError("Este @usuário já está em uso.");
          return;
        }

        const passwordHash = await hashPassword(password);
        const newAccount = {
          id: `u-${Date.now()}`,
          name: cleanName,
          username: cleanUser,
          email: cleanEmail,
          passwordHash,
          tag: `@${cleanUser}`,
          role: accounts.length === 0 ? "Fundador" : "Membro",
          roleColor: color,
          avatarText,
          avatarBg: color,
          status: "online",
          createdAt: new Date().toISOString(),
        };
        onAuthSuccess(newAccount, true);
      } else {
        if (isSupabaseConfigured && supabase) {
          const { data, error: signInErr } = await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password,
          });
          if (signInErr) {
            setError(signInErr.message);
            return;
          }
          const meta = data.user?.user_metadata || {};
          const displayName = meta.display_name || cleanEmail.split("@")[0];
          const uname = meta.username || cleanEmail.split("@")[0];
          const parts = displayName.split(/\s+/).filter(Boolean);
          const avatarText =
            parts.length >= 2
              ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
              : displayName.slice(0, 2).toUpperCase();

          onAuthSuccess(
            {
              id: data.user.id,
              name: displayName,
              username: uname,
              email: data.user.email,
              tag: `@${uname}`,
              role: "Membro",
              roleColor: meta.avatar_bg || "#00D26A",
              avatarText,
              avatarBg: meta.avatar_bg || "#00D26A",
              status: "online",
            },
            false
          );
          return;
        }

        const passwordHash = await hashPassword(password);
        const found = accounts.find(
          (a) => a.email === cleanEmail || a.username === cleanEmail.replace(/^@/, "")
        );
        if (!found || found.passwordHash !== passwordHash) {
          setError("E-mail/usuário ou senha incorretos.");
          return;
        }
        onAuthSuccess(found, false);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="landing-page">
      <header className="landing-nav">
        <div className="landing-brand">
          <span className="landing-brand-mark">G</span>
          <span>Gaio</span>
        </div>
        <div className="landing-nav-actions">
          <button
            className="pill-btn"
            onClick={() => {
              setMode("login");
              setError("");
            }}
          >
            Entrar
          </button>
          <button
            className="pill-btn primary"
            onClick={() => {
              setMode("signup");
              setError("");
            }}
          >
            Criar conta grátis
          </button>
        </div>
      </header>

      <main className="landing-hero">
        <section>
          <div className="hero-eyebrow">
            <Sparkles size={13} /> Feito no Brasil • Web hoje, nativo amanhã
          </div>
          <h1 className="hero-title">
            Sua comunidade, <span className="hl-green">leve</span>,{" "}
            <span className="hl-yellow">bold</span> e em{" "}
            <span className="hl-blue">tempo real</span>.
          </h1>
          <p className="hero-sub">
            O <strong>Gaio</strong> é a alternativa brasileira ao Discord: clean,
            ultrarrápida e sem poluição. Crie grupos, organize canais de texto e
            entre em chamadas de voz, câmera e tela em segundos.
          </p>
          <div className="hero-ctas">
            <button
              className="cta-lg cta-primary"
              onClick={() => setMode("signup")}
            >
              Começar agora <ArrowRight size={16} />
            </button>
            <button
              className="cta-lg cta-secondary"
              onClick={() => setMode("login")}
            >
              Já tenho conta
            </button>
          </div>
        </section>

        <section className="auth-card" aria-label="Autenticação">
          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab ${mode === "signup" ? "active" : ""}`}
              onClick={() => {
                setMode("signup");
                setError("");
              }}
            >
              Criar conta
            </button>
            <button
              type="button"
              className={`auth-tab ${mode === "login" ? "active" : ""}`}
              onClick={() => {
                setMode("login");
                setError("");
              }}
            >
              Entrar
            </button>
          </div>

          <form
            onSubmit={handleSubmit}
            style={{ display: "flex", flexDirection: "column", gap: 11 }}
          >
            {mode === "signup" && (
              <>
                <div className="field">
                  <label>Nome</label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Seu nome"
                    required
                  />
                </div>
                <div className="field">
                  <label>@Usuário</label>
                  <input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="ex.: garcia"
                    required
                  />
                </div>
              </>
            )}

            <div className="field">
              <label>{mode === "signup" ? "E-mail" : "E-mail ou @usuário"}</label>
              <input
                type={mode === "signup" ? "email" : "text"}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={mode === "signup" ? "voce@exemplo.com" : "voce@exemplo.com ou @garcia"}
                required
              />
            </div>

            <div className="field">
              <label>Senha</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                required
              />
            </div>

            {mode === "signup" && (
              <div className="field">
                <label>Cor do avatar</label>
                <div className="color-row">
                  {BR_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`color-swatch ${color === c ? "active" : ""}`}
                      style={{ background: c }}
                      onClick={() => setColor(c)}
                    />
                  ))}
                </div>
              </div>
            )}

            {error && <div className="auth-error">{error}</div>}

            <button
              type="submit"
              className="cta-lg cta-primary"
              style={{ justifyContent: "center", width: "100%", marginTop: 4 }}
              disabled={loading}
            >
              {loading
                ? "Entrando..."
                : mode === "signup"
                ? "Criar minha conta"
                : "Entrar no Gaio"}
            </button>
          </form>

          <p className="auth-hint">
            {accounts.length > 0
              ? `${accounts.length} conta(s) real(is) registrada(s) neste navegador.`
              : "Nenhuma conta fictícia: seja o primeiro a se cadastrar."}
          </p>
        </section>
      </main>

      <section className="landing-features">
        <article className="feat-card">
          <div className="feat-icon" style={{ background: "var(--br-green-dim)", color: "var(--br-green)" }}>
            <Mic size={18} />
          </div>
          <h2 className="feat-title">Voz, câmera e tela</h2>
          <p className="feat-desc">
            Salas com baixa latência, detector de voz real, compartilhamento de tela e pronto para escalar com LiveKit Cloud.
          </p>
        </article>

        <article className="feat-card">
          <div className="feat-icon" style={{ background: "var(--br-yellow-dim)", color: "var(--br-yellow)" }}>
            <Zap size={18} />
          </div>
          <h2 className="feat-title">Clean, leve e rápido</h2>
          <p className="feat-desc">
            Sem travamentos e sem telas pesadas. Tudo organizado em servidores, categorias, canais de texto e salas de voz.
          </p>
        </article>

        <article className="feat-card">
          <div className="feat-icon" style={{ background: "var(--br-blue-dim)", color: "#5ca2ff" }}>
            <ShieldCheck size={18} />
          </div>
          <h2 className="feat-title">Contas reais</h2>
          <p className="feat-desc">
            Zero bots ou usuários fake. Cadastro com login e senha prontos para conectar no Supabase Auth + Postgres.
          </p>
        </article>
      </section>

      <footer className="landing-footer">
        Gaio — Comunidade em tempo real. Estrutura pronta para Supabase &amp; LiveKit Cloud.
      </footer>
    </div>
  );
}
