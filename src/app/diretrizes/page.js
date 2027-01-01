import Link from "next/link";
import { ArrowLeft, Users } from "lucide-react";

export const metadata = {
  title: "Diretrizes da Comunidade — Gaio",
};

export default function GuidelinesPage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#0d1226",
        color: "#f8fafc",
        padding: "40px 24px 80px",
      }}
    >
      <div style={{ maxWidth: 780, margin: "0 auto", display: "grid", gap: 24 }}>
        <Link
          href="/"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            color: "rgba(255,255,255,0.75)",
            textDecoration: "none",
            fontSize: 13,
            fontWeight: 700,
          }}
        >
          <ArrowLeft size={15} /> Voltar para o Gaio
        </Link>

        <header style={{ display: "grid", gap: 10 }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "#FFD60A", fontSize: 12, fontWeight: 800, letterSpacing: "0.06em" }}>
            <Users size={15} /> TRUST &amp; SAFETY
          </div>
          <h1 style={{ margin: 0, fontSize: 34, fontWeight: 900 }}>Diretrizes da Comunidade</h1>
          <p style={{ margin: 0, fontSize: 13, color: "rgba(255,255,255,0.6)" }}>
            Regras simples para manter o Gaio seguro e acolhedor para todos.
          </p>
        </header>

        <article style={{ display: "grid", gap: 18, fontSize: 15, lineHeight: 1.7, color: "rgba(255,255,255,0.84)" }}>
          <section>
            <h2 style={{ fontSize: 19, color: "#fff", margin: "0 0 6px" }}>1. Respeito acima de tudo</h2>
            <p style={{ margin: 0 }}>
              Não toleramos assédio, discurso de ódio, ameaças, perseguição ou exposição de dados pessoais
              (doxxing) de outros usuários.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 19, color: "#fff", margin: "0 0 6px" }}>2. Nada de spam ou golpes</h2>
            <p style={{ margin: 0 }}>
              É proibido divulgar links maliciosos, phishing, golpes financeiros, malware ou praticar spam em
              canais públicos e mensagens diretas.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 19, color: "#fff", margin: "0 0 6px" }}>3. Conteúdo seguro</h2>
            <p style={{ margin: 0 }}>
              Não publique conteúdo ilegal, violento ou impróprio em comunidades públicas ou na aba Explorar.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 19, color: "#fff", margin: "0 0 6px" }}>4. Como denunciar</h2>
            <p style={{ margin: 0 }}>
              Viu algo errado? Use o ícone de <strong>bandeira (Denunciar)</strong> disponível nas mensagens. Nossa
              equipe de moderação analisa os relatos com confidencialidade.
            </p>
          </section>
        </article>
      </div>
    </main>
  );
}
