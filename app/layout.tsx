import type { Metadata } from "next";
import { Montserrat, Open_Sans, Roboto_Mono } from "next/font/google";
import { Suspense } from "react";

import { EtkilesimKatmani } from "@/components/EtkilesimKatmani";
import { UST_SERIT_YUVASI } from "@/components/UstSeritBasligi";
import { TemaGecisi } from "@/components/TemaGecisi";
import { PanelKenarMenusu } from "@/features/oturum/PanelKenarMenusu";
import { ProfilAlani } from "@/features/profil/ProfilAlani";
import { MOD_BETIGI, VARSAYILAN_MOD } from "@/lib/tema";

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
      data-mode={VARSAYILAN_MOD}
      // Satır içi betik kayıtlı modu hidrasyondan önce yazar (T-0.11).
      suppressHydrationWarning
      className={`${openSans.variable} ${montserrat.variable} ${robotoMono.variable} h-full antialiased`}
    >
      <head>
        {/* Kayıtlı Gündüz/Gece seçimini ilk çizimden önce uygular; yanıp
            sönme olmaz (DESIGN_RULES §11, lib/tema.ts). */}
        <script dangerouslySetInnerHTML={{ __html: MOD_BETIGI }} />
      </head>
      <body className="min-h-full">
        {/* Etkileşimli zemin ağı ve kart ışığı / eğilmesi (deneme/ui-ux) */}
        {/* Adres (usePathname) okuduğu için Suspense içinde (Next.js 16). */}
        <Suspense fallback={null}>
          <EtkilesimKatmani />
        </Suspense>
        <div className="flex min-h-screen flex-col md:flex-row">
          {/* Menü oturuma bağlı; istek anında çizilir. Rolü olmayan hesapta ve
              giriş ekranında boştur (T-0.7). */}
          <Suspense fallback={null}>
            <PanelKenarMenusu />
          </Suspense>
          <div className="flex min-w-0 flex-1 flex-col">
            {/* Üst bar: Gündüz/Gece geçişi (DESIGN_RULES §11) ve profil alanı (181) */}
            <header className="ust-serit relative z-40 flex h-12 shrink-0 items-center gap-4 border-b border-border bg-sidebar px-4">
              {/* Sayfa başlığının yuvası (components/UstSeritBasligi.tsx). */}
              <div
                id={UST_SERIT_YUVASI}
                className="flex min-w-0 flex-1 items-center"
              />
              <TemaGecisi />
              {/* Profil oturuma bağlı; istek anında çizilir. */}
              <Suspense fallback={null}>
                <ProfilAlani />
              </Suspense>
            </header>
            {children}
          </div>
        </div>
      </body>
    </html>
  );
}
