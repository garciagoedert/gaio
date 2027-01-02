import Link from "next/link";
import { Compass, Hash, Paperclip, Volume2 } from "lucide-react";
import Mascots, { HomeMascot } from "../../components/Mascots";

export const metadata = {
  title: "Patrocínios e Anúncios — Gaio",
  description:
    "Anuncie, patrocine e integre sua marca ou conteúdo ao Gaio — comunidade gamer, lives, jogos e notícias no Brasil.",
};

const FORMATS = [
  {
    tag: "PARCEIRO FUNDADOR",
    accent: "#f5b841",
    title: "Destaque fixo no Explorar",
    description:
      "Presença permanente na aba Explorar, ponto de entrada de todos os usuários do Gaio ao abrir o aplicativo.",
  },
  {
    tag: "CAMPANHA / LANÇAMENTO",
    accent: "#00D26A",
    title: "Banners e ativações",
    description:
      "Espaços estratégicos para lançamentos de jogos, marcas, eventos, criadores de conteúdo e comunidades.",
  },
  {
    tag: "INTEGRAÇÃO DE CONTEÚDO",
    accent: "#7aa7ff",
    title: "Canais e feeds nativos",
    description:
      "Integração direta do seu feed ou portal dentro do Gaio, como fazemos com o parceiro Trilha News na aba Notícias.",
  },
];

export default function PatrocinadoresPage() {
  return (
    <div
      style={{
        height: "100vh",
        overflowY: "auto",
        background:
          "radial-gradient(circle at 82% 18%, rgba(88, 101, 242, 0.28) 0%, rgba(16, 22, 68, 0.92) 44%, #0b0f2a 100%)",
        color: "#f3f5f8",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      {/* Header igual ao da home */}
      <header
        style={{
          maxWidth: 1220,
          margin: "0 auto",
          padding: "20px 28px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <Link
          href="/"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontWeight: 900,
            fontSize: 20,
            color: "#fff",
            textDecoration: "none",
          }}
        >
          <span className="landing-gaio-icon"><HomeMascot /></span>
          <span>Gaio</span>
        </Link>

        <nav
          style={{
            display: "flex",
            alignItems: "center",
            gap: 24,
            fontSize: 14,
            fontWeight: 600,
            color: "rgba(255,255,255,0.86)",
            flexWrap: "wrap",
          }}
        >
          <Link href="/#recursos" style={{ color: "inherit", textDecoration: "none" }}>
            Recursos
          </Link>
          <Link href="/#voz" style={{ color: "inherit", textDecoration: "none" }}>
            Voz &amp; Vídeo
          </Link>
          <Link href="/#comunidades" style={{ color: "inherit", textDecoration: "none" }}>
            Comunidades
          </Link>
          <Link href="/#amigos" style={{ color: "inherit", textDecoration: "none" }}>
            Amigos &amp; DMs
          </Link>
          <Link href="/patrocinadores" style={{ color: "#00D26A", textDecoration: "none" }}>
            Patrocinadores
          </Link>
        </nav>

        <Link
          href="/"
          style={{
            background: "#ffffff",
            color: "#111827",
            borderRadius: 999,
            padding: "9px 20px",
            fontSize: 13,
            fontWeight: 700,
            textDecoration: "none",
          }}
        >
          Entrar
        </Link>
      </header>

      <main
        style={{
          maxWidth: 1120,
          margin: "0 auto",
          padding: "36px 28px 80px",
          display: "grid",
          gap: 48,
        }}
      >
        {/* Hero com os mascotes */}
        <section
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(300px, 100%), 1fr))",
            gap: 36,
            alignItems: "center",
          }}
        >
          <div style={{ display: "grid", gap: 16 }}>
            <span
              style={{
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: "0.08em",
                color: "#00D26A",
                textTransform: "uppercase",
              }}
            >
              Patrocínios &amp; Anúncios
            </span>
            <h1
              style={{
                margin: 0,
                fontSize: "clamp(34px, 5vw, 56px)",
                fontWeight: 900,
                letterSpacing: "-0.03em",
                lineHeight: 1.02,
              }}
            >
              Anuncie e patrocine o Gaio
            </h1>
            <p
              style={{
                margin: 0,
                fontSize: 17,
                color: "rgba(255,255,255,0.8)",
                maxWidth: 560,
                lineHeight: 1.6,
              }}
            >
              Conecte sua marca, jogo ou projeto com uma comunidade brasileira viva — reunindo
              lives da Twitch e YouTube, biblioteca de jogos, notícias e chamadas em tempo real.
            </p>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 8 }}>
              <a
                href="mailto:oi@gaio.app?subject=Patroc%C3%ADnio%20%2F%20An%C3%BAncio%20no%20Gaio"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "13px 24px",
                  borderRadius: 999,
                  background: "#00D26A",
                  color: "#06140c",
                  fontWeight: 800,
                  fontSize: 14,
                  textDecoration: "none",
                }}
              >
                Falar com oi@gaio.app ↗
              </a>
              <Link
                href="/"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  padding: "13px 22px",
                  borderRadius: 999,
                  background: "rgba(255,255,255,0.1)",
                  color: "#fff",
                  fontWeight: 700,
                  fontSize: 14,
                  textDecoration: "none",
                  border: "1px solid rgba(255,255,255,0.18)",
                }}
              >
                Conhecer o Gaio
              </Link>
            </div>
          </div>

          <div style={{ position: "relative", paddingTop: 42 }}>
            <div
              style={{
                position: "absolute",
                top: -6,
                right: 12,
                zIndex: 2,
                pointerEvents: "none",
              }}
            >
              <Mascots hero />
            </div>

            <div
              style={{
                background: "#101528",
                borderRadius: 20,
                border: "1px solid rgba(255,255,255,0.14)",
                boxShadow: "0 30px 90px rgba(0,0,0,0.55)",
                overflow: "hidden",
                display: "grid",
                gridTemplateColumns: "54px 140px 1fr",
                minHeight: 290,
                position: "relative",
                zIndex: 1,
              }}
            >
              {/* Rail */}
              <div
                style={{
                  background: "#0b0e1c",
                  padding: "14px 0",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                <span className="landing-gaio-icon"><HomeMascot /></span>
                <div style={{ width: 34, height: 34, borderRadius: 11, background: "#00D26A", color: "#081013", fontWeight: 800, fontSize: 12, display: "grid", placeItems: "center" }}>
                  GB
                </div>
                <div style={{ width: 34, height: 34, borderRadius: 11, background: "#5865F2", color: "#fff", fontWeight: 800, fontSize: 12, display: "grid", placeItems: "center" }}>
                  MA
                </div>
                <div style={{ width: 34, height: 34, borderRadius: 11, background: "rgba(255,255,255,0.08)", color: "#fff", display: "grid", placeItems: "center" }}>
                  <Compass size={16} />
                </div>
              </div>

              {/* Sidebar */}
              <div
                style={{
                  background: "#141a31",
                  padding: 12,
                  display: "grid",
                  alignContent: "start",
                  gap: 14,
                }}
              >
                <div style={{ fontWeight: 800, fontSize: 13 }}>Gaio Brasil</div>
                <div style={{ display: "grid", gap: 4 }}>
                  <div style={{ fontSize: 10, fontWeight: 700, opacity: 0.55 }}>COMUNIDADE</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 8px", borderRadius: 7, background: "rgba(88,101,242,0.28)", fontSize: 12, fontWeight: 600 }}>
                    <Hash size={13} /> geral
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 8px", fontSize: 12, opacity: 0.72 }}>
                    <Hash size={13} /> novidades
                  </div>
                </div>
                <div style={{ display: "grid", gap: 4 }}>
                  <div style={{ fontSize: 10, fontWeight: 700, opacity: 0.55 }}>VOZ</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 8px", fontSize: 12, color: "#00D26A", fontWeight: 700 }}>
                    <Volume2 size={13} /> Resenha
                  </div>
                </div>
              </div>

              {/* Main chat mockup */}
              <div
                style={{
                  padding: 14,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: 12,
                  minWidth: 0,
                }}
              >
                <div style={{ display: "grid", gap: 12 }}>
                  <div style={{ fontSize: 13, fontWeight: 800, paddingBottom: 8, borderBottom: "1px solid rgba(255,255,255,0.08)", display: "flex", alignItems: "center", gap: 6 }}>
                    <Hash size={14} opacity={0.7} /> geral
                  </div>
                  <div style={{ display: "flex", gap: 10 }}>
                    <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#00D26A", color: "#081013", fontWeight: 800, fontSize: 11, display: "grid", placeItems: "center", flexShrink: 0 }}>
                      PA
                    </div>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 800 }}>Paulo <span style={{ fontSize: 10, opacity: 0.5, fontWeight: 500 }}>16:30</span></div>
                      <div style={{ fontSize: 12, opacity: 0.85 }}>Bora entrar na call da Resenha? Acabei de subir o banner novo!</div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 10 }}>
                    <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#5865F2", color: "#fff", fontWeight: 800, fontSize: 11, display: "grid", placeItems: "center", flexShrink: 0 }}>
                      AL
                    </div>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 800 }}>Alefy <span style={{ fontSize: 10, opacity: 0.5, fontWeight: 500 }}>16:31</span></div>
                      <div style={{ fontSize: 12, opacity: 0.85 }}>Ficou muito bom! Tô entrando agora</div>
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    background: "rgba(255,255,255,0.06)",
                    border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: 10,
                    padding: "8px 12px",
                    fontSize: 12,
                    opacity: 0.55,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span>Conversar em #geral...</span>
                  <Paperclip size={13} />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Formatos */}
        <section style={{ display: "grid", gap: 18 }}>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>Formatos disponíveis</h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: 16,
            }}
          >
            {FORMATS.map((item) => (
              <article
                key={item.tag}
                style={{
                  padding: 24,
                  borderRadius: 18,
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.12)",
                  display: "grid",
                  gap: 10,
                }}
              >
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    letterSpacing: "0.06em",
                    color: item.accent,
                  }}
                >
                  {item.tag}
                </span>
                <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>{item.title}</h3>
                <p style={{ margin: 0, fontSize: 14, color: "rgba(255,255,255,0.76)", lineHeight: 1.55 }}>
                  {item.description}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* CTA final */}
        <section
          style={{
            padding: 32,
            borderRadius: 22,
            background: "linear-gradient(135deg, rgba(0,210,106,0.16), rgba(88,101,242,0.18))",
            border: "1px solid rgba(255,255,255,0.14)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 18,
          }}
        >
          <div style={{ display: "grid", gap: 6 }}>
            <h2 style={{ margin: 0, fontSize: 24, fontWeight: 900 }}>Vamos conversar?</h2>
            <p style={{ margin: 0, fontSize: 15, color: "rgba(255,255,255,0.84)" }}>
              Envie sua proposta, ideia de parceria ou pedido de mídia kit para{" "}
              <strong>oi@gaio.app</strong>.
            </p>
          </div>
          <a
            href="mailto:oi@gaio.app?subject=Proposta%20de%20Parceria%20-%20Gaio"
            style={{
              display: "inline-flex",
              alignItems: "center",
              padding: "13px 24px",
              borderRadius: 999,
              background: "#fff",
              color: "#0b0f19",
              fontWeight: 800,
              fontSize: 14,
              textDecoration: "none",
            }}
          >
            Enviar e-mail →
          </a>
        </section>
      </main>
    </div>
  );
}
