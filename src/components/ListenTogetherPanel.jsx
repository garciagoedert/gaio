"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Music, Pause, Play, Plus, SkipForward, Trash2, X } from "lucide-react";
import { supabase, isSupabaseConfigured } from "../lib/supabase";

function extractYouTubeId(input) {
  const s = String(input || "").trim();
  if (!s) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
  try {
    const u = new URL(s.startsWith("http") ? s : `https://${s}`);
    if (u.hostname.includes("youtu.be")) {
      const id = u.pathname.replace(/^\//, "").slice(0, 11);
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const v = u.searchParams.get("v");
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
    const match = u.pathname.match(/\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{11})/);
    if (match) return match[1];
  } catch {
    return null;
  }
  return null;
}

export default function ListenTogetherPanel({ channelId, channelName, currentUser, floating = false, onClose }) {
  const [urlInput, setUrlInput] = useState("");
  const [error, setError] = useState("");
  const [state, setState] = useState({
    queue: [],
    currentIndex: 0,
    isPlaying: false,
    startedAt: 0,
    position: 0,
    updatedBy: null,
  });

  const channelRef = useRef(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const currentTrack = state.queue[state.currentIndex] || null;

  const startSec = useMemo(() => {
    if (!state.isPlaying || !state.startedAt) return Math.floor(state.position || 0);
    return Math.max(0, Math.floor((state.position || 0) + (Date.now() - state.startedAt) / 1000));
  }, [state.isPlaying, state.startedAt, state.position, currentTrack?.id]);

  useEffect(() => {
    if (!channelId || !isSupabaseConfigured || !supabase) return;
    const ch = supabase.channel(`listen-together:${channelId}`, {
      config: { broadcast: { self: false } },
    });

    ch.on("broadcast", { event: "sync_state" }, ({ payload }) => {
      if (payload && Array.isArray(payload.queue)) {
        setState(payload);
      }
    });

    ch.on("broadcast", { event: "request_state" }, () => {
      if (stateRef.current.queue.length > 0) {
        ch.send({ type: "broadcast", event: "sync_state", payload: stateRef.current });
      }
    });

    ch.subscribe((status) => {
      if (status === "SUBSCRIBED") {
        ch.send({ type: "broadcast", event: "request_state", payload: {} });
      }
    });

    channelRef.current = ch;
    return () => {
      supabase.removeChannel(ch);
      channelRef.current = null;
    };
  }, [channelId]);

  useEffect(() => {
    if (!channelId || !isSupabaseConfigured || !supabase) return;
    if (!String(channelId).includes("-") || String(channelId).startsWith("c-")) return;
    supabase
      .from("channels")
      .select("pinned_music_url")
      .eq("id", channelId)
      .maybeSingle()
      .then(({ data }) => {
        const pinnedId = extractYouTubeId(data?.pinned_music_url);
        if (pinnedId && stateRef.current.queue.length === 0) {
          setState({
            queue: [{ id: `pinned-${pinnedId}`, videoId: pinnedId, title: `Fixa · ${pinnedId}`, addedBy: "Canal" }],
            currentIndex: 0,
            isPlaying: true,
            startedAt: Date.now(),
            position: 0,
            updatedBy: "Canal",
          });
        }
      })
      .catch(() => {});
  }, [channelId]);

  const broadcastState = (next) => {
    setState(next);
    if (channelRef.current) {
      channelRef.current.send({ type: "broadcast", event: "sync_state", payload: next });
    }
  };

  const handleAdd = (e) => {
    e.preventDefault();
    const id = extractYouTubeId(urlInput);
    if (!id) {
      setError("Cole um link válido do YouTube (ex.: youtube.com/watch?v=... ou youtu.be/...)");
      return;
    }
    setError("");
    const item = {
      id: `${id}-${Date.now()}`,
      videoId: id,
      title: `YouTube · ${id}`,
      addedBy: currentUser?.name || "Membro",
    };
    const nextQueue = [...state.queue, item];
    const shouldAutoPlay = state.queue.length === 0;
    broadcastState({
      queue: nextQueue,
      currentIndex: shouldAutoPlay ? 0 : state.currentIndex,
      isPlaying: shouldAutoPlay ? true : state.isPlaying,
      startedAt: shouldAutoPlay ? Date.now() : state.startedAt,
      position: shouldAutoPlay ? 0 : state.position,
      updatedBy: currentUser?.name || "Membro",
    });
    if (shouldAutoPlay && isSupabaseConfigured && supabase && String(channelId).includes("-") && !String(channelId).startsWith("c-")) {
      supabase.from("channels").update({ pinned_music_url: urlInput.trim() }).eq("id", channelId).then(() => {}).catch(() => {});
    }
    setUrlInput("");
  };

  const togglePlay = () => {
    if (!currentTrack) return;
    if (state.isPlaying) {
      const elapsed = state.startedAt ? (Date.now() - state.startedAt) / 1000 : 0;
      broadcastState({
        ...state,
        isPlaying: false,
        position: Math.max(0, (state.position || 0) + elapsed),
        startedAt: 0,
        updatedBy: currentUser?.name || "Membro",
      });
    } else {
      broadcastState({
        ...state,
        isPlaying: true,
        startedAt: Date.now(),
        updatedBy: currentUser?.name || "Membro",
      });
    }
  };

  const playNext = () => {
    if (state.queue.length === 0) return;
    const nextIndex = (state.currentIndex + 1) % state.queue.length;
    broadcastState({
      ...state,
      currentIndex: nextIndex,
      isPlaying: true,
      startedAt: Date.now(),
      position: 0,
      updatedBy: currentUser?.name || "Membro",
    });
  };

  const removeAt = (idx) => {
    const nextQueue = state.queue.filter((_, i) => i !== idx);
    if (nextQueue.length === 0) {
      broadcastState({
        queue: [],
        currentIndex: 0,
        isPlaying: false,
        startedAt: 0,
        position: 0,
        updatedBy: currentUser?.name || "Membro",
      });
      return;
    }
    const nextIndex = idx < state.currentIndex
      ? state.currentIndex - 1
      : Math.min(state.currentIndex, nextQueue.length - 1);
    const changedCurrent = idx === state.currentIndex;
    broadcastState({
      queue: nextQueue,
      currentIndex: nextIndex,
      isPlaying: changedCurrent ? true : state.isPlaying,
      startedAt: changedCurrent ? Date.now() : state.startedAt,
      position: changedCurrent ? 0 : state.position,
      updatedBy: currentUser?.name || "Membro",
    });
  };

  return (
    <div
      style={{
        position: "fixed",
        right: floating ? 16 : 260,
        bottom: floating ? 16 : 84,
        width: floating ? 340 : 560,
        maxWidth: "calc(100vw - 32px)",
        zIndex: 60,
        padding: "10px 12px",
        borderRadius: 12,
        background: "var(--bg-elevated, #151926)",
        border: "1px solid var(--border, rgba(255,255,255,0.16))",
        boxShadow: "0 18px 48px rgba(0,0,0,0.55)",
        display: "grid",
        gap: 8,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Music size={14} color="#00D26A" />
          <strong style={{ fontSize: 12 }}>
            Ouvir junto · #{channelName || "canal"}
          </strong>
          {state.updatedBy && (
            <span style={{ fontSize: 11, color: "var(--text-muted, #9aa4b2)" }}>
              · atualizado por {state.updatedBy}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          title="Fechar player"
          style={{
            background: "transparent",
            border: "none",
            color: "var(--text-muted, #9aa4b2)",
            cursor: "pointer",
            display: "grid",
            placeItems: "center",
          }}
        >
          <X size={15} />
        </button>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: currentTrack && !floating ? "240px 1fr" : "1fr",
          gap: 10,
          alignItems: "start",
        }}
      >
        {currentTrack && (
          <div style={{ borderRadius: 8, overflow: "hidden", background: "#000" }}>
            {state.isPlaying ? (
              <iframe
                key={`${currentTrack.id}-${startSec}`}
                title={currentTrack.title}
                src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(currentTrack.videoId)}?autoplay=1&start=${startSec}`}
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
                style={{ width: "100%", aspectRatio: "16 / 9", border: 0, display: "block" }}
              />
            ) : (
              <div style={{ padding: "18px 12px", textAlign: "center", fontSize: 11, color: "#c9d1d9", aspectRatio: "16 / 9", display: "grid", placeItems: "center" }}>
                Pausado em {Math.floor(state.position || 0)}s
              </div>
            )}
          </div>
        )}

        <div style={{ display: "grid", gap: 8, minWidth: 0 }}>
          <form onSubmit={handleAdd} style={{ display: "flex", gap: 6 }}>
            <input
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Cole um link do YouTube para adicionar à fila..."
              style={{
                flex: 1,
                minWidth: 0,
                background: "rgba(0,0,0,0.28)",
                border: "1px solid var(--border, rgba(255,255,255,0.14))",
                borderRadius: 7,
                padding: "6px 10px",
                color: "#fff",
                fontSize: 12,
                outline: "none",
              }}
            />
            <button
              type="submit"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                padding: "6px 10px",
                borderRadius: 7,
                border: "none",
                background: "#00D26A",
                color: "#06140c",
                fontWeight: 800,
                fontSize: 12,
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              <Plus size={13} /> Adicionar
            </button>
          </form>
          {error && <div style={{ fontSize: 11, color: "#ff7b7b" }}>{error}</div>}

          {currentTrack && (
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <button
                type="button"
                onClick={togglePlay}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  padding: "5px 10px",
                  borderRadius: 7,
                  border: "1px solid var(--border, rgba(255,255,255,0.16))",
                  background: "rgba(255,255,255,0.08)",
                  color: "#fff",
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {state.isPlaying ? <Pause size={12} /> : <Play size={12} />}
                {state.isPlaying ? "Pausar" : "Reproduzir"}
              </button>
              <button
                type="button"
                onClick={playNext}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  padding: "5px 10px",
                  borderRadius: 7,
                  border: "1px solid var(--border, rgba(255,255,255,0.16))",
                  background: "rgba(255,255,255,0.08)",
                  color: "#fff",
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <SkipForward size={12} /> Próxima
              </button>
            </div>
          )}

          {state.queue.length > 0 && (
            <div style={{ display: "grid", gap: 4, maxHeight: 74, overflowY: "auto" }}>
              {state.queue.map((item, idx) => (
                <div
                  key={item.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                    padding: "4px 8px",
                    borderRadius: 6,
                    background: idx === state.currentIndex ? "rgba(0,210,106,0.14)" : "rgba(255,255,255,0.04)",
                    fontSize: 11,
                  }}
                >
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {idx === state.currentIndex ? "▶ " : `${idx + 1}. `}
                    {item.title} <span style={{ color: "var(--text-muted, #9aa4b2)" }}>· {item.addedBy}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => removeAt(idx)}
                    title="Remover da fila"
                    style={{ background: "transparent", border: "none", color: "#9aa4b2", cursor: "pointer" }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
