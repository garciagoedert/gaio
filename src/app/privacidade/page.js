import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";

export const metadata = {
  title: "Política de Privacidade — Gaio",
};

export default function PrivacyPage() {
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
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "#00D26A", fontSize: 12, fontWeight: 800, letterSpacing: "0.06em" }}>
            <Shield size={15} /> LEGAL • PRIVACIDADE
          </div>
          <h1 style={{ margin: 0, fontSize: 34, fontWeight: 900 }}>Política de Privacidade</h1>
          <p style={{ margin: 0, fontSize: 13, color: "rgba(255,255,255,0.6)" }}>
            Última atualização: 1º de janeiro de 2027
          </p>
        </header>

        <article style={{ display: "grid", gap: 18, fontSize: 15, lineHeight: 1.7, color: "rgba(255,255,255,0.84)" }}>
          <section>
            <h2 style={{ fontSize: 19, color: "#fff", margin: "0 0 6px" }}>1. Dados que coletamos</h2>
            <p style={{ margin: 0 }}>
              Coletamos apenas o necessário para oferecer o serviço: e-mail de autenticação, nome de exibição,
              <code>@username</code>, foto/banner de perfil (opcional), mensagens enviadas em comunidades ou DMs,
              arquivos anexados e metadados básicos de segurança (como denúncias enviadas).
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 19, color: "#fff", margin: "0 0 6px" }}>2. Como usamos seus dados</h2>
            <p style={{ margin: 0 }}>
              Seus dados são usados exclusivamente para autenticação, funcionamento de comunidades, mensagens,
              chamadas de voz/vídeo em tempo real, moderação contra abusos e melhorias do produto. Não vendemos
              seus dados pessoais a terceiros.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 19, color: "#fff", margin: "0 0 6px" }}>3. Voz, vídeo e mídia</h2>
            <p style={{ margin: 0 }}>
              As chamadas de voz e vídeo são transmitidas em tempo real e não são gravadas pela plataforma.
              Imagens, áudios e arquivos enviados nos chats ficam armazenados com controle de acesso para exibição
              nas conversas correspondentes.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 19, color: "#fff", margin: "0 0 6px" }}>4. Seus direitos (LGPD)</h2>
            <p style={{ margin: 0 }}>
              Você pode solicitar acesso, correção ou exclusão dos seus dados pessoais a qualquer momento entrando
              em contato com a equipe do Gaio.
            </p>
          </section>
        </article>
      </div>
    </main>
  );
}
