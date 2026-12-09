import Link from "next/link";
import { Suspense } from "react";

import { oturumuOku } from "@/lib/oturum";
import { panelMenusu } from "@/lib/panel-menusu";

import { CikisButonu } from "./CikisButonu";
import { PanelMenusu } from "./PanelMenusu";
import { PanelMenusuIstemci } from "./PanelMenusuIstemci";

/**
 * Bütün panel sayfalarının solundaki menü: uygulama adı, ekranlar ve çıkış
 * (T-0.7, T-0.9). Rol sunucuda okunur; rolü olmayan ya da oturumu olmayan
 * hesaba hiçbir şey çizilmez (giriş ekranı, 403). Menü yalnızca yol gösterir;
 * yetki her sayfada sunucuda ayrıca kontrol edilir. Dar ekranda menü
 * içeriğin üstüne yatay olarak dizilir.
 */
export async function PanelKenarMenusu() {
  const oturum = await oturumuOku();
  const gruplar = panelMenusu(oturum?.rol ?? null);
  if (gruplar.length === 0) return null;

  return (
    <aside className="flex shrink-0 flex-col gap-6 border-b border-border bg-sidebar px-4 py-5 md:sticky md:top-0 md:h-screen md:w-64 md:overflow-y-auto md:border-r md:border-b-0">
      <Link
        href="/"
        className="flex flex-col gap-0.5 rounded-sm px-2 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <span className="font-heading text-heading-md text-primary">
          Divizyon
        </span>
        <span className="text-label text-muted-foreground">Program İzleme</span>
      </Link>
      {/* Aktif öğe adresten bulunur; adresi henüz bilinmeyen sayfalarda
          menü işaretsiz çizilir. */}
      <Suspense fallback={<PanelMenusu gruplar={gruplar} aktif={null} />}>
        <PanelMenusuIstemci gruplar={gruplar} />
      </Suspense>
      <div className="mt-auto border-t border-border pt-4">
        <CikisButonu />
      </div>
    </aside>
  );
}
