"use client";

import { FileText, Download, Music } from "lucide-react";
import { GAIO_STICKERS, GaioStickerArt } from "./MediaPicker";

function extractYoutubeId(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      return u.pathname.slice(1).split("/")[0] || null;
    }
    if (host === "youtube.com" || host === "m.youtube.com") {
      if (u.pathname.startsWith("/shorts/")) {
        return u.pathname.split("/shorts/")[1]?.split("/")[0] || null;
      }
      return u.searchParams.get("v");
    }
  } catch {
    return null;
  }
  return null;
}

export default function MessageContent({ content }) {
  const raw = String(content || "");
  if (!raw) return null;

  const images = [];
  const stickers = [];
  const audios = [];
  const files = [];
  const youtubeIds = [];

  let text = raw;

  // [sticker:ID]
  text = text.replace(/\[sticker:([^\]]+)\]/g, (_, id) => {
    const found = GAIO_STICKERS.find((s) => s.id === id.trim());
    if (found) stickers.push(found);
    return "";
  });

  // [img:URL]
  text = text.replace(/\[img:([^\]]+)\]/g, (_, url) => {
    images.push(url.trim());
    return "";
  });

  // [audio:NAME|URL]
  text = text.replace(/\[audio:([^|\]]+)\|([^\]]+)\]/g, (_, name, url) => {
    audios.push({ name: name.trim(), url: url.trim() });
    return "";
  });

  // [file:NAME|URL]
  text = text.replace(/\[file:([^|\]]+)\|([^\]]+)\]/g, (_, name, url) => {
    files.push({ name: name.trim(), url: url.trim() });
    return "";
  });

  // Detectar URLs do YouTube e links diretos de imagem no texto
  const urlMatches = text.match(/https?:\/\/[^\s]+/g) || [];
  for (const u of urlMatches) {
    const ytId = extractYoutubeId(u);
    if (ytId && !youtubeIds.includes(ytId)) {
      youtubeIds.push(ytId);
    }
  }

  const trimmedText = text.trim();

  return (
    <div style={{ display: "grid", gap: 8 }}>
      {trimmedText && (
        <div className="msg-text" style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
          {trimmedText.split(/(https?:\/\/[^\s]+)/g).map((part, idx) =>
            /^https?:\/\//.test(part) ? (
              <a
                key={idx}
                href={part}
                target="_blank"
                rel="noreferrer"
                style={{ color: "var(--br-blue)", textDecoration: "underline" }}
              >
                {part}
              </a>
            ) : (
              <span key={idx}>{part}</span>
            )
          )}
        </div>
      )}

      {youtubeIds.map((id) => (
        <div
          key={id}
          style={{
            position: "relative",
            width: "100%",
            maxWidth: 460,
            aspectRatio: "16 / 9",
            borderRadius: 12,
            overflow: "hidden",
            border: "1px solid var(--border)",
            background: "#000",
          }}
        >
          <iframe
            src={`https://www.youtube.com/embed/${id}`}
            title="YouTube video"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            style={{ width: "100%", height: "100%", border: 0 }}
          />
        </div>
      ))}

      {stickers.map((s, idx) => (
        <div key={idx} style={{ padding: "4px 0" }}>
          <GaioStickerArt sticker={s} size={112} />
        </div>
      ))}

      {images.map((src, idx) => (
        <a
          key={idx}
          href={src}
          target="_blank"
          rel="noreferrer"
          style={{ display: "inline-block", maxWidth: 420 }}
        >
          <img
            src={src}
            alt="Imagem enviada"
            style={{
              maxWidth: "100%",
              maxHeight: 340,
              borderRadius: 12,
              border: "1px solid var(--border)",
              display: "block",
              objectFit: "cover",
            }}
          />
        </a>
      ))}

      {audios.map((a, idx) => (
        <div
          key={idx}
          style={{
            maxWidth: 380,
            padding: "10px 12px",
            borderRadius: 12,
            background: "var(--bg-elevated)",
            border: "1px solid var(--border)",
            display: "grid",
            gap: 6,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700 }}>
            <Music size={14} color="var(--br-green)" />
            <span>{a.name}</span>
          </div>
          <audio controls src={a.url} style={{ width: "100%", height: 32 }} />
        </div>
      ))}

      {files.map((f, idx) => (
        <a
          key={idx}
          href={f.url}
          target="_blank"
          rel="noreferrer"
          download={f.name}
          style={{
            maxWidth: 360,
            padding: "10px 12px",
            borderRadius: 12,
            background: "var(--bg-elevated)",
            border: "1px solid var(--border)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            textDecoration: "none",
            color: "var(--text)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
            <FileText size={16} color="var(--br-green)" />
            <span
              style={{
                fontSize: 13,
                fontWeight: 600,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {f.name}
            </span>
          </div>
          <Download size={15} style={{ opacity: 0.7, flexShrink: 0 }} />
        </a>
      ))}
    </div>
  );
}
