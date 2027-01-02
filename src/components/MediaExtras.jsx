"use client";
import { useEffect, useState, useRef } from "react";
import { supabase } from "../lib/supabase";
import { chatAction } from "../lib/community";
import { mediaLink } from "./useHub";
import { load as loadPlayer } from "./Cinema";
import "./community.css";
const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
};
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event("gaio-history"));
  } catch {}
}
export function historyStart(userId, video) {
  if (!video?.id || video.post || video.isLive) return 0;
  return read("ga.video." + userId).find((x) => x.id === video.id)?.start || 0;
}
export function useGameSessions(id, game, enabled) {
  useEffect(() => {
    if (!enabled || !game || !id) return;
    const key = "ga.sessions." + id;
    const started = Date.now();
    let time = 0,
      previous = started;
    function tick() {
      time += Math.max(0, Math.min(45000, Date.now() - previous));
      previous = Date.now();
      if (time >= 1000)
        write(
          key,
          [
            { game, started, time },
            ...read(key).filter((x) => x.started !== started),
          ].slice(0, 500),
        );
    }
    const timer = setInterval(tick, 30000);
    window.addEventListener("pagehide", tick);
    return () => {
      tick();
      clearInterval(timer);
      window.removeEventListener("pagehide", tick);
    };
  }, [id, game, enabled]);
}
export function usePlayback(userId, video, enabled, iframe) {
  useEffect(() => {
    if (!userId || !enabled || !video || video.post) return;
    const key = "ga.video." + userId;
    const link = mediaLink(video.url);
    if (!link) return;
    let dead = false,
      api;
    function save() {
      if (dead) return;
      const sec = api?.getCurrentTime?.() || 0,
        duration = api?.getDuration?.() || 0;
      const start =
        video.isLive || (duration > 0 && duration - sec < 5)
          ? 0
          : Math.floor(sec || (!api?.getCurrentTime ? video.start : 0) || 0);
      write(
        key,
        [
          {
            ...link,
            title: video.title,
            channel: video.channel,
            channelId: video.channelId,
            at: Date.now(),
            start,
          },
          ...read(key).filter((x) => x.url !== link.url),
        ].slice(0, 100),
      );
    }
    save();
    if (link.id && !video.isLive)
      loadPlayer(false)
        .then((yt) => {
          if (!dead && iframe.current) api = new yt.Player(iframe.current);
        })
        .catch(() => {});
    const timer = setInterval(save, 10000);
    window.addEventListener("pagehide", save);
    return () => {
      save();
      dead = true;
      clearInterval(timer);
      window.removeEventListener("pagehide", save);
    };
  }, [userId, video, enabled]);
}
export function History({ hub, play }) {
  const [ver, tick] = useState(0);
  useEffect(() => {
    const fn = () => tick((v) => v + 1);
    window.addEventListener("gaio-history", fn);
    return () => window.removeEventListener("gaio-history", fn);
  }, []);
  const key = "ga.video." + hub.id;
  const sessions = read("ga.sessions." + hub.id);
  const totals = new Map();
  sessions.forEach((x) =>
    totals.set(x.game, (totals.get(x.game) || 0) + x.time),
  );
  const clock = (ms) =>
    Math.floor(ms / 3600000) + "h " + Math.floor((ms / 60000) % 60) + "min";
  return (
    <div className="hub-card">
      <h3>Histórico neste dispositivo</h3>
      <label>
        <input
          type="checkbox"
          checked={hub.data.history !== false}
          onChange={(e) => hub.update({ history: e.target.checked })}
        />{" "}
        Lembrar vídeos e posições
      </label>
      <label>
        <input
          type="checkbox"
          checked={!!hub.data.sessions}
          onChange={(e) => hub.update({ sessions: e.target.checked })}
        />{" "}
        Registrar sessões detectadas pelo Gaio Desktop
      </label>
      <small>
        Até 100 vídeos e 500 sessões locais. Para apagar tudo, feche o player e
        desative o registro.
      </small>
      <button
        onClick={() => {
          if (window.confirm("Apagar os dois históricos locais desta conta?")) {
            write(key, []);
            write("ga.sessions." + hub.id, []);
          }
        }}
      >
        Limpar históricos
      </button>
      <details>
        <summary>Tempo de jogo · {sessions.length} sessões</summary>
        {[...totals].map(([game, ms]) => (
          <p key={game}>
            {game} · {clock(ms)}
          </p>
        ))}
        {sessions.slice(0, 40).map((x) => (
          <small key={x.started}>
            {new Date(x.started).toLocaleString("pt-BR")} · {x.game} ·{" "}
            {clock(x.time)}
          </small>
        ))}
      </details>
      {hub.data.ytChannels?.length > 0 && (
        <>
          <h3>Canais favoritos do YouTube</h3>
          {hub.data.ytChannels.map((c) => (
            <div className="hub-row" key={c.channelId}>
              <a
                style={{ color: "var(--text)" }}
                href={
                  "https://www.youtube.com/channel/" +
                  encodeURIComponent(c.channelId)
                }
                target="_blank"
                rel="noreferrer"
              >
                {c.channel} ↗
              </a>
              <button
                onClick={() =>
                  hub.update({
                    ytChannels: hub.data.ytChannels.filter(
                      (v) => v.channelId !== c.channelId,
                    ),
                  })
                }
              >
                Remover
              </button>
            </div>
          ))}
        </>
      )}
      <h3>Continuar assistindo</h3>
      {read(key)
        .slice(0, 100)
        .map((x) => (
          <button key={x.url} onClick={() => play(x)}>
            {x.start
              ? Math.floor(x.start / 60) +
                ":" +
                String(x.start % 60).padStart(2, "0")
              : "▶"}{" "}
            · {x.title}
          </button>
        ))}
    </div>
  );
}
export function Share({ hub, video, close }) {
  const [msg, tell] = useState(""),
    [busy, wait] = useState(false);
  const targets = [
    ...hub.friends.map((f) => ({ label: "@" + f.name, id: f.id, dm: true })),
    ...hub.servers
      .filter((s) => s.source === "supabase")
      .flatMap((s) =>
        s.channels
          .filter((c) => c.type === "text" && !c.id.startsWith("c-"))
          .map((c) => ({
            label: s.name + " · #" + c.name,
            id: c.id,
            dm: false,
          })),
      ),
  ];
  return (
    <dialog
      className="ga-modal"
      ref={(n) => {
        if (n && !n.open) n.showModal();
      }}
      onCancel={close}
    >
      <form
        className="ga-panel"
        onSubmit={async (e) => {
          e.preventDefault();
          const t = targets[e.currentTarget.elements.targetIndex.value];
          if (
            busy ||
            !t ||
            !window.confirm("Enviar " + video.url + " para " + t.label + "?")
          )
            return;
          wait(true);
          try {
            await chatAction(t.id, t.dm, "send", { value: video.url });
            tell("Link enviado.");
          } catch (e) {
            tell(e.message);
          } finally {
            wait(false);
          }
        }}
      >
        <h3>Compartilhar vídeo</h3>
        <p>{video.url}</p>
        <select name="targetIndex" required>
          <option value="">Escolha amigo ou canal</option>
          {targets.map((t, i) => (
            <option key={t.id} value={i}>
              {t.label}
            </option>
          ))}
        </select>
        <button disabled={busy}>Enviar link</button>
        <button type="button" onClick={close}>
          Fechar
        </button>
        {msg}
      </form>
    </dialog>
  );
}
export function CinemaChat({ post, close }) {
  const [list, fill] = useState([]),
    [err, tell] = useState(""),
    [value, type] = useState("");
  useEffect(() => {
    let live = true;
    async function load() {
      const { data, error } = await supabase
        .from("hub_replies")
        .select("id,body,profiles:author(display_name)")
        .eq("post", post)
        .eq("kind", "comment")
        .order("created_at", { ascending: false })
        .limit(40);
      if (live && !error) fill(data);
    }
    load();
    const timer = setInterval(load, 7000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [post]);
  return (
    <div className="ga-panel ga-cinema-chat">
      <div className="ga-row">
        <strong>Chat da sessão</strong>
        <button onClick={close}>Fechar</button>
      </div>
      <small>As mensagens também ficam nos comentários da sessão.</small>
      <form
        className="ga-row"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!value.trim()) return;
          const { data, error } = await supabase
            .from("hub_replies")
            .insert({ post, kind: "comment", body: value.trim() })
            .select("id,body,profiles:author(display_name)")
            .single();
          if (error) return tell("Falha ao comentar.");
          fill((l) => [data, ...l]);
          type("");
          tell("");
        }}
      >
        <input
          required
          maxLength={500}
          value={value}
          onChange={(e) => type(e.target.value)}
          placeholder="Comentar"
        />
        <button>Enviar</button>
      </form>
      {err}
      {list.map((m) => (
        <p key={m.id}>
          <strong>{m.profiles?.display_name}</strong> {m.body}
        </p>
      ))}
    </div>
  );
}
export function useDrag(box, slot, video, large) {
  const [frame, set] = useState(null),
    start = useRef();
  useEffect(() => {
    set(null);
  }, [slot, large, video]);
  useEffect(() => {
    const clear = () => set(null);
    window.addEventListener("resize", clear);
    return () => window.removeEventListener("resize", clear);
  }, []);
  function handle(resize) {
    return {
      style: { touchAction: "none", cursor: resize ? "nwse-resize" : "move" },
      onPointerDown: (e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current = {
          x: e.clientX,
          y: e.clientY,
          rect: box.current.getBoundingClientRect(),
        };
      },
      onPointerMove: (e) => {
        if (!start.current || !e.currentTarget.hasPointerCapture(e.pointerId))
          return;
        const { x, y, rect } = start.current,
          dx = e.clientX - x,
          dy = e.clientY - y;
        const width = resize
          ? Math.min(
              innerWidth - 12,
              ((innerHeight - 85) * 16) / 9,
              Math.max(video.login ? 400 : 290, rect.width + dx),
            )
          : rect.width;
        const height =
          Math.max(video.login ? 300 : 0, (width * 9) / 16) +
          (video.post ? 68 : 40);
        set({
          left: Math.max(
            4,
            Math.min(innerWidth - width - 4, rect.left + (resize ? 0 : dx)),
          ),
          top: Math.max(
            4,
            Math.min(innerHeight - height - 4, rect.top + (resize ? 0 : dy)),
          ),
          width,
          right: "auto",
          bottom: "auto",
        });
      },
      onPointerUp: () => {
        start.current = null;
      },
    };
  }
  return { frame: slot ? null : frame, handle };
}
