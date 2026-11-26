import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "Giro · vitrine de carros para o link da bio",
  description: "Monte a vitrine da sua loja de carros em minutos e coloque o link na bio. Fotos, preços e WhatsApp em um só lugar.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#121316" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Sora:wght@600;700;800&family=Manrope:wght@400;500;600;700&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
