import { oturumuOku } from "@/lib/oturum";
import { panelMenusu, sayfaSekmeleri } from "@/lib/panel-menusu";

import { SayfaSekmeleriIstemci } from "./SayfaSekmeleriIstemci";

/**
 * Menüden çıkan ekranların sekmeleri (195): bulunulan menü öğesinin
 * sayfasının üstünde, o öğeye bağlı ekranlara geçiş (ör. Katılım ›
 * Katılımcılar, Haftalık devam…). Sekmeler rolün görebildiği ekranlardan
 * sunucuda hesaplanır; hangisinin seçili olduğunu adres belirler. Menü
 * yalnızca yol gösterir; yetki her sayfada ayrıca kontrol edilir.
 */
export async function SayfaSekmeleri() {
  const oturum = await oturumuOku();
  const rol = oturum?.rol ?? null;
  const gruplar = panelMenusu(rol);
  if (gruplar.length === 0) return null;
  return (
    <SayfaSekmeleriIstemci
      gruplar={gruplar}
      sekmeler={sayfaSekmeleri(rol, gruplar)}
    />
  );
}
