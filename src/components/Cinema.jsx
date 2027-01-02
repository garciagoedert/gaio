"use client";
import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase";
const sdk = new Map();
export function load(twitch) {
  const name = twitch ? "Twitch" : "YT";
  if (window[name]?.Player) return Promise.resolve(window[name]);
  if (!sdk.has(name))
    sdk.set(
      name,
      new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = twitch
          ? "https://player.twitch.tv/js/embed/v1.js"
          : "https://www.youtube.com/iframe_api";
        const deadline = Date.now() + 16000;
        const poll = setInterval(() => {
          if (window[name]?.Player) {
            clearInterval(poll);
            resolve(window[name]);
          } else if (Date.now() > deadline) {
            clearInterval(poll);
            sdk.delete(name);
            reject(Error("Player indisponível"));
          }
        }, 100);
        document.head.appendChild(script);
      }),
    );
  return sdk.get(name);
}
export default function Cinema({ video }) {
  const container = useRef(null);
  const [status, set] = useState("Conectando…");
  const { post, host, login, id } = video;
  useEffect(() => {
    let player,
      ready = false,
      dead = false,
      latest,
      previous,
      playing = false,
      queue = Promise.resolve();
    const el = container.current,
      target = document.createElement("div");
    target.id = "cinema-" + crypto.randomUUID();
    el.appendChild(target);
    function send(force = false) {
      if (dead || !ready || !host) return;
      const seconds = login ? 0 : Math.max(0, player.getCurrentTime() || 0);
      const now = Date.now();
      if (!force && previous && previous.playing === playing) {
        const drift = Math.abs(
          seconds -
            previous.seconds -
            (playing ? (now - previous.now) / 1000 : 0),
        );
        if ((login || drift < 1.3) && (!playing || now - previous.now < 20000))
          return;
      }
      previous = { now, seconds, playing };
      const row = { post, seconds, playing };
      queue = queue.then(async () => {
        if (dead) return;
        const { error } = await supabase
          .from("hub_cinema")
          .upsert(row, { onConflict: "post" });
        if (!dead) {
          set(error ? "Falha ao sincronizar" : "Você controla");
          if (error) previous = null;
        }
      });
    }
    function align(initial = false) {
      if (dead || !ready || (host && !initial) || !latest) return;
      const delta = latest.playing
        ? Math.max(0, (Date.now() - Date.parse(latest.touched)) / 1000)
        : 0;
      if (!login) {
        const desired = Math.min(
          player.getDuration() || Infinity,
          latest.seconds + delta,
        );
        if (Math.abs(player.getCurrentTime() - desired) > 1.5)
          player.seekTo(desired, true);
      }
      if (latest.playing !== playing) {
        if (latest.playing) login ? player.play() : player.playVideo();
        else login ? player.pause() : player.pauseVideo();
      }
      if (!host)
        set(
          latest.playing
            ? playing
              ? "Em sincronia"
              : "Clique em reproduzir"
            : "Sessão pausada",
        );
    }
    function receive(row) {
      if (dead || !row?.touched || (latest && row.touched < latest.touched))
        return;
      latest = row;
      align();
    }
    async function refresh() {
      const { data, error } = await supabase
        .from("hub_cinema")
        .select("*")
        .eq("post", post)
        .maybeSingle();
      if (dead) return;
      if (error) {
        set("Sem conexão");
        return;
      }
      if (data) receive(data);
      else if (!host && !latest) set("Aguardando anfitrião");
    }
    function change(value) {
      playing = value;
      if (ready && host) send(true);
    }
    function start() {
      if (dead) return;
      ready = true;
      set(host ? "Você controla" : "Aguardando anfitrião");
      if (latest) align(true);
      else if (host) send(true);
    }
    const channel = !host
      ? supabase
          .channel("cinema-" + post)
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "hub_cinema",
              filter: "post=eq." + post,
            },
            (e) => receive(e.new),
          )
          .subscribe((s) => {
            if (s === "SUBSCRIBED") refresh();
          })
      : null;
    Promise.all([load(!!login), refresh()])
      .then(([api]) => {
        if (dead) return;
        if (login) {
          player = new api.Player(target.id, {
            channel: login,
            width: "100%",
            height: "100%",
            parent: [location.hostname],
            autoplay: false,
          });
          player.addEventListener(api.Player.READY, start);
          player.addEventListener(api.Player.PLAYING, () => change(true));
          player.addEventListener(api.Player.PAUSE, () => change(false));
          player.addEventListener(api.Player.ENDED, () => change(false));
        } else {
          player = new api.Player(target, {
            videoId: id,
            width: "100%",
            height: "100%",
            host: "https://www.youtube-nocookie.com",
            playerVars: { playsinline: 1, origin: location.origin },
            events: {
              onReady: start,
              onError: () => {
                if (!dead) set("Vídeo indisponível");
              },
              onStateChange: (e) => {
                if (e.data === 1) change(true);
                else if ([0, 2].includes(e.data)) change(false);
              },
            },
          });
        }
      })
      .catch(() => {
        if (!dead) set("Player indisponível");
      });
    const timer = setInterval(() => (host ? send() : align()), 1000);
    const fallback = !host && setInterval(refresh, 30000);
    return () => {
      dead = true;
      clearInterval(timer);
      clearInterval(fallback);
      if (channel) supabase.removeChannel(channel);
      player?.destroy?.();
      el.replaceChildren();
    };
  }, [post, host, id, login]);
  return (
    <>
      <div
        ref={container}
        style={{
          width: "100%",
          aspectRatio: "16 / 9",
          minHeight: login ? 300 : undefined,
        }}
      />
      <div
        style={{
          fontSize: 12,
          padding: "5px 10px",
          background: "#203351",
          color: "white",
        }}
      >
        Cinema · {status}
      </div>
    </>
  );
}
