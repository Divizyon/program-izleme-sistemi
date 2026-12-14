import Link from "next/link";
import { Suspense } from "react";

import { oturumuOku } from "@/lib/oturum";
import { panelMenusu, rozetEkle, uyariRozeti } from "@/lib/panel-menusu";
import { acikUyariSayisiniOku } from "@/lib/supabase/uyari-sayisi-deposu";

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
  const yetkili = panelMenusu(oturum?.rol ?? null);
  if (yetkili.length === 0) return null;
  // Uyarılar öğesinin yanında açık uyarı sayısı (E7-T04). Menü hesaplamayı
  // tetiklemez; son hesaplamanın bıraktığı kayıt okunur.
  const uyariOgesiVar = yetkili.some((g) =>
    g.ogeler.some((o) => o.ekran === "uyarilar"),
  );
  const gruplar = uyariOgesiVar
    ? rozetEkle(yetkili, "uyarilar", uyariRozeti(await acikUyariSayisiniOku()))
    : yetkili;

  return (
    <aside className="flex shrink-0 flex-col gap-6 border-b border-border bg-sidebar px-4 py-5 md:sticky md:top-0 md:h-screen md:w-64 md:overflow-y-auto md:border-r md:border-b-0">
      <Link href="/" className="flex flex-col gap-0.5 rounded-sm px-2">
        <span className="font-heading text-heading-md text-foreground">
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
