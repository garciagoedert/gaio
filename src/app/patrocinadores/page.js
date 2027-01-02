import Link from "next/link";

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
    <main
      style={{
        minHeight: "100vh",
        background: "#0b0f19",
        color: "#f3f5f8",
        padding: "48px 24px 72px",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      <div style={{ maxWidth: 960, margin: "0 auto", display: "grid", gap: 40 }}>
        <div>
          <Link
            href="/"
            style={{
              fontSize: 13,
              color: "#9aa4b2",
              textDecoration: "none",
            }}
          >
            ← Voltar para o Gaio
          </Link>
        </div>

        <header style={{ display: "grid", gap: 14 }}>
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
              fontSize: "clamp(32px, 5vw, 52px)",
              fontWeight: 900,
              letterSpacing: "-0.02em",
              lineHeight: 1.05,
            }}
          >
            Anuncie e patrocine o Gaio
          </h1>
          <p
            style={{
              margin: 0,
              fontSize: 17,
              color: "#b7c0ce",
              maxWidth: 660,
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
                padding: "12px 22px",
                borderRadius: 12,
                background: "#00D26A",
                color: "#06140c",
                fontWeight: 800,
                fontSize: 14,
                textDecoration: "none",
              }}
            >
              Falar com oi@gaio.app ↗
            </a>
          </div>
        </header>

        <section style={{ display: "grid", gap: 16 }}>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Formatos disponíveis</h2>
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
                  padding: 22,
                  borderRadius: 16,
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.09)",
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
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>{item.title}</h3>
                <p style={{ margin: 0, fontSize: 14, color: "#b7c0ce", lineHeight: 1.55 }}>
                  {item.description}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section
          style={{
            padding: 28,
            borderRadius: 18,
            background: "linear-gradient(135deg, rgba(0,210,106,0.12), rgba(29,123,255,0.10))",
            border: "1px solid rgba(255,255,255,0.1)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div style={{ display: "grid", gap: 6 }}>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>Vamos conversar?</h2>
            <p style={{ margin: 0, fontSize: 14, color: "#c9d2df" }}>
              Envie sua proposta, ideia de parceria ou pedido de mídia kit para{" "}
              <strong>oi@gaio.app</strong>.
            </p>
          </div>
          <a
            href="mailto:oi@gaio.app?subject=Proposta%20de%20Parceria%20-%20Gaio"
            style={{
              display: "inline-flex",
              alignItems: "center",
              padding: "12px 20px",
              borderRadius: 12,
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
      </div>
    </main>
  );
}
