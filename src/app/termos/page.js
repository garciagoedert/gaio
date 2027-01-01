import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";

export const metadata = {
  title: "Termos de Uso — Gaio",
};

export default function TermsPage() {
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
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "#5865F2", fontSize: 12, fontWeight: 800, letterSpacing: "0.06em" }}>
            <FileText size={15} /> LEGAL • TERMOS
          </div>
          <h1 style={{ margin: 0, fontSize: 34, fontWeight: 900 }}>Termos de Uso</h1>
          <p style={{ margin: 0, fontSize: 13, color: "rgba(255,255,255,0.6)" }}>
            Última atualização: 1º de janeiro de 2027
          </p>
        </header>

        <article style={{ display: "grid", gap: 18, fontSize: 15, lineHeight: 1.7, color: "rgba(255,255,255,0.84)" }}>
          <section>
            <h2 style={{ fontSize: 19, color: "#fff", margin: "0 0 6px" }}>1. Aceitação</h2>
            <p style={{ margin: 0 }}>
              Ao criar uma conta ou acessar o Gaio, você concorda com estes Termos de Uso e com nossas Diretrizes
              da Comunidade.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 19, color: "#fff", margin: "0 0 6px" }}>2. Sua conta</h2>
            <p style={{ margin: 0 }}>
              Você é responsável por manter sua senha segura e pelas ações realizadas na sua conta. Não é permitido
              se passar por outra pessoa ou usar o serviço para atividades ilegais.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 19, color: "#fff", margin: "0 0 6px" }}>3. Conteúdo e moderação</h2>
            <p style={{ margin: 0 }}>
              Você mantém os direitos sobre o conteúdo que publica, mas nos concede licença técnica para exibi-lo
              na plataforma. Reservamo-nos o direito de remover conteúdos ou suspender contas que violem as regras.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 19, color: "#fff", margin: "0 0 6px" }}>4. Gaio Plus</h2>
            <p style={{ margin: 0 }}>
              Recursos opcionais pagos (como o plano Gaio Plus) serão apresentados com preço e condições claros
              antes de qualquer cobrança, podendo ser cancelados pelo usuário conforme a política do provedor de
              pagamento.
            </p>
          </section>
        </article>
      </div>
    </main>
  );
}
