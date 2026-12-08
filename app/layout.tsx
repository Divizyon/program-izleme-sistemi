import type { Metadata } from "next";
import { Inter, Newsreader, Roboto_Mono } from "next/font/google";
import { Suspense } from "react";

import { PanelUstCubugu } from "@/features/oturum/PanelUstCubugu";

import "./globals.css";

// Yazı tipleri — token'lar için bkz. DESIGN.md (Typography)
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin", "latin-ext"],
});

const robotoMono = Roboto_Mono({
  variable: "--font-roboto-mono",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "Program İzleme Sistemi",
  description:
    "Günlük ve 360° verisinden katılım, gelişim, üretim ve program sağlığını gösteren karar destek panosu.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      className={`${inter.variable} ${newsreader.variable} ${robotoMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* Menü oturuma bağlı; istek anında çizilir. Rolü olmayan hesapta ve
            giriş ekranında boştur (T-0.7). */}
        <Suspense fallback={null}>
          <PanelUstCubugu />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
