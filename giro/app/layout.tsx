import type { Metadata, Viewport } from "next";
import { BRAND, brandCss } from "@/lib/brand";

export const metadata: Metadata = {
  title: BRAND.title,
  description: BRAND.description,
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#121316" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Sora:wght@600;700;800&family=Manrope:wght@400;500;600;700&display=swap" />
        <style dangerouslySetInnerHTML={{ __html: brandCss }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
