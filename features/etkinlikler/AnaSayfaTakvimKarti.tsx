import { KUTU } from "@/components/gorunum";
import { oturumuOku } from "@/lib/oturum";

import { AnaSayfaTakvimi } from "./AnaSayfaTakvimi";
import { etkinliklerErisimi } from "./erisim";
import { ETKINLIK_EKRANI_METINLERI as M } from "./etkinlikler";
import { ornekTakvim } from "./ornek-takvim";
import { etkinliklerVerisiniOku } from "./veri";

/**
 * Ana sayfa · Etkinlik takvimi (Dashboard V1): Etkinlikler ekranının yetkisi
 * ve okuması (T10.1). Tarayıcıya yalnız etkinlik alanları gider.
 */
export async function AnaSayfaTakvimKarti() {
  if (etkinliklerErisimi(await oturumuOku()) !== 200) return null;
  const veri = await etkinliklerVerisiniOku();
  if (veri.durum === "yetkisiz") return null;
  if (veri.etkinlikler === null || veri.etkinlikler.length === 0) {
    return (
      <section className={KUTU}>
        <p
          role={veri.etkinlikler === null ? "alert" : undefined}
          className="text-body-md text-muted-foreground"
        >
          {veri.etkinlikler === null
            ? "Etkinlik verisi alınamadı."
            : M.henuzYok}
        </p>
      </section>
    );
  }
  const simdi = new Date();
  return (
    <AnaSayfaTakvimi
      etkinlikler={veri.etkinlikler}
      ornekler={ornekTakvim(veri.etkinlikler, simdi)}
      simdiIlk={simdi.toISOString()}
    />
  );
}
