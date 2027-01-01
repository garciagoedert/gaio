"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const RELEASE_BASE = "https://github.com/garciagoedert/gaio/releases/download/v0.1.2/";

const TARGETS = {
  "mac-arm64": { label: "Mac Apple Silicon", file: "Gaio-arm64.dmg" },
  "mac-x64": { label: "Mac Intel", file: "Gaio-x64.dmg" },
  "win-x64": { label: "Windows x64", file: "Gaio-Setup.exe" },
};

function detectTarget() {
  if (typeof window === "undefined" || window.gaioDesktop) return null;
  const ua = navigator.userAgent || "";
  if (/Windows/i.test(ua)) return "win-x64";
  if (/Macintosh|Mac OS X/i.test(ua) && (navigator.maxTouchPoints || 0) < 2) {
    try {
      const arch = navigator.userAgentData?.architecture;
      if (arch === "arm") return "mac-arm64";
      if (arch === "x86") return "mac-x64";
    } catch {}
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
      if (gl) {
        const dbg = gl.getExtension("WEBGL_debug_renderer_info");
        if (dbg) {
          const renderer = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "";
          if (/Apple\s*M\d|Apple GPU/i.test(renderer)) return "mac-arm64";
          if (/Intel|AMD|Radeon|NVIDIA/i.test(renderer)) return "mac-x64";
        }
      }
    } catch {}
    return "mac-arm64";
  }
  return "other";
}

export default function DesktopDownloads() {
  const [target, setTarget] = useState(null);

  useEffect(() => {
    setTarget(detectTarget());
  }, []);

  if (!target) return null;

  const matched = TARGETS[target];

  return (
    <section style={{ textAlign: "center", padding: "18px 16px" }} aria-label="Baixar Gaio Desktop">
      <div style={{ fontWeight: 700, marginBottom: 12 }}>Gaio Desktop · v0.1.2 (versão de teste)</div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
        {matched ? (
          <a
            href={RELEASE_BASE + matched.file}
            style={{
              background: "#fff",
              color: "#272451",
              padding: "12px 22px",
              borderRadius: 12,
              fontWeight: 800,
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              boxShadow: "0 10px 28px rgba(0,0,0,0.28)",
            }}
          >
            ↓ Baixar para {matched.label}
          </a>
        ) : (
          <Link
            href="/download"
            style={{
              background: "#fff",
              color: "#272451",
              padding: "12px 22px",
              borderRadius: 12,
              fontWeight: 800,
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            ↓ Baixar Gaio Desktop
          </Link>
        )}
        <Link
          href="/download"
          style={{
            color: "rgba(255,255,255,0.78)",
            fontSize: 13,
            textDecoration: "underline",
          }}
        >
          Ver todas as versões disponíveis
        </Link>
      </div>
      <div style={{ marginTop: 8 }}>
        <small style={{ color: "rgba(255,255,255,0.62)" }}>
          Requer internet. Instaladores sem assinatura de distribuição podem ser bloqueados pelo sistema.
        </small>
      </div>
    </section>
  );
}
