import type { Metadata } from "next";
import {
  Geist,
  IBM_Plex_Sans,
  Inter,
  Montserrat,
  Open_Sans,
  Plus_Jakarta_Sans,
  Roboto_Mono,
} from "next/font/google";
import { Suspense } from "react";

import { EtkilesimKatmani } from "@/components/EtkilesimKatmani";
import { UST_SERIT_YUVASI } from "@/components/UstSeritBasligi";
import { cikisYap } from "@/features/oturum/actions";
import { PanelKenarMenusu } from "@/features/oturum/PanelKenarMenusu";
import { SayfaSekmeleri } from "@/features/oturum/SayfaSekmeleri";
import { EkranTuru } from "@/features/profil/EkranTuru";
import { ProfilAlani } from "@/features/profil/ProfilAlani";
import { UyariZili } from "@/features/uyarilar/UyariZili";
import { TEMA_BETIGI, VARSAYILAN_TEMA, temaModu } from "@/lib/tema";
import { VARSAYILAN_YAZI, YAZI_BETIGI } from "@/lib/yazi-tipi";

import "./globals.css";

// Yazı tipleri — token'lar için bkz. DESIGN.md (Typography)
const openSans = Open_Sans({
  variable: "--font-open-sans",
  subsets: ["latin", "latin-ext"],
  preload: false,
});

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin", "latin-ext"],
  preload: false,
});

const robotoMono = Roboto_Mono({
  variable: "--font-roboto-mono",
  subsets: ["latin", "latin-ext"],
  preload: false,
});

/** Sayfaların sunucu süre sınırı (sn); Vercel varsayılanı 300. Servis yolları etkilenmez. */
export const maxDuration = 60;

// Varsayılan yazı tipi (lib/yazi-tipi.ts). Yalnız bu önceden yüklenir; Ayarlar
// › Görünüm'deki ötekiler seçilince ya da oradaki örnekte indirilir.
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin", "latin-ext"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
  preload: false,
});

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin", "latin-ext"],
  preload: false,
});

const plex = IBM_Plex_Sans({
  variable: "--font-plex",
  subsets: ["latin", "latin-ext"],
  preload: false,
});

const YAZI_DEGISKENLERI = [
  openSans,
  montserrat,
  robotoMono,
  jakarta,
  inter,
  geist,
  plex,
]
  .map((y) => y.variable)
  .join(" ");

export const metadata: Metadata = {
  title: "Program İzleme Sistemi",
  description:
    "Günlük ve 360° verisinden katılım, gelişim, üretim ve program sağlığını gösteren karar destek panosu.",
};

export default function RootLayout({ children, modal }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      data-tema={VARSAYILAN_TEMA}
      data-mode={temaModu(VARSAYILAN_TEMA)}
      data-yazi={VARSAYILAN_YAZI}
      // Satır içi betik kayıtlı temayı hidrasyondan önce yazar (T-0.11).
      suppressHydrationWarning
      className={`${YAZI_DEGISKENLERI} h-full antialiased`}
    >
      <head>
        {/* Kayıtlı temayı ve yazı tipini ilk çizimden önce uygular; yanıp
            sönme olmaz (DESIGN_RULES §11, lib/tema.ts). */}
        <script
          dangerouslySetInnerHTML={{ __html: `${TEMA_BETIGI};${YAZI_BETIGI}` }}
        />
      </head>
      <body className="min-h-full">
        {/* Etkileşimli zemin ağı, giriş ekranında (deneme/ui-ux) */}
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
            {/* Üst bar (195, tuval "Üst bar ile sayfa"): başlık, ayırıcı, zil ve
                hesap. 68 px; altındaki
                2 px kehribar çizgi kenar menünün başlığıyla aynı yükseklikte,
                ikisi tek çizgi gibi görünür (KenarMenuKabugu). Sayfa kaydırılınca
                yerinde kalır; kaydırma payı globals.css'te. */}
            <header className="sticky top-0 z-40 flex h-17 shrink-0 items-center gap-2 border-b-2 sm:gap-5 border-kehribar bg-kabuk ps-8 pe-6">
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
              {/* Soru işareti: görüntülenen ekranın turu (z8r3feet64). */}
              <Suspense fallback={null}>
                <EkranTuru />
              </Suspense>
              {/* Zil oturuma bağlı; istek anında çizilir (195). Açık uyarılar
                  modalda; Uyarılar menüde değil. */}
              <Suspense fallback={null}>
                <UyariZili />
              </Suspense>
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
        {/* Sayfa penceresi yuvası (app/@modal): Ayarlar → Veri ekranları
            uygulama içinden açılınca ayrı sayfa değil, modalda görünür. */}
        {modal}
      </body>
    </html>
  );
}
