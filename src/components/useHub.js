import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase";

export function mediaLink(raw) {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:") return null;
    const host = url.hostname.replace(/^www\./, "");
    const [, path, item] = url.pathname.split("/");
    if (host === "twitch.tv" && /^[a-z0-9_]{2,25}$/i.test(path))
      return { login: path, url: "https://www.twitch.tv/" + path };
    const id =
      host === "youtu.be"
        ? path
        : host === "youtube.com"
          ? path === "watch"
            ? url.searchParams.get("v")
            : ["live", "shorts"].includes(path)
              ? item
              : null
          : null;
    if (/^[\w-]{11}$/.test(id || ""))
      return { id, url: "https://www.youtube.com/watch?v=" + id };
  } catch {}
  return null;
}

export default function useHub(id, social, selection, call) {
  const key = "gaio.social.v1." + id;
  const [state, set] = useState(null);
  const [warning, warn] = useState("");
  const last = useRef({});
  useEffect(() => {
    last.current = {};
    warn("");
    let data = {};
    try {
      if (id) data = JSON.parse(localStorage.getItem(key) || "{}");
    } catch {}
    set({ key, data });
    function sync(event) {
      if (event.key !== key) return;
      try {
        set({ key, data: JSON.parse(event.newValue || "{}") });
      } catch {}
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [key]);
  const data = state?.key === key ? state.data : {};
  function update(patch) {
    if (!id || state?.key !== key) return;
    const next = { ...data, ...patch };
    try {
      localStorage.setItem(key, JSON.stringify(next));
      set({ key, data: next });
    } catch {
      warn("Sem espaço para salvar neste dispositivo.");
    }
  }
  const game = social.activity?.shared?.game;
  const video = selection?.source?.endsWith("hub") ? null : selection?.video;
  const url = mediaLink(video?.url)?.url;
  useEffect(() => {
    if (
      !id ||
      !social.remote ||
      social.mode === "offline" ||
      state?.key !== key
    )
      return;
    for (const [kind, value, body] of [
      ["game", game, "Comecei a jogar " + game],
      ["video", url, "Abri " + (video?.title || "um vídeo")],
      ["call", call, "Entrei em uma chamada de voz"],
    ]) {
      if (!value || !data[kind]) {
        last.current[kind] = null;
        continue;
      }
      if (last.current[kind] === value) continue;
      last.current[kind] = value;
      const stamp = key + ".last." + kind;
      if (Date.now() - Number(localStorage.getItem(stamp) || 0) < 600000)
        continue;
      localStorage.setItem(stamp, String(Date.now()));
      supabase.auth.getSession().then(async ({ data: auth }) => {
        if (
          auth.session?.user.id !== id ||
          last.current[kind] !== value ||
          JSON.parse(localStorage.getItem(key) || "{}")[kind] !== true
        )
          return;
        const { error } = await supabase.from("hub_posts").insert({
          kind,
          body: body.slice(0, 400),
          details: kind === "video" ? { url } : kind === "game" ? { game } : {},
          expires_at: new Date(Date.now() + 3600000).toISOString(),
        });
        if (error) warn("Não foi possível compartilhar a atividade.");
      });
    }
  }, [game, url, call, data, id, key, social.mode, social.remote, state?.key]);
  const saved = data.saved || [];
  function bookmark(item) {
    const link = mediaLink(item.url);
    if (!link) return;
    update({
      saved: saved.some((x) => x.url === link.url)
        ? saved.filter((x) => x.url !== link.url)
        : [{ ...link, title: item.title }, ...saved].slice(0, 100),
    });
  }
  return { data, update, warning, bookmark, saved };
}
