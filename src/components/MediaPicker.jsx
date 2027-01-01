"use client";

import { useState } from "react";
import { X, Smile, Sparkles, Image as ImageIcon } from "lucide-react";

export const GAIO_STICKERS = [
  { id: "gaio-wave", label: "Oi!", color: "#00D26A", mood: "wave" },
  { id: "gaio-love", label: "Amei", color: "#F472B6", mood: "love" },
  { id: "gaio-fire", label: "Brabo!", color: "#FB923C", mood: "fire" },
  { id: "gaio-cool", label: "Suave", color: "#38BDF8", mood: "cool" },
  { id: "gaio-party", label: "Festa", color: "#A855F7", mood: "party" },
  { id: "gaio-gg", label: "GG!", color: "#FFD60A", mood: "gg" },
  { id: "emoji-poop", label: "Haha", emoji: "💩" },
  { id: "emoji-rocket", label: "Foguete", emoji: "🚀" },
  { id: "emoji-crown", label: "Rei", emoji: "👑" },
  { id: "emoji-clap", label: "Palmas", emoji: "👏" },
  { id: "emoji-salute", label: "Salve", emoji: "🫡" },
  { id: "emoji-mindblown", label: "Chocado", emoji: "🤯" },
];

const QUICK_EMOJIS = [
  "😀","😂","🤣","😍","😎","🤩","🥳","😇","🤔","😮",
  "😢","😭","😡","🤯","🫡","🤗","😴","🤫","🤪","🥺",
  "👍","👎","👏","🙌","🙏","🔥","💯","⭐","✨","💎",
  "❤️","🧡","💛","💚","💙","💜","🚀","🎮","🎵","☕",
];

const CURATED_GIFS = [
  { label: "GG / Palmas", url: "https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.gif" },
  { label: "Festa", url: "https://media.giphy.com/media/111ebonMs90YLu/giphy.gif" },
  { label: "Dale / OK", url: "https://media.giphy.com/media/3o7abKhOpu0NwenH3O/giphy.gif" },
  { label: "Rindo muito", url: "https://media.giphy.com/media/10JhviFuU2gWD6/giphy.gif" },
  { label: "Mente explodida", url: "https://media.giphy.com/media/xT0xeJpnrWC4XWblEk/giphy.gif" },
  { label: "Chocado", url: "https://media.giphy.com/media/PUBxelwT57jsQ/giphy.gif" },
];

export function GaioStickerArt({ sticker, size = 104 }) {
  if (!sticker) return null;
  if (sticker.emoji) {
    return (
      <div
        title={sticker.label}
        style={{
          width: size,
          height: size,
          display: "grid",
          placeItems: "center",
          fontSize: Math.round(size * 0.78),
          lineHeight: 1,
          userSelect: "none",
          filter: "drop-shadow(0 6px 12px rgba(0,0,0,0.22))",
        }}
      >
        {sticker.emoji}
      </div>
    );
  }

  return (
    <div
      title={sticker.label}
      style={{
        width: size,
        height: size,
        display: "grid",
        placeItems: "center",
        userSelect: "none",
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        fill="none"
        style={{ filter: "drop-shadow(0 8px 16px rgba(0,0,0,0.26))" }}
      >
        <defs>
          <radialGradient id={`g-${sticker.id}`} cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
            <stop offset="45%" stopColor={sticker.color} />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0.35" />
          </radialGradient>
        </defs>
        <rect x="14" y="18" width="92" height="84" rx="38" fill={`url(#g-${sticker.id})`} />
        <ellipse cx="44" cy="56" rx="8" ry="11" fill="#0f172a" />
        <ellipse cx="76" cy="56" rx="8" ry="11" fill="#0f172a" />
        <circle cx="46" cy="52" r="3" fill="#fff" />
        <circle cx="78" cy="52" r="3" fill="#fff" />
        <path
          d={
            sticker.mood === "love"
              ? "M46 74 Q60 88 74 74"
              : sticker.mood === "cool"
              ? "M48 76 L72 74"
              : "M44 73 Q60 86 76 73"
          }
          stroke="#0f172a"
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
        />
        <rect x="34" y="88" width="52" height="22" rx="11" fill="#0f172a" fillOpacity="0.82" />
        <text
          x="60"
          y="103"
          textAnchor="middle"
          fill="#fff"
          fontSize="12"
          fontWeight="800"
          fontFamily="system-ui, sans-serif"
        >
          {sticker.label}
        </text>
      </svg>
    </div>
  );
}

export default function MediaPicker({
  onSelectEmoji,
  onSelectSticker,
  onSelectGif,
  onClose,
}) {
  const [tab, setTab] = useState("stickers"); // "stickers" | "gifs" | "emojis"
  const [gifUrl, setGifUrl] = useState("");

  function submitGifUrl(e) {
    e.preventDefault();
    const clean = gifUrl.trim();
    if (!clean) return;
    onSelectGif(clean);
    setGifUrl("");
  }

  return (
    <div
      style={{
        position: "absolute",
        bottom: "calc(100% + 10px)",
        right: 0,
        width: 340,
        maxWidth: "calc(100vw - 32px)",
        borderRadius: 16,
        background: "var(--bg-elevated)",
        border: "1px solid var(--border)",
        boxShadow: "0 18px 42px rgba(0,0,0,0.38)",
        overflow: "hidden",
        zIndex: 40,
        display: "grid",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "10px 12px",
          borderBottom: "1px solid var(--border)",
          gap: 6,
        }}
      >
        <div style={{ display: "flex", gap: 4 }}>
          {[
            { id: "stickers", label: "Stickers", icon: Sparkles },
            { id: "gifs", label: "GIF", icon: ImageIcon },
            { id: "emojis", label: "Emojis", icon: Smile },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                className={`pill-btn ${active ? "primary" : ""}`}
                style={{ padding: "5px 10px", fontSize: 12 }}
                onClick={() => setTab(t.id)}
              >
                <Icon size={13} /> {t.label}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={onClose}
          aria-label="Fechar seletor"
          style={{ width: 26, height: 26 }}
        >
          <X size={14} />
        </button>
      </div>

      <div style={{ padding: 12, maxHeight: 280, overflowY: "auto" }}>
        {tab === "stickers" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
            {GAIO_STICKERS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectSticker(s.id)}
                style={{
                  background: "var(--bg-main)",
                  border: "1px solid var(--border)",
                  borderRadius: 12,
                  padding: 8,
                  cursor: "pointer",
                  display: "grid",
                  placeItems: "center",
                }}
              >
                <GaioStickerArt sticker={s} size={74} />
              </button>
            ))}
          </div>
        )}

        {tab === "gifs" && (
          <div style={{ display: "grid", gap: 10 }}>
            <form onSubmit={submitGifUrl} style={{ display: "flex", gap: 6 }}>
              <input
                className="field-input"
                placeholder="Cole URL de um GIF..."
                value={gifUrl}
                onChange={(e) => setGifUrl(e.target.value)}
                style={{ fontSize: 12, padding: "6px 10px" }}
              />
              <button type="submit" className="pill-btn primary" style={{ fontSize: 12 }}>
                Enviar
              </button>
            </form>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 8 }}>
              {CURATED_GIFS.map((g) => (
                <button
                  key={g.url}
                  type="button"
                  onClick={() => onSelectGif(g.url)}
                  style={{
                    border: "1px solid var(--border)",
                    borderRadius: 10,
                    overflow: "hidden",
                    padding: 0,
                    cursor: "pointer",
                    background: "#000",
                    position: "relative",
                    height: 84,
                  }}
                >
                  <img
                    src={g.url}
                    alt={g.label}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === "emojis" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 4 }}>
            {QUICK_EMOJIS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => onSelectEmoji(em)}
                style={{
                  background: "transparent",
                  border: "none",
                  fontSize: 22,
                  padding: 4,
                  borderRadius: 8,
                  cursor: "pointer",
                }}
              >
                {em}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
