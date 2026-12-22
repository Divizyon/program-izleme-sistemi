import { KUTU } from "@/components/gorunum";
import { ekipKarsilastirmaErisimi } from "@/features/ekip-haftalik-karsilastirma/erisim";
import { karsilastirmaVerisiniOku } from "@/features/ekip-haftalik-karsilastirma/veri";
import { devamla } from "@/lib/devam-sayilari";
import { ornekKatilimGirdisi } from "@/lib/ornek-program-verisi";
import { oturumuOku } from "@/lib/oturum";

import { ekipKatilimiModeli, programKatilimModelleri } from "./ekip-katilimi";
import { EkipKatilimiYigini } from "./EkipKatilimiYigini";

/**
 * Ana sayfa · Programların etkinlik katılımı (Dashboard V1). Ekiplerin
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
  const modeller = await devamla(veri, () => programKatilimModelleri(veri));
  const ornek = (program: "animasyon" | "yeni_medya") =>
    ekipKatilimiModeli(ornekKatilimGirdisi(program, veri));
  return (
    <EkipKatilimiYigini
      modeller={{
        yazilim: modeller.yazilim,
        animasyon: ornek("animasyon"),
        yeni_medya: ornek("yeni_medya"),
      }}
    />
  );
}
