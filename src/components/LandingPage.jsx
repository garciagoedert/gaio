"use client";

import { useState } from "react";
import {
  ArrowRight,
  Mic,
  Video,
  Hash,
  Users,
  Compass,
  Shield,
  MessageSquare,
  Paperclip,
  X,
  Sparkles,
  Volume2,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "../lib/supabase";

const BR_COLORS = ["#00D26A", "#FFD60A", "#1D7BFF", "#E87A35", "#A855F7"];

export async function hashPassword(password) {
  const enc = new TextEncoder().encode(`gaio:${password}`);
  const buf = await crypto.subtle.digest("SHA-256", enc);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export default function LandingPage({ accounts = [], onAuthSuccess }) {
  const [authOpen, setAuthOpen] = useState(false);
  const [mode, setMode] = useState("signup"); // "signup" | "login"
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [color, setColor] = useState("#00D26A");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function openAuth(nextMode) {
    setMode(nextMode);
    setError("");
    setAuthOpen(true);
  }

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
    <div
      style={{
        minHeight: "100vh",
        height: "100vh",
        overflowY: "auto",
        background: "linear-gradient(180deg, #0b1033 0%, #141a52 46%, #0c1026 100%)",
        color: "#ffffff",
        fontFamily: "inherit",
      }}
    >
      {/* Navbar estilo Discord */}
      <header
        style={{
          maxWidth: 1220,
          margin: "0 auto",
          padding: "20px 28px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, fontWeight: 900, fontSize: 20 }}>
          <span
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              background: "linear-gradient(135deg, #00D26A 0%, #FFD60A 55%, #1D7BFF 100%)",
              color: "#091015",
              display: "grid",
              placeItems: "center",
              fontWeight: 900,
            }}
          >
            G
          </span>
          <span>Gaio</span>
        </div>

        <nav
          style={{
            display: "flex",
            alignItems: "center",
            gap: 24,
            fontSize: 14,
            fontWeight: 600,
            color: "rgba(255,255,255,0.86)",
          }}
        >
          <a href="#recursos" style={{ color: "inherit", textDecoration: "none" }}>
            Recursos
          </a>
          <a href="#voz" style={{ color: "inherit", textDecoration: "none" }}>
            Voz &amp; Vídeo
          </a>
          <a href="#comunidades" style={{ color: "inherit", textDecoration: "none" }}>
            Comunidades
          </a>
          <a href="#amigos" style={{ color: "inherit", textDecoration: "none" }}>
            Amigos &amp; DMs
          </a>
        </nav>

        <button
          onClick={() => openAuth("login")}
          style={{
            background: "#ffffff",
            color: "#111827",
            border: "none",
            borderRadius: 999,
            padding: "9px 20px",
            fontSize: 13,
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Entrar
        </button>
      </header>

      {/* Hero imersivo */}
      <main
        style={{
          maxWidth: 1220,
          margin: "0 auto",
          padding: "36px 28px 64px",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.15fr)",
            gap: 44,
            alignItems: "center",
          }}
        >
          <div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "5px 12px",
                borderRadius: 999,
                background: "rgba(255,255,255,0.1)",
                border: "1px solid rgba(255,255,255,0.16)",
                fontSize: 12,
                fontWeight: 700,
                marginBottom: 18,
              }}
            >
              <Sparkles size={13} color="#FFD60A" /> Feito no Brasil • Leve e em tempo real
            </div>

            <h1
              style={{
                fontSize: "clamp(36px, 4.8vw, 58px)",
                lineHeight: 1.02,
                fontWeight: 900,
                letterSpacing: "-0.02em",
                textTransform: "uppercase",
                margin: "0 0 20px",
              }}
            >
              Bate-papo em grupo feito para a sua comunidade
            </h1>

            <p
              style={{
                fontSize: 17,
                lineHeight: 1.55,
                color: "rgba(255,255,255,0.82)",
                maxWidth: 500,
                margin: 0,
              }}
            >
              O <strong>Gaio</strong> é ótimo para conversar com amigos, jogar,
              estudar e criar sua própria comunidade. Personalize ícones, banners,
              cargos, calls de voz e DMs em um só lugar.
            </p>
          </div>

          {/* Mockup do app estilo Discord */}
          <div
            aria-hidden="true"
            style={{
              position: "relative",
              borderRadius: 18,
              background: "#12172a",
              border: "1px solid rgba(255,255,255,0.14)",
              boxShadow: "0 30px 90px rgba(0,0,0,0.55)",
              overflow: "hidden",
              display: "grid",
              gridTemplateColumns: "52px 156px minmax(0, 1fr)",
              minHeight: 330,
            }}
          >
            {/* Rail */}
            <div
              style={{
                background: "#0b0e1c",
                padding: "12px 0",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 10,
              }}
            >
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 11,
                  background: "linear-gradient(135deg, #00D26A, #FFD60A, #1D7BFF)",
                  color: "#091015",
                  fontWeight: 900,
                  display: "grid",
                  placeItems: "center",
                }}
              >
                G
              </div>
              <div style={{ width: 34, height: 34, borderRadius: 11, background: "#00D26A", color: "#081013", fontWeight: 800, fontSize: 12, display: "grid", placeItems: "center" }}>
                GB
              </div>
              <div style={{ width: 34, height: 34, borderRadius: 11, background: "#5865F2", color: "#fff", fontWeight: 800, fontSize: 12, display: "grid", placeItems: "center" }}>
                MA
              </div>
              <div style={{ width: 34, height: 34, borderRadius: 11, background: "rgba(255,255,255,0.08)", color: "#fff", display: "grid", placeItems: "center" }}>
                <Compass size={16} />
              </div>
            </div>

            {/* Sidebar */}
            <div style={{ background: "#141a31", padding: 12, display: "grid", alignContent: "start", gap: 14 }}>
              <div style={{ fontWeight: 800, fontSize: 13 }}>Gaio Brasil</div>
              <div style={{ display: "grid", gap: 4 }}>
                <div style={{ fontSize: 10, fontWeight: 700, opacity: 0.55 }}>COMUNIDADE</div>
                <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 8px", borderRadius: 7, background: "rgba(88,101,242,0.28)", fontSize: 12, fontWeight: 600 }}>
                  <Hash size={13} /> geral
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 8px", fontSize: 12, opacity: 0.72 }}>
                  <Hash size={13} /> novidades
                </div>
              </div>
              <div style={{ display: "grid", gap: 4 }}>
                <div style={{ fontSize: 10, fontWeight: 700, opacity: 0.55 }}>VOZ</div>
                <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 8px", fontSize: 12, color: "#00D26A", fontWeight: 700 }}>
                  <Volume2 size={13} /> Resenha
                </div>
              </div>
            </div>

            {/* Main chat mockup */}
            <div style={{ padding: 14, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 12 }}>
              <div style={{ display: "grid", gap: 12 }}>
                <div style={{ fontSize: 13, fontWeight: 800, paddingBottom: 8, borderBottom: "1px solid rgba(255,255,255,0.08)", display: "flex", alignItems: "center", gap: 6 }}>
                  <Hash size={14} opacity={0.7} /> geral
                </div>
                <div style={{ display: "flex", gap: 10 }}>
                  <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#00D26A", color: "#081013", fontWeight: 800, fontSize: 11, display: "grid", placeItems: "center", flexShrink: 0 }}>
                    PA
                  </div>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 800 }}>Paulo <span style={{ fontSize: 10, opacity: 0.5, fontWeight: 500 }}>16:30</span></div>
                    <div style={{ fontSize: 12, opacity: 0.85 }}>Bora entrar na call da Resenha? Acabei de subir o banner novo!</div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 10 }}>
                  <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#5865F2", color: "#fff", fontWeight: 800, fontSize: 11, display: "grid", placeItems: "center", flexShrink: 0 }}>
                    AL
                  </div>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 800 }}>Alefy <span style={{ fontSize: 10, opacity: 0.5, fontWeight: 500 }}>16:31</span></div>
                    <div style={{ fontSize: 12, opacity: 0.85 }}>Ficou muito bom! Tô entrando agora</div>
                  </div>
                </div>
              </div>

              <div
                style={{
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  borderRadius: 10,
                  padding: "8px 12px",
                  fontSize: 12,
                  opacity: 0.55,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span>Conversar em #geral...</span>
                <Paperclip size={13} />
              </div>
            </div>
          </div>
        </div>

        {/* 2 CTAs grandes estilo Discord */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: 16,
            marginTop: 52,
          }}
        >
          <button
            onClick={() => openAuth("signup")}
            style={{
              background: "#ffffff",
              color: "#111827",
              border: "none",
              borderRadius: 14,
              padding: "16px 32px",
              fontSize: 16,
              fontWeight: 800,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              boxShadow: "0 14px 36px rgba(0,0,0,0.3)",
            }}
          >
            Criar conta grátis <ArrowRight size={18} />
          </button>

          <button
            onClick={() => openAuth("login")}
            style={{
              background: "#5865F2",
              color: "#ffffff",
              border: "none",
              borderRadius: 14,
              padding: "16px 32px",
              fontSize: 16,
              fontWeight: 800,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              boxShadow: "0 14px 36px rgba(88,101,242,0.4)",
            }}
          >
            Abrir o Gaio no navegador
          </button>
        </div>
      </main>

      {/* Seções de recursos abaixo da dobra */}
      <section
        id="recursos"
        style={{
          maxWidth: 1120,
          margin: "0 auto",
          padding: "24px 28px 80px",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: 18,
        }}
      >
        <article
          id="voz"
          style={{
            background: "rgba(255,255,255,0.06)",
            border: "1px solid rgba(255,255,255,0.12)",
            borderRadius: 18,
            padding: 24,
            display: "grid",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", gap: 8, color: "#00D26A" }}>
            <Mic size={20} /> <Video size={20} />
          </div>
          <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>Voz, câmera e tela</h2>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: "rgba(255,255,255,0.75)" }}>
            Salas com LiveKit Cloud, detector de voz em tempo real e fundos pré-definidos para ficar só na voz.
          </p>
        </article>

        <article
          id="comunidades"
          style={{
            background: "rgba(255,255,255,0.06)",
            border: "1px solid rgba(255,255,255,0.12)",
            borderRadius: 18,
            padding: 24,
            display: "grid",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", gap: 8, color: "#FFD60A" }}>
            <Shield size={20} /> <Compass size={20} />
          </div>
          <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>Comunidades e cargos</h2>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: "rgba(255,255,255,0.75)" }}>
            Personalize ícone, banner e cor. Defina cargos, permissões de Dono e apareça na aba Explorar.
          </p>
        </article>

        <article
          id="amigos"
          style={{
            background: "rgba(255,255,255,0.06)",
            border: "1px solid rgba(255,255,255,0.12)",
            borderRadius: 18,
            padding: 24,
            display: "grid",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", gap: 8, color: "#60A5FA" }}>
            <Users size={20} /> <MessageSquare size={20} />
          </div>
          <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>Amigos, DMs e mídia</h2>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: "rgba(255,255,255,0.75)" }}>
            Adicione amigos por @username, converse no privado e envie vídeos do YouTube, imagens, áudios e arquivos.
          </p>
        </article>
      </section>

      <footer
        style={{
          borderTop: "1px solid rgba(255,255,255,0.08)",
          padding: "24px 28px",
          textAlign: "center",
          fontSize: 13,
          color: "rgba(255,255,255,0.58)",
        }}
      >
        Gaio — Feito no Brasil • Powered by Supabase &amp; LiveKit Cloud.
      </footer>

      {/* Modal limpo de Autenticação */}
      {authOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setAuthOpen(false)}
          style={{ zIndex: 100 }}
        >
          <div
            className="auth-card"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: 420,
              position: "relative",
              background: "#12172a",
              color: "#fff",
              border: "1px solid rgba(255,255,255,0.14)",
            }}
          >
            <button
              type="button"
              onClick={() => setAuthOpen(false)}
              aria-label="Fechar"
              style={{
                position: "absolute",
                top: 14,
                right: 14,
                background: "transparent",
                border: "none",
                color: "rgba(255,255,255,0.7)",
                cursor: "pointer",
              }}
            >
              <X size={18} />
            </button>

            <div className="auth-tabs" style={{ marginTop: 8 }}>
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
              style={{ display: "flex", flexDirection: "column", gap: 11, marginTop: 14 }}
            >
              {mode === "signup" && (
                <>
                  <div className="field">
                    <label style={{ color: "rgba(255,255,255,0.8)" }}>Nome</label>
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Seu nome"
                      required
                      style={{ background: "#0b0e1c", color: "#fff", borderColor: "rgba(255,255,255,0.14)" }}
                    />
                  </div>
                  <div className="field">
                    <label style={{ color: "rgba(255,255,255,0.8)" }}>@Usuário</label>
                    <input
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="ex.: garcia"
                      required
                      style={{ background: "#0b0e1c", color: "#fff", borderColor: "rgba(255,255,255,0.14)" }}
                    />
                  </div>
                </>
              )}

              <div className="field">
                <label style={{ color: "rgba(255,255,255,0.8)" }}>
                  {mode === "signup" ? "E-mail" : "E-mail ou @usuário"}
                </label>
                <input
                  type={mode === "signup" ? "email" : "text"}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={mode === "signup" ? "voce@exemplo.com" : "voce@exemplo.com ou @garcia"}
                  required
                  style={{ background: "#0b0e1c", color: "#fff", borderColor: "rgba(255,255,255,0.14)" }}
                />
              </div>

              <div className="field">
                <label style={{ color: "rgba(255,255,255,0.8)" }}>Senha</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  required
                  style={{ background: "#0b0e1c", color: "#fff", borderColor: "rgba(255,255,255,0.14)" }}
                />
              </div>

              {mode === "signup" && (
                <div className="field">
                  <label style={{ color: "rgba(255,255,255,0.8)" }}>Cor do avatar</label>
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
                style={{
                  background: "#5865F2",
                  color: "#fff",
                  border: "none",
                  borderRadius: 10,
                  padding: "12px 16px",
                  fontSize: 14,
                  fontWeight: 800,
                  cursor: "pointer",
                  marginTop: 6,
                }}
                disabled={loading}
              >
                {loading
                  ? "Entrando..."
                  : mode === "signup"
                  ? "Criar minha conta"
                  : "Entrar no Gaio"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
