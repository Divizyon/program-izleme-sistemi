import type { Metadata } from "next";
import { Montserrat, Open_Sans, Roboto_Mono } from "next/font/google";
import { Suspense } from "react";

import { PanelKenarMenusu } from "@/features/oturum/PanelKenarMenusu";

import "./globals.css";

// Yazı tipleri — token'lar için bkz. DESIGN.md (Typography)
const openSans = Open_Sans({
  variable: "--font-open-sans",
  subsets: ["latin", "latin-ext"],
});

const montserrat = Montserrat({
  variable: "--font-montserrat",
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
      className={`${openSans.variable} ${montserrat.variable} ${robotoMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full">
        <div className="flex min-h-screen flex-col md:flex-row">
          {/* Menü oturuma bağlı; istek anında çizilir. Rolü olmayan hesapta ve
              giriş ekranında boştur (T-0.7). */}
          <Suspense fallback={null}>
            <PanelKenarMenusu />
          </Suspense>
          <div className="flex min-w-0 flex-1 flex-col">{children}</div>
        </div>
      </body>
    </html>
  );
}
