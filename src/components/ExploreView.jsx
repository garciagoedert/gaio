"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import {
  Search,
  Sparkles,
  Megaphone,
  Mic,
  UserPlus,
  Shield,
  ArrowUpRight,
  Check,
  BadgeCheck,
  Compass,
} from "lucide-react";
import { loadExploreServers, joinServer, boostCommunity } from "../lib/gaioApi";
import { BrazilMascot } from "./Mascots";

const CATEGORIES = [
  { id: "all", label: "Início" },
  { id: "gamer", label: "Gamer" },
  { id: "musica", label: "Música" },
  { id: "entretenimento", label: "Entretenimento" },
  { id: "tecnologia", label: "Tecnologia" },
  { id: "educacao", label: "Educação" },
  { id: "noticias", label: "Notícias" },
];

const CATEGORY_CONFIG = {
  all: {
    title: "Encontre sua comunidade no Gaio",
    subtitle: "Há sempre um lugar para você, seja para jogar, ouvir música, conversar ou aprender.",
    streams: ["Minecraft", "VALORANT"],
    streamLabel: "Twitch · Brasil",
  },
  gamer: {
    title: "Mundo Gamer no Gaio",
    subtitle: "Lives em tempo real, jogos em alta, avaliações e comunidades para jogar junto.",
    streams: ["VALORANT", "Minecraft", "League of Legends"],
    streamLabel: "Games · Twitch",
  },
  musica: {
    title: "Música ao vivo e em grupo",
    subtitle: "Descubra lives musicais, veja o que seus amigos estão ouvindo e entre em comunidades.",
    streams: ["Music"],
    streamLabel: "Música · Twitch",
  },
  entretenimento: {
    title: "Entretenimento e conversa",
    subtitle: "Lives de IRL, bate-papo, cultura pop e comunidades para passar o tempo.",
    streams: ["Just Chatting"],
    streamLabel: "Just Chatting · Twitch",
  },
  tecnologia: {
    title: "Tecnologia e desenvolvimento",
    subtitle: "Lives de código, desenvolvimento de jogos, IA e comunidades tech.",
    streams: ["Software and Game Development"],
    streamLabel: "Dev & Tech · Twitch",
  },
  educacao: {
    title: "Educação, ciência e estudo",
    subtitle: "Salas abertas, lives de ciência e comunidades para aprender em grupo.",
    streams: ["Science & Technology"],
    streamLabel: "Ciência & Estudo · Twitch",
  },
  noticias: {
    title: "Mundo & Notícias",
    subtitle: "Em breve, integração oficial com o parceiro Trilha News direto no Gaio.",
    streams: ["Just Chatting"],
    streamLabel: "Destaques · Twitch",
  },
};

const NEWS_CARDS = [
  {
    id: "n-1",
    tag: "NOVIDADE",
    tagColor: "#00D26A",
    title: "Upload de ícone e banner",
    description:
      "Personalize sua comunidade enviando imagens direto do computador com compressão automática e preview ao vivo.",
    icon: Sparkles,
  },
  {
    id: "n-2",
    tag: "COMUNIDADE",
    tagColor: "#1D7BFF",
    title: "Convites por @username",
    description:
      "Chame amigos pelo @username ou compartilhe o código da sala para crescer comunidades públicas e privadas.",
    icon: UserPlus,
  },
  {
    id: "n-3",
    tag: "SEGURANÇA",
    tagColor: "#FFD60A",
    title: "Cargos e permissões de Dono",
    description:
      "Crie cargos coloridos com flag de administrador. Apenas o Dono edita as configurações e canais da comunidade.",
    icon: Shield,
  },
  {
    id: "n-4",
    tag: "VOZ & VÍDEO",
    tagColor: "#A855F7",
    title: "Canais de voz com LiveKit",
    description:
      "Calls de baixa latência integradas direto ao navegador para reunir sua comunidade sem sair do Gaio.",
    icon: Mic,
  },
];

const SPONSORS = [
  {
    id: "sp-1",
    name: "Espaço disponível para patrocinador",
    category: "Parceiro Fundador",
    description:
      "Destaque sua marca, produto ou comunidade para todos os usuários do Gaio na aba Explorar.",
    accent: "#FFD60A",
    cta: "Saiba mais",
  },
  {
    id: "sp-2",
    name: "Quer anunciar no Gaio?",
    category: "Patrocínio",
    description:
      "Espaço preparado para campanhas, lançamentos e parcerias estratégicas conforme a plataforma cresce.",
    accent: "#00D26A",
    cta: "Reservar espaço",
  },
];

export default function ExploreView({
  user,
  friends = [],
  live = {},
  onMessage,
  onOpenGame,
  joinedServerIds = [],
  onJoined,
  onOpenServer,
  initialSection = "all",
}) {
  const [servers, setServers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [error, setError] = useState("");
  const [section, setSection] = useState(initialSection);
  const [liveStreams, setLiveStreams] = useState([]);
  const [trendingGames, setTrendingGames] = useState([]);
  const [newsItems, setNewsItems] = useState([]);
  const [newsLoading, setNewsLoading] = useState(false);
  const [ytItems, setYtItems] = useState([]);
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
    setSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    let alive = true;
    // Fetch trending games (IGDB covers)
    fetch("/api/games/media")
      .then((r) => (r.ok ? r.json() : {}))
      .then((data) => {
        if (!alive || !data || typeof data !== "object") return;
        const list = Object.entries(data)
          .filter(([, v]) => v && v.cover)
          .slice(0, 8)
          .map(([key, v]) => ({ key, title: v.title || key, cover: v.cover }));
        setTrendingGames(list);
      })
      .catch(() => {});

    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    const cfg = CATEGORY_CONFIG[category] || CATEGORY_CONFIG.all;
    const gamesList = cfg.streams || ["Minecraft"];
    setLiveStreams([]);
    Promise.all(
      gamesList.map((name) =>
        fetch(`/api/games/streams?game=${encodeURIComponent(name)}`)
          .then((r) => (r.ok ? r.json() : {}))
          .then((data) => (data.streams || []).slice(0, gamesList.length > 1 ? 4 : 8).map((s) => ({ ...s, game: name })))
          .catch(() => []),
      ),
    ).then((groups) => {
      if (!alive) return;
      const merged = groups.flat().sort((a, b) => (b.viewers || 0) - (a.viewers || 0));
      setLiveStreams(merged);
    });
    return () => {
      alive = false;
    };
  }, [category]);

  useEffect(() => {
    if (category !== "noticias") return;
    let alive = true;
    setNewsLoading(true);
    fetch("/api/news?limit=12")
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data) => {
        if (alive) setNewsItems(Array.isArray(data.items) ? data.items : []);
      })
      .catch(() => {
        if (alive) setNewsItems([]);
      })
      .finally(() => {
        if (alive) setNewsLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [category]);

  useEffect(() => {
    let alive = true;
    const ytQueryMap = {
      all: "games brasil gameplay",
      gamer: "gameplay brasil lancamentos jogos",
      musica: "musica ao vivo brasil",
      entretenimento: "entretenimento podcast brasil",
      tecnologia: "tecnologia programacao ia brasil",
      educacao: "ciencia educacao curiosidades brasil",
      noticias: "noticias brasil hoje",
    };
    setActiveYt(null);
    fetch(`/api/youtube?q=${encodeURIComponent(ytQueryMap[category] || ytQueryMap.all)}&limit=8`)
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data) => {
        if (alive) setYtItems(Array.isArray(data.items) ? data.items : []);
      })
      .catch(() => {
        if (alive) setYtItems([]);
      });
    return () => {
      alive = false;
    };
  }, [category]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    loadExploreServers()
      .then((list) => {
        if (alive) setServers(list);
      })
      .catch((err) => {
        if (alive) setError(err?.message || "Erro ao carregar comunidades.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const filteredServers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return servers.filter((s) => {
      const text = `${s.name || ""} ${s.description || ""}`.toLowerCase();
      const matchesQuery = !q || text.includes(q);
      const matchesCat =
        category === "all" ||
        (s.category && s.category.toLowerCase() === category) ||
        text.includes(category);
      return matchesQuery && matchesCat;
    });
  }, [servers, query, category]);

  async function handleJoin(srv) {
    const isMember = joinedServerIds.includes(srv.id);
    if (isMember && onOpenServer) {
      onOpenServer(srv.id);
      return;
    }
    if (!user?.id) return;
    setBusyId(srv.id);
    setError("");
    try {
      await joinServer(srv.id, user.id);
      if (onJoined) await onJoined(srv.id);
    } catch (err) {
      setError(err?.message || "Não foi possível entrar na comunidade.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleBoost(srv) {
    if (!user?.id) return;
    setBusyId(srv.id);
    setError("");
    try {
      const source = user?.isPlatformAdmin || user?.is_platform_admin ? "admin" : "xp";
      const res = await boostCommunity(srv.id, source);
      setServers((prev) =>
        prev.map((item) =>
          item.id === srv.id
            ? {
                ...item,
                boostCount: res?.boost_count ?? (item.boostCount || 0) + 1,
                boostLevel: res?.boost_level ?? item.boostLevel ?? 0,
              }
            : item
        )
      );
    } catch (err) {
      setError(err?.message || "Não foi possível impulsionar a comunidade.");
    } finally {
      setBusyId(null);
    }
  }

  const showCommunities = section === "all" || section === "communities";
  const showNews = section === "all" || section === "news";
  const showSponsors = section === "all" || section === "sponsors";

  return (
    <div
      style={{
        flex: 1,
        overflowY: "auto",
        display: "grid",
        alignContent: "start",
      }}
    >
      {/* Barra superior estilo Descubra + busca */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 14,
          flexWrap: "wrap",
          padding: "12px 24px",
          background:
            "linear-gradient(90deg, #1b2149 0%, #20295c 50%, #171d3d 100%)",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              background: "rgba(255,255,255,0.1)",
              color: "#fff",
              display: "grid",
              placeItems: "center",
              marginRight: 4,
            }}
          >
            <Compass size={15} />
          </div>
          {CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                style={{
                  background: "transparent",
                  border: "none",
                  borderBottom: active ? "2px solid #fff" : "2px solid transparent",
                  color: active ? "#fff" : "rgba(255,255,255,0.68)",
                  fontWeight: active ? 800 : 600,
                  fontSize: 13,
                  padding: "6px 10px",
                  cursor: "pointer",
                  transition: "color 0.15s ease",
                }}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            minWidth: 200,
            maxWidth: 260,
            flex: "1 1 200px",
            background: "rgba(0,0,0,0.32)",
            border: "1px solid rgba(255,255,255,0.14)",
            borderRadius: 8,
            padding: "6px 10px",
            color: "#fff",
          }}
        >
          <Search size={14} style={{ opacity: 0.7, flexShrink: 0 }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar"
            style={{
              width: "100%",
              background: "transparent",
              border: "none",
              outline: "none",
              color: "#fff",
              fontSize: 13,
            }}
          />
        </div>
      </div>

      {/* Hero Banner grande estilo Discord */}
      <section
        style={{
          position: "relative",
          minHeight: 196,
          flexShrink: 0,
          padding: "46px 28px 42px",
          backgroundImage:
            "linear-gradient(90deg, rgba(11,15,25,0.88) 0%, rgba(17,21,48,0.68) 55%, rgba(17,21,48,0.35) 100%), url('/explore-hero-bg.jpg')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          color: "#fff",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 10,
        }}
      >
        <h2
          style={{
            margin: 0,
            fontSize: "clamp(26px, 4vw, 40px)",
            fontWeight: 900,
            letterSpacing: "-0.02em",
            lineHeight: 1.05,
            maxWidth: 640,
            textTransform: "uppercase",
          }}
        >
          {(CATEGORY_CONFIG[category] || CATEGORY_CONFIG.all).title}
        </h2>
        <p
          style={{
            margin: 0,
            fontSize: 15,
            color: "rgba(255,255,255,0.8)",
            maxWidth: 540,
            lineHeight: 1.5,
          }}
        >
          {(CATEGORY_CONFIG[category] || CATEGORY_CONFIG.all).subtitle}
        </p>
      </section>

      {/* Conteúdo principal */}
      <div style={{ padding: "24px 28px 44px", display: "grid", gap: 30 }}>
        {error && <div className="media-error">{error}</div>}

        {/* Feed social dinâmico: Ao vivo + Amigos + Jogos em alta */}
        {section === "all" && (
          <>
            {(() => {
              const activeFriends = friends.filter((f) => live[f.id]?.game || live[f.id]?.music);
              if (!activeFriends.length) return null;
              return (
                <section style={{ display: "grid", gap: 12 }}>
                  <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900 }}>
                    👥 Acontecendo entre seus amigos
                  </h3>
                  <div style={{ display: "flex", gap: 12, overflowX: "auto", paddingBottom: 4 }}>
                    {activeFriends.map((f) => (
                      <div
                        key={f.id}
                        style={{
                          minWidth: 220,
                          padding: "12px 14px",
                          borderRadius: 12,
                          background: "var(--bg-elevated)",
                          border: "1px solid var(--border)",
                          display: "grid",
                          gap: 6,
                        }}
                      >
                        <strong style={{ fontSize: 13 }}>{f.name}</strong>
                        <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                          {live[f.id]?.game ? `🎮 ${live[f.id].game}` : `♫ ${live[f.id].music}`}
                        </span>
                        {onMessage && (
                          <button
                            onClick={() => onMessage(f)}
                            style={{
                              justifySelf: "start",
                              fontSize: 11,
                              padding: "4px 10px",
                              borderRadius: 8,
                              border: "1px solid var(--border)",
                              background: "transparent",
                              color: "#fff",
                              cursor: "pointer",
                            }}
                          >
                            Conversar
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              );
            })()}

            {liveStreams.length > 0 && (
              <section style={{ display: "grid", gap: 12 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                  <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900 }}>
                    🔴 Ao vivo agora
                  </h3>
                  <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                    {(CATEGORY_CONFIG[category] || CATEGORY_CONFIG.all).streamLabel}
                  </span>
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                    gap: 12,
                  }}
                >
                  {liveStreams.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => onOpenGame && onOpenGame(s.game)}
                      style={{
                        textAlign: "left",
                        padding: 0,
                        borderRadius: 12,
                        overflow: "hidden",
                        background: "var(--bg-elevated)",
                        border: "1px solid var(--border)",
                        color: "inherit",
                        cursor: "pointer",
                        display: "grid",
                      }}
                    >
                      {s.thumbnail && (
                        <img
                          src={s.thumbnail}
                          alt={s.title}
                          loading="lazy"
                          style={{ width: "100%", aspectRatio: "16 / 9", objectFit: "cover", display: "block" }}
                        />
                      )}
                      <div style={{ padding: "10px 12px", display: "grid", gap: 4 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 12 }}>
                          <strong style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {s.name}
                          </strong>
                          <span style={{ color: "#ff5b5b", fontWeight: 700, flexShrink: 0 }}>
                            ● {s.viewers.toLocaleString("pt-BR")}
                          </span>
                        </div>
                        <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{s.game}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {ytItems.length > 0 && (
              <section style={{ display: "grid", gap: 12 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                  <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900 }}>
                    ▶️ No YouTube
                  </h3>
                  <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                    Brasil · Em destaque
                  </span>
                </div>
                {activeYt && (
                  <div ref={ytPlayerRef} style={{ scrollMarginTop: 12, borderRadius: 12, overflow: "hidden", border: "1px solid var(--border)", background: "#000" }}>
                    <iframe
                      title={activeYt.title}
                      src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(activeYt.id)}?autoplay=1`}
                      allowFullScreen
                      referrerPolicy="strict-origin-when-cross-origin"
                      style={{ width: "100%", aspectRatio: "16 / 9", border: 0, display: "block" }}
                    />
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 12px", fontSize: 12, background: "var(--bg-elevated)" }}>
                      <strong>{activeYt.title}</strong>
                      <div style={{ display: "flex", gap: 10 }}>
                        <a href={activeYt.url} target="_blank" rel="noreferrer" style={{ color: "#7aa7ff" }}>
                          Abrir no YouTube ↗
                        </a>
                        <button onClick={() => setActiveYt(null)} style={{ background: "transparent", border: "none", color: "#fff", cursor: "pointer" }}>
                          Fechar
                        </button>
                      </div>
                    </div>
                  </div>
                )}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
                  {ytItems.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => showVideo(v)}
                      style={{
                        textAlign: "left",
                        padding: 0,
                        borderRadius: 12,
                        overflow: "hidden",
                        background: "var(--bg-elevated)",
                        border: "1px solid var(--border)",
                        color: "inherit",
                        cursor: "pointer",
                        display: "grid",
                      }}
                    >
                      {v.thumbnail && (
                        <img
                          src={v.thumbnail}
                          alt={v.title}
                          loading="lazy"
                          style={{ width: "100%", aspectRatio: "16 / 9", objectFit: "cover", display: "block" }}
                        />
                      )}
                      <div style={{ padding: "10px 12px", display: "grid", gap: 4 }}>
                        <strong style={{ fontSize: 12, lineHeight: 1.3, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                          {v.title}
                        </strong>
                        <span style={{ fontSize: 11, color: "var(--text-muted)" }}>
                          {v.isLive ? "🔴 AO VIVO · " : ""}{v.channel}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {category === "musica" && (
              <section style={{ display: "grid", gap: 14 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
                  <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900 }}>
                    🎧 Playlists no Spotify
                  </h3>
                  <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                    Player oficial · Brasil &amp; foco
                  </span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 12 }}>
                  {[
                    { id: "37i9dQZEVXbMXbN3EUUhlg", title: "Top 50 – Brasil" },
                    { id: "37i9dQZF1DWWQRwui0ExPn", title: "Lo-fi Beats" },
                    { id: "37i9dQZF1DWTkIwO2HDifB", title: "Funk Hits" },
                    { id: "37i9dQZF1DWTyiBJ6yEqeu", title: "Top Gaming Tracks" },
                  ].map((pl) => (
                    <iframe
                      key={pl.id}
                      title={pl.title}
                      src={`https://open.spotify.com/embed/playlist/${pl.id}?utm_source=generator&theme=0`}
                      width="100%"
                      height="152"
                      frameBorder="0"
                      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                      loading="lazy"
                      style={{ borderRadius: 12, display: "block", background: "var(--bg-elevated)" }}
                    />
                  ))}
                </div>
              </section>
            )}

            {category === "noticias" && (
              <section style={{ display: "grid", gap: 14 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900 }}>
                      📰 Últimas do Trilha News
                    </h3>
                    <span style={{ fontSize: 11, fontWeight: 800, color: "#00D26A", letterSpacing: "0.05em" }}>
                      PARCEIRO
                    </span>
                  </div>
                  <a
                    href="https://trilhanews.com"
                    target="_blank"
                    rel="noreferrer"
                    style={{ fontSize: 12, color: "#7aa7ff", textDecoration: "none" }}
                  >
                    trilhanews.com ↗
                  </a>
                </div>
                {newsLoading ? (
                  <p style={{ fontSize: 13, opacity: 0.7 }}>Carregando notícias do Trilha News…</p>
                ) : newsItems.length === 0 ? (
                  <p style={{ fontSize: 13, opacity: 0.7 }}>Nenhuma notícia disponível no momento.</p>
                ) : (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
                      gap: 14,
                    }}
                  >
                    {newsItems.map((n) => (
                      <a
                        key={n.id}
                        href={n.url}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          textDecoration: "none",
                          color: "inherit",
                          borderRadius: 12,
                          overflow: "hidden",
                          background: "var(--bg-elevated)",
                          border: "1px solid var(--border)",
                          display: "grid",
                        }}
                      >
                        {n.image && (
                          <img
                            src={n.image}
                            alt={n.title}
                            loading="lazy"
                            style={{ width: "100%", aspectRatio: "16 / 9", objectFit: "cover", display: "block" }}
                          />
                        )}
                        <div style={{ padding: "12px 14px", display: "grid", gap: 6 }}>
                          {n.category && (
                            <span style={{ fontSize: 11, fontWeight: 800, color: "#00D26A", textTransform: "uppercase" }}>
                              {n.category}
                            </span>
                          )}
                          <strong style={{ fontSize: 14, lineHeight: 1.3 }}>{n.title}</strong>
                          {n.summary && (
                            <span
                              style={{
                                fontSize: 12,
                                color: "var(--text-muted)",
                                display: "-webkit-box",
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: "vertical",
                                overflow: "hidden",
                              }}
                            >
                              {n.summary}
                            </span>
                          )}
                        </div>
                      </a>
                    ))}
                  </div>
                )}
              </section>
            )}

            {(category === "all" || category === "gamer") && trendingGames.length > 0 && (
              <section style={{ display: "grid", gap: 12 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                  <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900 }}>
                    🎮 Jogos em alta
                  </h3>
                  {onOpenGame && (
                    <button
                      onClick={() => onOpenGame(null)}
                      style={{
                        background: "transparent",
                        border: "none",
                        color: "#7aa7ff",
                        fontSize: 12,
                        cursor: "pointer",
                      }}
                    >
                      Ver biblioteca ↗
                    </button>
                  )}
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))",
                    gap: 12,
                  }}
                >
                  {trendingGames.map((g) => (
                    <button
                      key={g.key}
                      onClick={() => onOpenGame && onOpenGame(g.key)}
                      style={{
                        textAlign: "left",
                        padding: 0,
                        border: "none",
                        background: "transparent",
                        color: "inherit",
                        cursor: "pointer",
                        display: "grid",
                        gap: 6,
                      }}
                    >
                      <img
                        src={g.cover}
                        alt={g.title}
                        loading="lazy"
                        style={{
                          width: "100%",
                          aspectRatio: "3 / 4",
                          objectFit: "cover",
                          borderRadius: 10,
                          border: "1px solid var(--border)",
                          display: "block",
                        }}
                      />
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 700,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {g.title}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {/* Comunidades em Destaque */}
        {showCommunities && (
          <section style={{ display: "grid", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900 }}>
                Comunidades em Destaque
              </h3>
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                {filteredServers.length} {filteredServers.length === 1 ? "comunidade" : "comunidades"}
              </span>
            </div>

            {loading ? (
              <div style={{ padding: 24, opacity: 0.7, fontSize: 13 }}>
                Carregando comunidades públicas...
              </div>
            ) : filteredServers.length === 0 ? (
              <div
                style={{
                  padding: 24,
                  borderRadius: 14,
                  background: "var(--bg-elevated)",
                  border: "1px dashed var(--border)",
                  fontSize: 13,
                  color: "var(--text-muted)",
                }}
              >
                Nenhuma comunidade encontrada para esse filtro. Ative &ldquo;Aparecer na aba Explorar&rdquo; nas configurações de uma comunidade.
              </div>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(235px, 1fr))",
                  gap: 16,
                }}
              >
                {filteredServers.map((srv) => {
                  const isMember = joinedServerIds.includes(srv.id);
                  return (
                    <div
                      key={srv.id}
                      style={{
                        borderRadius: 14,
                        overflow: "hidden",
                        background: "var(--bg-elevated)",
                        border: "1px solid var(--border)",
                        display: "grid",
                        gridTemplateRows: "126px 1fr",
                      }}
                    >
                      <div
                        style={{
                          position: "relative",
                          background: srv.bannerUrl
                            ? "#0b1014"
                            : `linear-gradient(135deg, ${srv.accent || "#5865F2"}88 0%, #1a1f36 100%)`,
                        }}
                      >
                        {srv.bannerUrl && (
                          <img
                            src={srv.bannerUrl}
                            alt={srv.name}
                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          />
                        )}
                        <div
                          style={{
                            position: "absolute",
                            left: 14,
                            bottom: -22,
                            width: 48,
                            height: 48,
                            borderRadius: 12,
                            background: srv.accent || "#00D26A",
                            color: "#081013",
                            fontWeight: 900,
                            fontSize: 16,
                            display: "grid",
                            placeItems: "center",
                            overflow: "hidden",
                            border: "4px solid var(--bg-elevated)",
                            boxShadow: "0 4px 12px rgba(0,0,0,0.28)",
                          }}
                        >
                          {srv.name === "Gaio Brasil" && !srv.iconUrl ? (
                            <BrazilMascot size={44} />
                          ) : srv.iconUrl ? (
                            <img
                              src={srv.iconUrl}
                              alt={srv.name}
                              style={{ width: "100%", height: "100%", objectFit: "cover" }}
                            />
                          ) : (
                            srv.short
                          )}
                        </div>
                      </div>

                      <div style={{ padding: "30px 14px 14px", display: "grid", gap: 10, alignContent: "space-between" }}>
                        <div style={{ display: "grid", gap: 4 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                            <BadgeCheck size={15} color="#00D26A" style={{ flexShrink: 0 }} />
                            <span style={{ fontWeight: 900, fontSize: 15, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {srv.name}
                            </span>
                          </div>
                          <div
                            style={{
                              fontSize: 12,
                              color: "var(--text-muted)",
                              minHeight: 34,
                              lineHeight: 1.45,
                            }}
                          >
                            {srv.description || "Comunidade pública no Gaio."}
                          </div>
                        </div>

                        <div style={{ display: "grid", gap: 8 }}>
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, fontSize: 11, color: "var(--text-muted)" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                              <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                                <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#00D26A" }} />
                                Pública
                              </span>
                              <span>Gaio Oficial</span>
                            </div>
                            <span
                              title="Nível 1 (2 impulsos): ícone animado · Nível 2 (5 impulsos): banner animado"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                                padding: "2px 7px",
                                borderRadius: 999,
                                fontWeight: 700,
                                fontSize: 10,
                                background:
                                  (srv.boostLevel || 0) >= 2
                                    ? "rgba(250,204,21,0.16)"
                                    : (srv.boostLevel || 0) >= 1
                                      ? "rgba(168,85,247,0.18)"
                                      : "rgba(255,255,255,0.06)",
                                color:
                                  (srv.boostLevel || 0) >= 2
                                    ? "#facc15"
                                    : (srv.boostLevel || 0) >= 1
                                      ? "#c084fc"
                                      : "var(--text-muted)",
                              }}
                            >
                              ⚡ {srv.boostCount || 0} {srv.boostLevel >= 2 ? "· Nv 2" : srv.boostLevel >= 1 ? "· Nv 1" : ""}
                            </span>
                          </div>
                          <div style={{ display: "flex", gap: 6 }}>
                            <button
                              type="button"
                              className={isMember ? "pill-btn" : "btn-primary"}
                              style={{ justifyContent: "center", flex: 1, fontSize: 12, padding: "8px 12px" }}
                              disabled={busyId === srv.id}
                              onClick={() => handleJoin(srv)}
                            >
                              {isMember ? (
                                <>
                                  <Check size={13} /> Abrir comunidade
                                </>
                              ) : busyId === srv.id ? (
                                "Entrando..."
                              ) : (
                                "Entrar"
                              )}
                            </button>
                            <button
                              type="button"
                              className="pill-btn"
                              title="Impulsionar comunidade (-200 XP)"
                              disabled={busyId === srv.id}
                              onClick={() => handleBoost(srv)}
                              style={{
                                padding: "8px 10px",
                                fontSize: 12,
                                borderColor: "rgba(168,85,247,0.35)",
                                color: "#d8b4fe",
                                background: "rgba(168,85,247,0.12)",
                              }}
                            >
                              ⚡
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Cards de Novidades */}
        {showNews && (
          <section style={{ display: "grid", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Sparkles size={17} color="#FFD60A" />
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 900 }}>
                Novidades do Gaio
              </h3>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(235px, 1fr))",
                gap: 12,
              }}
            >
              {NEWS_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <article
                    key={card.id}
                    style={{
                      padding: 16,
                      borderRadius: 14,
                      background: "var(--bg-elevated)",
                      border: "1px solid var(--border)",
                      display: "grid",
                      gap: 8,
                      alignContent: "start",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 800,
                          letterSpacing: "0.06em",
                          color: card.tagColor,
                        }}
                      >
                        {card.tag}
                      </span>
                      <Icon size={15} color={card.tagColor} />
                    </div>
                    <div style={{ fontWeight: 800, fontSize: 14 }}>{card.title}</div>
                    <p style={{ margin: 0, fontSize: 12, color: "var(--text-muted)", lineHeight: 1.45 }}>
                      {card.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Patrocinadores & Parceiros */}
        {showSponsors && (
          <section style={{ display: "grid", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Megaphone size={17} color="#00D26A" />
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 900 }}>
                Patrocinadores &amp; Parceiros
              </h3>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
                gap: 12,
              }}
            >
              {SPONSORS.map((sp) => (
                <div
                  key={sp.id}
                  style={{
                    padding: 18,
                    borderRadius: 14,
                    background: `linear-gradient(135deg, ${sp.accent}14 0%, var(--bg-elevated) 100%)`,
                    border: `1px solid ${sp.accent}40`,
                    display: "grid",
                    gap: 8,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 800,
                        padding: "3px 8px",
                        borderRadius: 999,
                        background: `${sp.accent}22`,
                        color: sp.accent,
                        letterSpacing: "0.04em",
                      }}
                    >
                      PATROCINADO • {sp.category.toUpperCase()}
                    </span>
                  </div>
                  <div style={{ fontWeight: 800, fontSize: 15 }}>{sp.name}</div>
                  <p style={{ margin: 0, fontSize: 12, color: "var(--text-muted)", lineHeight: 1.45 }}>
                    {sp.description}
                  </p>
                  <div style={{ marginTop: 4 }}>
                    <a
                      href="/patrocinadores"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                        fontSize: 12,
                        fontWeight: 700,
                        color: sp.accent,
                        textDecoration: "none",
                      }}
                    >
                      {sp.cta} <ArrowUpRight size={13} />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
