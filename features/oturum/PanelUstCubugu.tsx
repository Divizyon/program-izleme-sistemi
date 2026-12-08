import Link from "next/link";
import { Suspense } from "react";

import { oturumuOku } from "@/lib/oturum";
import { panelMenusu } from "@/lib/panel-menusu";

import { CikisButonu } from "./CikisButonu";
import { PanelMenusu } from "./PanelMenusu";
import { PanelMenusuIstemci } from "./PanelMenusuIstemci";

/**
 * Bütün panel sayfalarının üstündeki çubuk: uygulama adı, menü ve çıkış
 * (T-0.7). Rol sunucuda okunur; rolü olmayan ya da oturumu olmayan hesaba
 * hiçbir şey çizilmez (giriş ekranı, 403). Menü yalnızca yol gösterir;
 * yetki her sayfada sunucuda ayrıca kontrol edilir.
 */
export async function PanelUstCubugu() {
  const oturum = await oturumuOku();
  const gruplar = panelMenusu(oturum?.rol ?? null);
  if (gruplar.length === 0) return null;

  return (
    <header className="flex flex-col gap-4 border-b border-border bg-card px-6 py-4">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/"
          className="font-serif text-heading-md text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          Program İzleme Sistemi
        </Link>
        <CikisButonu />
      </div>
      {/* Aktif öğe adresten bulunur; adresi henüz bilinmeyen sayfalarda
          menü işaretsiz çizilir. */}
      <Suspense fallback={<PanelMenusu gruplar={gruplar} aktif={null} />}>
        <PanelMenusuIstemci gruplar={gruplar} />
      </Suspense>
    </header>
  );
}
