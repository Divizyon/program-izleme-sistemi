import { ekipHaftalikDevam } from "@/lib/ekip-haftalik-devam";
import { oturumuOku } from "@/lib/oturum";

import { EkipKarsilastirmaGrafigi } from "./EkipKarsilastirmaGrafigi";
import { ekipKarsilastirmaErisimi } from "./erisim";
import { karsilastirmaVerisiniOku } from "./veri";

/**
 * Ana sayfadaki ekip karşılaştırma grafiği (deneme/ui-ux): Ekiplerin haftalık
 * devam karşılaştırması ekranının (T-32.1) grafiği, bütün işlevleriyle ama
 * açıklama ve sıralama tablosu olmadan. Aynı yetki kontrolü ve okuma;
 * tarayıcıya yalnızca ekip adı ve haftalık ekip oranları gider.
 */
export async function AnaSayfaEkipGrafigi() {
  if (ekipKarsilastirmaErisimi(await oturumuOku()) !== 200) return null;
  const veri = await karsilastirmaVerisiniOku();
  if (veri === null) {
    return (
      <p
        role="alert"
        className="text-body-md text-foreground nokta-destructive"
      >
        Katılım verisi alınamadı.
      </p>
    );
  }
  const seriler = ekipHaftalikDevam(veri);
  if (!seriler.some((s) => s.noktalar.some((n) => n.oran !== null))) {
    return (
      <p className="text-body-md text-muted-foreground">
        Henüz devam verisi yok.
      </p>
    );
  }
  return <EkipKarsilastirmaGrafigi seriler={seriler} kompakt />;
}
