"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Compass,
  Search,
  Sparkles,
  Megaphone,
  Globe,
  Mic,
  UserPlus,
  Shield,
  ArrowUpRight,
  Check,
} from "lucide-react";
import { loadExploreServers, joinServer } from "../lib/gaioApi";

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
  joinedServerIds = [],
  onJoined,
  onOpenServer,
  initialSection = "all",
}) {
  const [servers, setServers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [section, setSection] = useState(initialSection);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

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
    if (!q) return servers;
    return servers.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.description || "").toLowerCase().includes(q)
    );
  }, [servers, query]);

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

  const showCommunities = section === "all" || section === "communities";
  const showNews = section === "all" || section === "news";
  const showSponsors = section === "all" || section === "sponsors";

  return (
    <div
      style={{
        flex: 1,
        overflowY: "auto",
        padding: "24px 28px 40px",
        display: "grid",
        gap: 28,
        alignContent: "start",
      }}
    >
      {/* Hero Banner */}
      <section
        style={{
          position: "relative",
          borderRadius: 18,
          padding: "28px 28px 24px",
          background:
            "linear-gradient(135deg, rgba(0,210,106,0.16) 0%, rgba(29,123,255,0.12) 55%, rgba(16,22,26,0.95) 100%)",
          border: "1px solid rgba(255,255,255,0.08)",
          display: "grid",
          gap: 14,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: "rgba(0,210,106,0.18)",
              color: "#00D26A",
              display: "grid",
              placeItems: "center",
            }}
          >
            <Compass size={20} />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>
              Explorar o Gaio
            </h2>
            <p style={{ margin: 0, fontSize: 13, opacity: 0.78 }}>
              Descubra comunidades públicas, novidades da plataforma e parceiros em destaque.
            </p>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            maxWidth: 460,
            background: "rgba(8,12,16,0.7)",
            border: "1px solid rgba(255,255,255,0.12)",
            borderRadius: 12,
            padding: "9px 14px",
          }}
        >
          <Search size={16} style={{ opacity: 0.65, flexShrink: 0 }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar comunidades públicas..."
            style={{
              width: "100%",
              background: "transparent",
              border: "none",
              outline: "none",
              color: "inherit",
              fontSize: 13,
            }}
          />
        </div>
      </section>

      {error && <div className="media-error">{error}</div>}

      {/* Comunidades Públicas */}
      {showCommunities && (
        <section style={{ display: "grid", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Globe size={17} color="#00D26A" />
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>
                Comunidades Públicas ({filteredServers.length})
              </h3>
            </div>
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
                background: "rgba(255,255,255,0.03)",
                border: "1px dashed rgba(255,255,255,0.12)",
                fontSize: 13,
                opacity: 0.75,
              }}
            >
              Nenhuma comunidade encontrada. Ative &ldquo;Aparecer na aba Explorar&rdquo; nas configurações de uma comunidade.
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
                gap: 14,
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
                      background: "rgba(255,255,255,0.035)",
                      border: "1px solid rgba(255,255,255,0.08)",
                      display: "grid",
                      gridTemplateRows: "88px 1fr",
                    }}
                  >
                    <div
                      style={{
                        position: "relative",
                        background: srv.bannerUrl
                          ? "#0b1014"
                          : `linear-gradient(135deg, ${srv.accent || "#00D26A"}44 0%, rgba(16,22,26,0.95) 100%)`,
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
                          bottom: -20,
                          width: 44,
                          height: 44,
                          borderRadius: 12,
                          background: srv.accent || "#00D26A",
                          color: "#081013",
                          fontWeight: 800,
                          fontSize: 15,
                          display: "grid",
                          placeItems: "center",
                          overflow: "hidden",
                          border: "3px solid #10161a",
                        }}
                      >
                        {srv.iconUrl ? (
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

                    <div style={{ padding: "28px 14px 14px", display: "grid", gap: 10 }}>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 15 }}>{srv.name}</div>
                        <div
                          style={{
                            fontSize: 12,
                            opacity: 0.72,
                            marginTop: 4,
                            minHeight: 32,
                            lineHeight: 1.4,
                          }}
                        >
                          {srv.description || "Comunidade pública no Gaio."}
                        </div>
                      </div>
                      <button
                        type="button"
                        className={isMember ? "pill-btn" : "btn-primary"}
                        style={{ justifyContent: "center", width: "100%", fontSize: 12, padding: "8px 12px" }}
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
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>
              Novidades do Gaio
            </h3>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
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
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(255,255,255,0.08)",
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
                  <p style={{ margin: 0, fontSize: 12, opacity: 0.72, lineHeight: 1.45 }}>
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
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>
              Patrocinadores & Parceiros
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
                  background: `linear-gradient(135deg, ${sp.accent}12 0%, rgba(255,255,255,0.025) 100%)`,
                  border: `1px solid ${sp.accent}33`,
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
                <p style={{ margin: 0, fontSize: 12, opacity: 0.74, lineHeight: 1.45 }}>
                  {sp.description}
                </p>
                <div style={{ marginTop: 4 }}>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      fontSize: 12,
                      fontWeight: 700,
                      color: sp.accent,
                    }}
                  >
                    {sp.cta} <ArrowUpRight size={13} />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
