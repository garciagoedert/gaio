import "./globals.css";

export const metadata = {
  title: "Gaio — Sua comunidade em tempo real",
  description: "Web app brasileiro estilo Discord: clean, leve, rápido e feito para voz, vídeo e comunidades.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
