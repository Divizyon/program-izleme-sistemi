import { cookies } from "next/headers";
import { Suspense } from "react";

import { oturumuOku } from "@/lib/oturum";
import { panelMenusu } from "@/lib/panel-menusu";

import { KENAR_MENU_CEREZI, KENAR_MENU_DAR } from "./kenar-menu";
import { KenarMenuKabugu } from "./KenarMenuKabugu";
import { PanelMenusu } from "./PanelMenusu";
import { PanelMenusuIstemci } from "./PanelMenusuIstemci";

/**
 * Bütün panel sayfalarının solundaki menü: aç/kapa düğmesi, uygulama adı ve
 * ekranlar (T-0.7). Çıkış üst bardaki hesap penceresinde (195). Rol sunucuda okunur; rolü olmayan ya da
 * oturumu olmayan hesaba hiçbir şey çizilmez (giriş ekranı, 403). Menü
 * yalnızca yol gösterir; yetki her sayfada sunucuda ayrıca kontrol edilir.
 * Dar/geniş seçimi çerezden okunur; dar ekranda menü üstte açılır/kapanır.
 */
export async function PanelKenarMenusu() {
  const [oturum, cerezler] = await Promise.all([oturumuOku(), cookies()]);
  const gruplar = panelMenusu(oturum?.rol ?? null);
  if (gruplar.length === 0) return null;
  // Uyarılar menüde değil; açık uyarı sayısı üst bardaki zilde (195).

  return (
    <KenarMenuKabugu
      baslangicDar={cerezler.get(KENAR_MENU_CEREZI)?.value === KENAR_MENU_DAR}
    >
      {/* Aktif öğe adresten bulunur; adresi henüz bilinmeyen sayfalarda
          menü işaretsiz çizilir. */}
      <Suspense fallback={<PanelMenusu gruplar={gruplar} aktif={null} />}>
        <PanelMenusuIstemci gruplar={gruplar} />
      </Suspense>
    </KenarMenuKabugu>
  );
}
