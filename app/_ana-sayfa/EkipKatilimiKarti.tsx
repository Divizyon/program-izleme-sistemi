import { KUTU } from "@/components/gorunum";
import { ekipKarsilastirmaErisimi } from "@/features/ekip-haftalik-karsilastirma/erisim";
import { karsilastirmaVerisiniOku } from "@/features/ekip-haftalik-karsilastirma/veri";
import { devamla } from "@/lib/devam-sayilari";
import { oturumuOku } from "@/lib/oturum";

import { ekipKatilimiModeli } from "./ekip-katilimi";
import { EkipKatilimiGrafigi } from "./EkipKatilimiGrafigi";

/**
 * Ana sayfa · Ekiplerin toplam etkinlik katılımı (Dashboard V1). Ekiplerin
 * haftalık devam karşılaştırmasının (T-32.1) yetkisi ve okuması (programın
 * sprintleri dahil). Tarayıcıya yalnız ekip adı ve oranlar gider.
 */
export async function EkipKatilimiKarti() {
  if (ekipKarsilastirmaErisimi(await oturumuOku()) !== 200) return null;
  const veri = await karsilastirmaVerisiniOku();
  if (veri === null) {
    return (
      <section className={KUTU}>
        <p
          role="alert"
          className="text-body-md text-foreground nokta-destructive"
        >
          Katılım verisi alınamadı.
        </p>
      </section>
    );
  }
  const model = await devamla(veri, () => ekipKatilimiModeli(veri));
  return <EkipKatilimiGrafigi model={model} />;
}
