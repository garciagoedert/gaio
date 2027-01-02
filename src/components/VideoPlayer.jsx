"use client";
import {
  CinemaChat,
  Share,
  useDrag,
  usePlayback,
  historyStart,
} from "./MediaExtras";
import Cinema from "./Cinema";
import { useLayoutEffect, useRef, useState } from "react";
import { Bookmark, Maximize2, Minimize2, X } from "lucide-react";

export function useVideoPlayer(userId) {
  const [selection, select] = useState(null);
  const [slot, setSlot] = useState(null);
  useLayoutEffect(() => {
    select(null);
  }, [userId]);
  function playTwitch(stream, source) {
    const channel = encodeURIComponent(stream.login);
    select({
      source: "twitch:" + source,
      video: {
        provider: "twitch",
        login: stream.login,
        title: [stream.name, stream.title].filter(Boolean).join(" · "),
        url: "https://www.twitch.tv/" + channel,
        embed: `https://player.twitch.tv/?channel=${channel}&parent=${encodeURIComponent(window.location.hostname)}&autoplay=true`,
      },
    });
  }
  function choose(next) {
    if (next?.video?.id && next.video.start == null && !next.video.post) {
      const prefs = JSON.parse(
        localStorage.getItem("gaio.social.v1." + userId) || "{}",
      );
      if (prefs.history !== false)
        next = {
          ...next,
          video: { ...next.video, start: historyStart(userId, next.video) },
        };
    }
    select(next);
  }
  return { selection, slot, setSlot, select: choose, playTwitch };
}

export function VideoSlot({ player, source }) {
  if (player.selection?.source !== source) return null;
  return (
    <div ref={player.setSlot} style={{ scrollMarginTop: 12 }}>
      <div
        style={{
          aspectRatio: "16 / 9",
          minHeight:
            player.selection.video.provider === "twitch" ? 300 : undefined,
        }}
      />
      <div style={{ height: 40 }} />
    </div>
  );
}

export default function VideoPlayer({ player, occupied, hub }) {
  const { selection, slot, select } = player;
  const box = useRef(null);
  const [large, setLarge] = useState(false);
  const video = selection?.video;

  useLayoutEffect(() => {
    setLarge(false);
    if (!slot || !selection) return;
    slot.scrollIntoView({
      block: "start",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }, [slot, selection]);

  // Keep the iframe in one DOM location while its inline slot scrolls or resizes.
  useLayoutEffect(() => {
    if (!slot || !video) return;
    const parents = [];
    for (let p = slot.parentElement; p; p = p.parentElement) {
      if (/(auto|scroll|hidden)/.test(getComputedStyle(p).overflowY))
        parents.push(p);
    }
    function position() {
      const rect = slot.getBoundingClientRect();
      let top = 0,
        bottom = window.innerHeight;
      for (const parent of parents) {
        const bounds = parent.getBoundingClientRect();
        top = Math.max(top, bounds.top);
        bottom = Math.min(bottom, bounds.bottom);
      }
      Object.assign(box.current.style, {
        left: rect.left + "px",
        top: rect.top + "px",
        width: rect.width + "px",
        clipPath: `inset(${Math.max(0, top - rect.top)}px 0 ${Math.max(0, rect.bottom - bottom)}px 0)`,
      });
    }
    position();
    const observer = new ResizeObserver(position);
    for (const node of [slot, ...parents]) observer.observe(node);
    window.addEventListener("scroll", position, true);
    window.addEventListener("resize", position);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", position, true);
      window.removeEventListener("resize", position);
    };
  }, [slot, video]);

  const iframe = useRef(null);
  const [share, sharing] = useState(false),
    [chat, chatting] = useState(false);
  useLayoutEffect(() => {
    sharing(false);
    chatting(false);
  }, [video]);
  const drag = useDrag(box, slot, video, large);
  usePlayback(hub?.id, video, hub?.data.history !== false, iframe);
  if (!video) return null;
  const yt = hub?.data.ytChannels || [],
    follow = yt.some((c) => c.channelId === video.channelId);
  const twitch = video.provider === "twitch";
  const following = hub?.data.following || [];
  const follows = following.includes(video.login);
  const saved = hub?.saved.some((item) => item.url === video.url);
  const toggle = large ? "Reduzir vídeo" : "Ampliar vídeo";
  const button = {
    display: "grid",
    placeItems: "center",
    width: 36,
    height: 36,
    background: "transparent",
    color: "white",
    border: 0,
    cursor: "pointer",
  };
  return (
    <>
      <div
        ref={box}
        style={{
          position: "fixed",
          background: "#090d13",
          borderRadius: 12,
          overflow: "hidden",
          zIndex: slot ? 4 : 59,
          left: slot ? undefined : occupied ? 16 : "auto",
          top: slot
            ? undefined
            : occupied && window.innerWidth < 760
              ? 68
              : "auto",
          right: slot || occupied ? "auto" : 16,
          bottom: slot || (occupied && window.innerWidth < 760) ? "auto" : 16,
          width: slot
            ? undefined
            : `min(${large ? 720 : twitch ? 400 : 360}px, calc(100vw - 32px), calc(160dvh - 120px))`,
          ...drag.frame,
          clipPath: slot ? undefined : "none",
          boxShadow: slot ? "none" : "0 8px 32px #0009",
        }}
      >
        {video.post ? (
          <Cinema key={video.post} video={video} />
        ) : (
          <iframe
            ref={iframe}
            key={video.id || video.login}
            title={video.title}
            src={
              twitch
                ? video.embed
                : `https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.id)}?enablejsapi=1&origin=${encodeURIComponent(location.origin)}&autoplay=1&start=${Number(video.start) || 0}`
            }
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            style={{
              width: "100%",
              aspectRatio: "16 / 9",
              minHeight: twitch ? 300 : undefined,
              border: 0,
              display: "block",
            }}
          />
        )}
        <div
          style={{
            height: 40,
            display: "flex",
            alignItems: "center",
            gap: 4,
            padding: "0 6px 0 12px",
          }}
        >
          {!slot && (
            <span title="Arrastar player" {...drag.handle(false)}>
              ⠿
            </span>
          )}
          <a
            href={video.url}
            target="_blank"
            rel="noreferrer"
            title={twitch ? "Abrir na Twitch" : "Abrir no YouTube"}
            style={{
              flex: 1,
              color: "white",
              fontSize: 12,
              overflow: "hidden",
              whiteSpace: "nowrap",
              textOverflow: "ellipsis",
            }}
          >
            {video.title}
          </a>
          {hub && video.channelId && (
            <button
              style={button}
              title={
                follow ? "Remover canal favorito" : "Favoritar canal do YouTube"
              }
              onClick={() =>
                hub.update({
                  ytChannels: follow
                    ? yt.filter((v) => v.channelId !== video.channelId)
                    : [
                        { channelId: video.channelId, channel: video.channel },
                        ...yt,
                      ],
                })
              }
            >
              {follow ? "★" : "☆"}
            </button>
          )}
          {video.post && (
            <button
              style={button}
              title="Chat da sessão"
              onClick={() => chatting(!chat)}
            >
              Chat
            </button>
          )}
          {hub && (
            <button
              style={button}
              title="Compartilhar link"
              onClick={() => sharing(true)}
            >
              ↗
            </button>
          )}
          {hub && twitch && (
            <button
              style={{ ...button, width: "auto", fontSize: 12 }}
              aria-pressed={follows}
              title="Seguir no Gaio"
              onClick={() =>
                hub.update({
                  following: follows
                    ? following.filter((x) => x !== video.login)
                    : [video.login, ...following],
                })
              }
            >
              {follows ? "Seguindo" : "+ Seguir"}
            </button>
          )}
          {hub && (
            <button
              style={button}
              aria-pressed={saved}
              title={saved ? "Remover dos salvos" : "Salvar no Gaio Social"}
              onClick={() => hub.bookmark(video)}
            >
              <Bookmark size={16} fill={saved ? "currentColor" : "none"} />
            </button>
          )}
          {!slot && (
            <button
              style={button}
              aria-label={toggle}
              title={toggle}
              onClick={() => setLarge(!large)}
            >
              {large ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
          )}
          <button
            style={button}
            title="Fechar vídeo"
            aria-label="Fechar vídeo"
            onClick={() => select(null)}
          >
            <X size={18} />
          </button>
          {!slot && (
            <span title="Redimensionar player" {...drag.handle(true)}>
              ◢
            </span>
          )}
        </div>
      </div>
      {share && <Share hub={hub} video={video} close={() => sharing(false)} />}
      {chat && video.post && (
        <CinemaChat post={video.post} close={() => chatting(false)} />
      )}
    </>
  );
}
