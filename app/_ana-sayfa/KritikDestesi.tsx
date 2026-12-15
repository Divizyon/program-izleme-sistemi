import { EKRANLAR } from "@/lib/yetki";

import { UyariDestesi } from "./UyariDestesi";
import { uyarilariOku } from "./uyarilar";

/**
 * Ana sayfanın üstündeki kritik ekip destesi (deneme/ui-ux): Dikkat
 * gerektirenlerden yalnız kritik (kırmızı tonlu) olanlar, kart kart.
 * Yetkisi olmayana ya da kritik uyarı yokken hiç çizilmez.
 */
export async function KritikDestesi() {
  const okuma = await uyarilariOku();
  if (okuma.durum === "yetkisiz") return null;
  const kartlar = okuma.uyarilar
    .filter((u) => u.ton === "destructive")
    .map((u) => ({
      anahtar: u.anahtar,
      baslik: u.baslik,
      etiket: u.etiket,
      nedenler: u.nedenler,
      devam: u.devam,
      adres: u.adres,
      adresAdi: u.ekipId ? "Ekibi aç" : "Etkinlikleri aç",
    }));
  if (kartlar.length === 0) return null;
  return (
    <UyariDestesi
      kartlar={kartlar}
      ilerlemeAdresi={EKRANLAR.program_ilerlemesi.adres}
    />
  );
}
