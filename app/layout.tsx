import type { Metadata } from "next";
import { Montserrat, Open_Sans, Roboto_Mono } from "next/font/google";
import { Suspense } from "react";

import { EtkilesimKatmani } from "@/components/EtkilesimKatmani";
import { UST_SERIT_YUVASI } from "@/components/UstSeritBasligi";
import { TemaGecisi } from "@/components/TemaGecisi";
import { cikisYap } from "@/features/oturum/actions";
import { PanelKenarMenusu } from "@/features/oturum/PanelKenarMenusu";
import { SayfaSekmeleri } from "@/features/oturum/SayfaSekmeleri";
import { ProfilAlani } from "@/features/profil/ProfilAlani";
import { UyariZili } from "@/features/uyarilar/UyariZili";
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
            {/* Üst bar (195, tuval "Üst bar ile sayfa"): başlık, zil, ayırıcı,
                Gündüz/Gece anahtarı (DESIGN_RULES §11) ve hesap. 68 px; altındaki
                2 px kehribar çizgi kenar menünün başlığıyla aynı yükseklikte,
                ikisi tek çizgi gibi görünür (KenarMenuKabugu). */}
            <header className="relative z-40 flex h-17 shrink-0 items-center gap-5 border-b-2 border-kehribar bg-kabuk ps-8 pe-6">
              {/* Sayfa başlığının yuvası (components/UstSeritBasligi.tsx). */}
              <div
                id={UST_SERIT_YUVASI}
                className="flex min-w-0 flex-1 items-center"
              />
              {/* Başlık ile zil arasındaki ayırıcı (195, kullanıcı revizesi). */}
              <span
                aria-hidden="true"
                className="h-7 w-px shrink-0 bg-kabuk-cizgi"
              />
              {/* Zil oturuma bağlı; istek anında çizilir (195). Açık uyarılar
                  modalda; Uyarılar menüde değil. */}
              <Suspense fallback={null}>
                <UyariZili />
              </Suspense>
              <TemaGecisi />
              {/* Profil oturuma bağlı; istek anında çizilir. Çıkış hesap
                  penceresinde (195); action oturum özelliğinden prop olarak
                  geçer (özellikler birbirini içe aktarmaz). */}
              <Suspense fallback={null}>
                <ProfilAlani cikis={cikisYap} />
              </Suspense>
            </header>
            {/* Menüden çıkan ekranlara geçiş: bulunulan menü öğesinin
                sekmeleri (195). Oturuma bağlı; istek anında çizilir. */}
            <Suspense fallback={null}>
              <SayfaSekmeleri />
            </Suspense>
            {children}
          </div>
        </div>
      </body>
    </html>
  );
}
