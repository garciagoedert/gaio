"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const VERSIONS = [
  {
    version: "v0.1.4",
    date: "Versão atual (teste)",
    current: true,
    notes: "Detecção opcional de jogos, biblioteca Steam e música do Spotify. Configure em Meu Perfil → Atividade e privacidade.",
    downloads: [
      {
        id: "mac-arm64",
        label: "Mac Apple Silicon (M1 / M2 / M3 / M4)",
        file: "Gaio-arm64.dmg",
        url: "https://github.com/garciagoedert/gaio/releases/download/v0.1.4/Gaio-arm64.dmg",
      },
      {
        id: "mac-x64",
        label: "Mac Intel (x64)",
        file: "Gaio-x64.dmg",
        url: "https://github.com/garciagoedert/gaio/releases/download/v0.1.4/Gaio-x64.dmg",
      },
      {
        id: "win-x64",
        label: "Windows (64-bit)",
        file: "Gaio-Setup.exe",
        url: "https://github.com/garciagoedert/gaio/releases/download/v0.1.4/Gaio-Setup.exe",
      },
    ],
  },
];

function detectId() {
  if (typeof window === "undefined") return "";
  const ua = navigator.userAgent || "";
  if (/Windows/i.test(ua)) return "win-x64";
  if (/Macintosh|Mac OS X/i.test(ua)) {
    try {
      const arch = navigator.userAgentData?.architecture;
      if (arch === "x86") return "mac-x64";
    } catch {}
    return "mac-arm64";
  }
  return "";
}

export default function DownloadPage() {
  const [recommended, setRecommended] = useState("");

  useEffect(() => {
    setRecommended(detectId());
  }, []);

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "radial-gradient(circle at top, #1b1f4a 0%, #0d111a 55%, #090c12 100%)",
        color: "#f5f7fb",
        padding: "32px 20px 64px",
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      <div style={{ maxWidth: 860, margin: "0 auto" }}>
        <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 42 }}>
          <Link href="/" style={{ color: "#fff", fontWeight: 900, fontSize: 20, textDecoration: "none" }}>
            Gaio
          </Link>
          <div style={{ display: "flex", gap: 12 }}>
            <Link
              href="/"
              style={{
                color: "rgba(255,255,255,0.8)",
                textDecoration: "none",
                fontSize: 14,
                padding: "8px 14px",
                borderRadius: 10,
                border: "1px solid rgba(255,255,255,0.14)",
              }}
            >
              Voltar à home
            </Link>
            <Link
              href="/app"
              style={{
                background: "#4f65ff",
                color: "#fff",
                textDecoration: "none",
                fontSize: 14,
                fontWeight: 700,
                padding: "8px 16px",
                borderRadius: 10,
              }}
            >
              Abrir no navegador
            </Link>
          </div>
        </header>

        <section style={{ marginBottom: 32 }}>
          <span
            style={{
              display: "inline-block",
              padding: "4px 10px",
              borderRadius: 999,
              background: "rgba(79,101,255,0.2)",
              border: "1px solid rgba(79,101,255,0.4)",
              color: "#b7c4ff",
              fontSize: 12,
              fontWeight: 700,
              marginBottom: 12,
            }}
          >
            GAIO DESKTOP
          </span>
          <h1 style={{ margin: "0 0 10px", fontSize: 34, fontWeight: 900 }}>Downloads do Gaio</h1>
          <p style={{ margin: 0, color: "rgba(255,255,255,0.72)", fontSize: 15, lineHeight: 1.6 }}>
            Escolha o instalador ideal para o seu computador ou consulte as versões já disponíveis.
          </p>
        </section>

        <div style={{ display: "grid", gap: 18 }}>
          {VERSIONS.map((rel) => (
            <article
              key={rel.version}
              style={{
                background: "rgba(17,22,34,0.88)",
                border: "1px solid rgba(255,255,255,0.12)",
                borderRadius: 18,
                padding: 24,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10, marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>{rel.version}</h2>
                  {rel.current && (
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 800,
                        padding: "3px 9px",
                        borderRadius: 999,
                        background: "rgba(0,210,106,0.16)",
                        border: "1px solid rgba(0,210,106,0.38)",
                        color: "#4dff9e",
                      }}
                    >
                      ATUAL
                    </span>
                  )}
                </div>
                <span style={{ fontSize: 13, color: "rgba(255,255,255,0.58)" }}>{rel.date}</span>
              </div>

              <p style={{ margin: "0 0 18px", fontSize: 14, color: "rgba(255,255,255,0.72)", lineHeight: 1.55 }}>
                {rel.notes}
              </p>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
                {rel.downloads.map((dl) => {
                  const isRec = recommended === dl.id;
                  return (
                    <a
                      key={dl.file}
                      href={dl.url}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 6,
                        padding: "14px 16px",
                        borderRadius: 12,
                        textDecoration: "none",
                        background: isRec ? "#fff" : "rgba(255,255,255,0.06)",
                        color: isRec ? "#1a1f36" : "#fff",
                        border: isRec ? "1px solid #fff" : "1px solid rgba(255,255,255,0.14)",
                        fontWeight: 700,
                      }}
                    >
                      <span style={{ fontSize: 14 }}>↓ {dl.label}</span>
                      <span style={{ fontSize: 12, opacity: isRec ? 0.72 : 0.6, fontWeight: 500 }}>
                        {dl.file} {isRec ? "· Recomendado para você" : ""}
                      </span>
                    </a>
                  );
                })}
              </div>
            </article>
          ))}
        </div>

        <p style={{ marginTop: 22, fontSize: 13, color: "rgba(255,255,255,0.55)", lineHeight: 1.6 }}>
          Requer conexão com a internet. Instaladores sem assinatura de distribuição podem exibir aviso de segurança do sistema operacional.
        </p>
      </div>
    </main>
  );
}
