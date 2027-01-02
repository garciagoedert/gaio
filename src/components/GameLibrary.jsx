"use client";
import { useState, useEffect, useRef } from "react";
import { Heart, ArrowLeft, Star } from "lucide-react";
import { supabase } from "../lib/supabase";
import { games, findGame } from "./games";
import "./games.css";
import { trailers } from "./catalog";

const shelves = ["Quero jogar", "Jogando", "Zerei", "Parei"];
function GameLives({ gameTitle, friends = [], live = {}, message }) {
  const [streams, setStreams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(null);
  const [gaioLives, setGaioLives] = useState([]);
  const [ytVideos, setYtVideos] = useState([]);
  const [activeYt, setActiveYt] = useState(null);
  const ytPlayerRef = useRef(null);

  function showVideo(video) {
    setActiveYt(video);
    requestAnimationFrame(() => {
      ytPlayerRef.current?.scrollIntoView({
        block: "start",
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      });
    });
  }

  useEffect(() => {
    let mounted = true;
    const controller = new AbortController();
    setLoading(true);
    setActive(null);
    setActiveYt(null);

    const cleanTitle = (gameTitle || "").replace(/\s*·\s*#\d+$/, "").trim();
    fetch(`/api/games/streams?game=${encodeURIComponent(cleanTitle)}`, {
      signal: controller.signal,
    })
      .then((r) => (r.ok ? r.json() : { streams: [] }))
      .then((data) => {
        if (mounted) setStreams(Array.isArray(data.streams) ? data.streams : []);
      })
      .catch(() => {
        if (mounted) setStreams([]);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    fetch(`/api/youtube?q=${encodeURIComponent(cleanTitle + " gameplay")}&limit=8`, {
      signal: controller.signal,
    })
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data) => {
        if (mounted) setYtVideos(Array.isArray(data.items) ? data.items : []);
      })
      .catch(() => {
        if (mounted) setYtVideos([]);
      });

    // Public Gaio communities related to this game
    (async () => {
      try {
        const { data } = await supabase
          .from("servers")
          .select("id,name,description,is_public")
          .eq("is_public", true)
          .ilike("name", `%${cleanTitle.slice(0, 32)}%`)
          .limit(6);
        if (mounted && Array.isArray(data)) setGaioLives(data);
      } catch {
        if (mounted) setGaioLives([]);
      }
    })();

    return () => {
      mounted = false;
      controller.abort();
    };
  }, [gameTitle]);

  const friendsPlaying = friends.filter(
    (f) =>
      live[f.id]?.game?.toLowerCase() ===
      (gameTitle || "").replace(/\s*·\s*#\d+$/, "").trim().toLowerCase(),
  );

  const parent =
    typeof window !== "undefined" ? window.location.hostname : "gaio.app";

  return (
    <section className="gg-lives">
      <h2>🔴 Lives agora</h2>

      {(friendsPlaying.length > 0 || gaioLives.length > 0) && (
        <div className="gg-lives-block">
          <h3>No Gaio</h3>
          <div className="gg-lives-grid">
            {friendsPlaying.map((f) => (
              <div key={"f-" + f.id} className="gg-live-card gg-live-gaio">
                <div className="gg-live-meta">
                  <strong>{f.name}</strong>
                  <span>Jogando agora no Gaio</span>
                </div>
                {message && (
                  <button className="gg-action" onClick={() => message(f)}>
                    Conversar
                  </button>
                )}
              </div>
            ))}
            {gaioLives.map((s) => (
              <div key={"s-" + s.id} className="gg-live-card gg-live-gaio">
                <div className="gg-live-meta">
                  <strong>{s.name}</strong>
                  <span>{s.description || "Comunidade pública no Gaio"}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="gg-lives-block">
        <h3>Na Twitch</h3>
        {active && (
          <div className="gg-live-player">
            <iframe
              title={`Live de ${active.name}`}
              src={`https://player.twitch.tv/?channel=${encodeURIComponent(active.login)}&parent=${encodeURIComponent(parent)}&autoplay=true`}
              allowFullScreen
            />
            <div className="gg-live-player-bar">
              <span>
                <strong>{active.name}</strong> · {active.title}
              </span>
              <div>
                <a
                  href={`https://www.twitch.tv/${encodeURIComponent(active.login)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Abrir na Twitch ↗
                </a>
                <button onClick={() => setActive(null)}>Fechar player</button>
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <p className="gg-muted">Buscando lives da Twitch…</p>
        ) : streams.length === 0 ? (
          <p className="gg-muted">
            Nenhuma live encontrada para este jogo agora.
          </p>
        ) : (
          <div className="gg-lives-grid">
            {streams.map((s) => (
              <button
                key={s.id}
                className="gg-live-card"
                onClick={() => setActive(s)}
              >
                {s.thumbnail && (
                  <img
                    src={s.thumbnail}
                    alt={s.title}
                    loading="lazy"
                    className="gg-live-thumb"
                  />
                )}
                <div className="gg-live-meta">
                  <strong>
                    {s.name}{" "}
                    <span className="gg-live-badge">
                      ● {s.viewers.toLocaleString("pt-BR")}
                    </span>
                  </strong>
                  <span>{s.title}</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {ytVideos.length > 0 && (
        <div className="gg-lives-block">
          <h3>No YouTube</h3>
          {activeYt && (
            <div ref={ytPlayerRef} style={{ scrollMarginTop: 12 }} className="gg-live-player">
              <iframe
                title={activeYt.title}
                src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(activeYt.id)}?autoplay=1`}
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
              <div className="gg-live-player-bar">
                <span><strong>{activeYt.title}</strong></span>
                <div>
                  <a href={activeYt.url} target="_blank" rel="noreferrer">
                    Abrir no YouTube ↗
                  </a>
                  <button onClick={() => setActiveYt(null)}>Fechar player</button>
                </div>
              </div>
            </div>
          )}
          <div className="gg-lives-grid">
            {ytVideos.map((v) => (
              <button
                key={v.id}
                className="gg-live-card"
                onClick={() => showVideo(v)}
              >
                {v.thumbnail && (
                  <img
                    src={v.thumbnail}
                    alt={v.title}
                    loading="lazy"
                    className="gg-live-thumb"
                  />
                )}
                <div className="gg-live-meta">
                  <strong>{v.title}</strong>
                  <span>{v.isLive ? "🔴 AO VIVO · " : ""}{v.channel}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function GameMedia({ data, name, open, media = {}, catalog = [] }) {
  const [play, setPlay] = useState(false);
  if (!data) return null;
  return (
    <section className="gg-media">
      {data.video &&
        (play ? (
          <iframe
            title={"Trailer de " + name}
            src={"https://www.youtube-nocookie.com/embed/" + data.video}
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <button className="gg-action" onClick={() => setPlay(true)}>
            ▶ Ver trailer
          </button>
        ))}
      {data.video && play && (
        <a
          href={"https://www.youtube.com/watch?v=" + data.video}
          target="_blank"
          rel="noreferrer"
        >
          Abrir no YouTube ↗
        </a>
      )}
      <div>
        {data.shots.map((url, i) => (
          <a key={url} href={url} target="_blank" rel="noreferrer">
            <img
              src={url}
              loading="lazy"
              alt={name + " · captura " + (i + 1)}
              onError={(e) => (e.currentTarget.hidden = true)}
            />
          </a>
        ))}
      </div>
      {data.related.length > 0 && (
        <>
          <h2>Jogos semelhantes</h2>
          <div className="gg-grid">
            {data.related.map((title) => {
              const g = catalog.find((item) => item.name === title) || {
                name: title,
                genre: "",
                color: "#3164ce",
                index: title.length,
              };
              return (
                <button key={title} onClick={() => open(title)}>
                  <Cover game={g} src={media[title]?.cover} />
                  <span>{title.replace(/ · #\d+$/, "")}</span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
function Cover({ game: g, src }) {
  const [failed, fail] = useState(null);
  if (src && src !== failed)
    return (
      <div className="gg-cover">
        <img alt={g.name} src={src} loading="lazy" onError={() => fail(src)} />
      </div>
    );
  return (
    <div
      className="gg-cover"
      style={{ "--ink": g.color, "--angle": g.index * 37 + 12 + "deg" }}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 200 240"
        preserveAspectRatio="xMidYMid slice"
      >
        <g
          transform={`rotate(${g.index * 23} 100 100)`}
          fill="none"
          stroke="white"
        >
          {Array.from({ length: 14 }, (_, i) => (
            <rect
              key={i}
              x={10 + i * 4}
              y={10 + i * 4}
              width={180 - i * 8}
              height={180 - i * 8}
              rx={[9, 90, 32][g.index % 3]}
              transform={`rotate(${i * (g.index + 3)} 100 100) translate(${i * 1.7} ${-i * 2})`}
              opacity={0.18 + i * 0.043}
              strokeWidth={i % 4 === 0 ? 4 : 1}
            />
          ))}
        </g>
      </svg>
      <strong>{g.name.replace(/ · #\d+$/, "")}</strong>
    </div>
  );
}
function Reviews({ game, user }) {
  const [rows, setRows] = useState([]),
    [rating, rate] = useState(0),
    [body, write] = useState(""),
    [state, set] = useState("loading"),
    [revision, reload] = useState(0);
  const mine = rows.find((r) => r.user_id === user.id);
  useEffect(() => {
    let active = true;
    async function load() {
      const query = () =>
        supabase
          .from("game_reviews")
          .select("user_id,rating,body,profiles(display_name)")
          .eq("game", game);
      const [latest, own] = await Promise.all([
        query().order("created_at", { ascending: false }).limit(50),
        query().eq("user_id", user.id).maybeSingle(),
      ]);
      if (!active) return;
      if (latest.error || own.error) {
        set("failed");
        return;
      }
      setRows([
        ...(own.data ? [own.data] : []),
        ...latest.data.filter((r) => r.user_id !== user.id),
      ]);
      rate(own.data?.rating || 0);
      write(own.data?.body || "");
      set("");
    }
    load().catch(() => active && set("failed"));
    return () => {
      active = false;
    };
  }, [game, user.id, revision]);
  async function save(remove) {
    set("saving");
    try {
      const table = supabase.from("game_reviews");
      const { error } = await (remove
        ? table.delete().eq("game", game).eq("user_id", user.id)
        : table.upsert({ game, user_id: user.id, rating, body: body.trim() }));
      if (error) throw error;
      set("loading");
      reload((v) => v + 1);
    } catch {
      set("error");
    }
  }
  return (
    <section>
      <h2>Avaliações da galera</h2>
      {state === "failed" ? (
        <p role="alert">
          Avaliações indisponíveis.{" "}
          <button onClick={() => reload((v) => v + 1)}>Tentar novamente</button>
        </p>
      ) : state === "loading" ? (
        <p>Carregando…</p>
      ) : (
        <>
          <fieldset disabled={state === "saving"}>
            <legend>
              Sua avaliação fica visível para quem tem conta no Gaio.
            </legend>
            {Array.from({ length: 5 }, (_, i) => (
              <button
                className="gg-star"
                key={i}
                aria-label={`Nota ${i + 1}`}
                aria-pressed={rating === i + 1}
                onClick={() => rate(i + 1)}
              >
                <Star fill={i < rating ? "currentColor" : "none"} size={22} />
              </button>
            ))}
            <textarea
              aria-label="Sua avaliação"
              placeholder="O que você diria para quem vai jogar pela primeira vez?"
              maxLength={1200}
              value={body}
              onChange={(e) => write(e.target.value)}
            />
            <button
              className="gg-action"
              disabled={!rating || !body.trim()}
              onClick={() => save(false)}
            >
              {mine ? "Atualizar avaliação" : "Publicar avaliação"}
            </button>
            {mine && (
              <button
                onClick={() =>
                  window.confirm("Excluir sua avaliação?") && save(true)
                }
              >
                Excluir
              </button>
            )}
            {state === "error" && (
              <p role="alert">Não foi possível salvar. Tente novamente.</p>
            )}
          </fieldset>
          {!rows.length && <p>Seja a primeira pessoa a avaliar este jogo.</p>}
          {rows.map((r) => (
            <article key={r.user_id}>
              <b>
                {r === mine ? "Você" : r.profiles?.display_name || "Jogador"}
              </b>{" "}
              · {"★".repeat(r.rating)}
              <p>{r.body}</p>
            </article>
          ))}
        </>
      )}
    </section>
  );
}
export default function GameLibrary({
  user,
  friends,
  live,
  name,
  open,
  message,
}) {
  const [q, search] = useState(""),
    [genre, filter] = useState(""),
    [tab, select] = useState("Todos"),
    [collection, update] = useState({}),
    [status, set] = useState("loading");
  const [media, updateMedia] = useState({});
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/games/media", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : {}))
      .then((data) => {
        if (data && !controller.signal.aborted) updateMedia(data);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  const [limit, more] = useState(25);
  const [remote, show] = useState([]);
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState(false);
  const [end, finish] = useState(false);
  const enabled = Object.keys(media).length > 0;
  useEffect(() => {
    more(24);
    show([]);
    setPage(0);
    finish(false);
  }, [q, tab, genre]);
  useEffect(() => {
    if (!enabled || tab !== "Todos" || (!page && q.trim().length < 2)) {
      setBusy(false);
      return;
    }
    const controller = new AbortController();
    setBusy(true);
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          "/api/games/media?" + new URLSearchParams({ q: q.trim(), page }),
          { signal: controller.signal },
        );
        const data = await response.json();
        if (controller.signal.aborted) return;
        updateMedia((old) => ({ ...old, ...data }));
        show((old) => [...new Set([...old, ...Object.keys(data)])]);
        finish(Object.keys(data).length < 24 || page >= 100);
      } catch {
        if (!controller.signal.aborted) finish(true);
      } finally {
        if (!controller.signal.aborted) setBusy(false);
      }
    }, 450);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [enabled, q, page, tab, genre]);
  const catalog = [
    ...games,
    ...[...new Set([...remote, ...Object.keys(collection), name])]
      .filter((k) => k && !findGame(k) && / · #\d+$/.test(k))
      .map((k, i) => ({
        name: k,
        genre: media[k]?.genres?.[0] || "Outros",
        description: media[k]?.summary || "",
        color: "#3164ce",
        index: i,
      })),
  ];
  const info = media[name];
  useEffect(() => {
    const id = name?.match(/ · #(\d+)$/)?.[1];
    if (!enabled || !id || info) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/api/games/media?id=" + id, {
          signal: controller.signal,
        });
        const data = await response.json();
        const key = Object.keys(data).find((k) => k.endsWith(" · #" + id));
        if (key && !controller.signal.aborted)
          updateMedia((old) => ({ ...old, [name]: data[key] }));
      } catch {
        /* Keep saved titles available offline. */
      }
    }, 400);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [enabled, name, info]);
  const game = catalog.find((g) => g.name === name);
  const related = info?.related?.length
    ? info.related
    : games
        .filter((g) => g.genre === game?.genre && g.name !== name)
        .slice(0, 4)
        .map((g) => g.name);
  const video = trailers[name] || info?.video;
  const playing = (g) =>
    friends.filter(
      (f) =>
        live[f.id]?.game?.toLowerCase() ===
        (media[g.name]?.title || g.name).toLowerCase(),
    );
  useEffect(() => {
    let active = true;
    async function load() {
      const { data, error } = await supabase
        .from("game_library")
        .select("game,shelf,favorite")
        .eq("user_id", user.id);
      if (error) throw error;
      if (active) {
        update(Object.fromEntries(data.map((row) => [row.game, row])));
        set("");
      }
    }
    load().catch(() => active && set("failed"));
    return () => {
      active = false;
    };
  }, [user.id]);
  const item = collection[name] || {};
  async function change(patch) {
    const row = {
      user_id: user.id,
      game: name,
      favorite: false,
      shelf: null,
      ...item,
      ...patch,
    };
    set("saving");
    try {
      const table = supabase.from("game_library");
      const { error } = await (row.favorite || row.shelf
        ? table.upsert(row)
        : table.delete().eq("user_id", user.id).eq("game", name));
      if (error) throw error;
      update((prev) => ({ ...prev, [name]: row }));
      set("");
    } catch {
      set("error");
    }
  }
  const visible = catalog.filter((g) => {
    const saved = collection[g.name];
    return (
      (!genre || genre === g.genre) &&
      (remote.includes(g.name) ||
        g.name.toLowerCase().includes(q.trim().toLowerCase())) &&
      (tab === "Todos" ||
        (tab === "Amigos jogando"
          ? playing(g).length
          : tab === "Favoritos"
            ? saved?.favorite
            : tab === "Minha coleção"
              ? saved?.favorite || saved?.shelf
              : saved?.shelf === tab))
    );
  });
  return (
    <div className="gg" key={name || "list"}>
      <div>
        {Object.keys(media).length > 0 && (
          <a
            className="gg-credit"
            href={info?.url || "https://www.igdb.com/"}
            target="_blank"
            rel="noreferrer"
          >
            Dados e imagens via IGDB.com ↗
          </a>
        )}
        {status === "failed" && (
          <p role="alert">
            Coleção indisponível. Você ainda pode explorar os jogos.
          </p>
        )}
        {status === "error" && (
          <p role="alert">Não foi possível atualizar sua coleção.</p>
        )}
        {game ? (
          <>
            <button onClick={() => open(null)}>
              <ArrowLeft size={16} /> Biblioteca de jogos
            </button>
            {info?.banner && (
              <img
                className="gg-banner"
                src={info.banner}
                alt=""
                onError={(e) => (e.currentTarget.hidden = true)}
              />
            )}
            <section className="gg-detail">
              <Cover game={game} src={info?.cover} />
              <div>
                <small>{game.genre}</small>
                <h1>{info?.title || name}</h1>
                {info && (
                  <p>
                    {[info.studio, info.year, ...info.genres]
                      .filter(Boolean)
                      .join(" · ")}
                    <br />
                    {info.platforms.join(" · ")}
                  </p>
                )}
                <p>{game.description}</p>
                {info?.modes?.length > 0 && (
                  <p>Modos de jogo · {info.modes.join(" · ")}</p>
                )}
                {info?.summary && info.summary !== game.description && (
                  <details>
                    <summary>Sinopse do IGDB</summary>
                    <p>{info.summary}</p>
                  </details>
                )}
                {!video && (
                  <a
                    href={
                      "https://www.youtube.com/results?search_query=" +
                      encodeURIComponent(
                        (info?.title || name) + " official game trailer",
                      )
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    Buscar trailer no YouTube ↗
                  </a>
                )}
                <fieldset disabled={!!status && status !== "error"}>
                  <legend>Minha coleção · privada</legend>
                  <select
                    aria-label="Minha lista"
                    value={item.shelf || ""}
                    onChange={(e) => change({ shelf: e.target.value || null })}
                  >
                    <option value="">Fora das listas</option>
                    {shelves.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                  <button
                    aria-pressed={!!item.favorite}
                    onClick={() => change({ favorite: !item.favorite })}
                  >
                    <Heart
                      size={16}
                      fill={item.favorite ? "currentColor" : "none"}
                    />{" "}
                    Favorito
                  </button>
                </fieldset>
                {playing(game).map((f) => (
                  <button key={f.id} onClick={() => message(f)}>
                    {f.name} está jogando · Conversar
                  </button>
                ))}
              </div>
            </section>
            <GameMedia
              key={"media" + name}
              data={{ shots: info?.shots || [], video, related }}
              name={name}
              open={open}
              media={media}
              catalog={catalog}
            />
            <GameLives
              key={"lives" + name}
              gameTitle={info?.title || name}
              friends={friends}
              live={live}
              message={message}
            />
            <Reviews key={name} user={user} game={name} />
          </>
        ) : (
          <>
            <small>GAIO GAMES</small>
            <h1>Biblioteca de jogos</h1>
            <div className="gg-tools">
              <input
                type="search"
                placeholder="Buscar jogo"
                aria-label="Buscar jogo"
                value={q}
                onChange={(e) => search(e.target.value)}
              />
              <select
                aria-label="Gênero"
                value={genre}
                onChange={(e) => filter(e.target.value)}
              >
                <option value="">Todos os gêneros</option>
                {[...new Set(catalog.map((g) => g.genre))].sort().map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
            {[
              "Todos",
              "Amigos jogando",
              "Minha coleção",
              "Favoritos",
              ...shelves,
            ].map((s) => (
              <button
                key={s}
                aria-pressed={tab === s}
                onClick={() => select(s)}
              >
                {s}
              </button>
            ))}
            <div className="gg-grid">
              {visible.slice(0, limit).map((g) => (
                <button key={g.name} onClick={() => open(g.name)}>
                  <Cover game={g} src={media[g.name]?.cover} />
                  <span>
                    {collection[g.name]?.favorite ? "♥ " : ""}
                    {collection[g.name]?.shelf || g.genre}
                    {playing(g).length > 0 && " · Amigos online"}
                  </span>
                </button>
              ))}
            </div>
            {busy && <p>Consultando IGDB…</p>}
            {limit < visible.length ? (
              <div style={{ marginTop: 20, display: "flex", justifyContent: "center" }}>
                <button onClick={() => more(limit + 25)}>Ver mais jogos</button>
              </div>
            ) : enabled &&
              !end &&
              !busy &&
              tab === "Todos" &&
              !genre &&
              q.trim().length !== 1 ? (
              <div style={{ marginTop: 20, display: "flex", justifyContent: "center" }}>
                <button
                  onClick={() => {
                    setPage(page + 1);
                    more(limit + 25);
                  }}
                >
                  Explorar mais no IGDB
                </button>
              </div>
            ) : null}
            {!busy && !visible.length && (
              <p>
                {status === "loading"
                  ? "Carregando…"
                  : "Nenhum jogo nesta seleção."}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
