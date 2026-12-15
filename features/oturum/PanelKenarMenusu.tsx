import { cookies } from "next/headers";
import { Suspense } from "react";

import { oturumuOku } from "@/lib/oturum";
import { panelMenusu, rozetEkle, uyariRozeti } from "@/lib/panel-menusu";
import { acikUyariSayisiniOku } from "@/lib/supabase/uyari-deposu";

import { CikisButonu } from "./CikisButonu";
import { KENAR_MENU_CEREZI, KENAR_MENU_DAR } from "./kenar-menu";
import { KenarMenuKabugu } from "./KenarMenuKabugu";
import { PanelMenusu } from "./PanelMenusu";
import { PanelMenusuIstemci } from "./PanelMenusuIstemci";

/**
 * Bütün panel sayfalarının solundaki menü: aç/kapa düğmesi, uygulama adı,
 * ekranlar ve çıkış (T-0.7, T-0.9). Rol sunucuda okunur; rolü olmayan ya da
 * oturumu olmayan hesaba hiçbir şey çizilmez (giriş ekranı, 403). Menü
 * yalnızca yol gösterir; yetki her sayfada sunucuda ayrıca kontrol edilir.
 * Dar/geniş seçimi çerezden okunur; dar ekranda menü üstte açılır/kapanır.
 */
export async function PanelKenarMenusu() {
  const [oturum, cerezler] = await Promise.all([oturumuOku(), cookies()]);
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
    <KenarMenuKabugu
      baslangicDar={cerezler.get(KENAR_MENU_CEREZI)?.value === KENAR_MENU_DAR}
      alt={<CikisButonu />}
    >
      {/* Aktif öğe adresten bulunur; adresi henüz bilinmeyen sayfalarda
          menü işaretsiz çizilir. */}
      <Suspense fallback={<PanelMenusu gruplar={gruplar} aktif={null} />}>
        <PanelMenusuIstemci gruplar={gruplar} />
      </Suspense>
    </KenarMenuKabugu>
  );
}
