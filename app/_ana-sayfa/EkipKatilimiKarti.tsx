import { KUTU } from "@/components/gorunum";
import { ekipKarsilastirmaErisimi } from "@/features/ekip-haftalik-karsilastirma/erisim";
import { karsilastirmaVerisiniOku } from "@/features/ekip-haftalik-karsilastirma/veri";
import { oturumuOku } from "@/lib/oturum";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import { ekipKatilimiModeli } from "./ekip-katilimi";
import { EkipKatilimiGrafigi } from "./EkipKatilimiGrafigi";

/**
 * Ana sayfa · Ekiplerin toplam etkinlik katılımı (Dashboard V1). Ekiplerin
 * haftalık devam karşılaştırmasının (T-32.1) yetkisi ve okuması; sprintler
 * ortak.sprints'ten (RLS). Tarayıcıya yalnız ekip adı ve oranlar gider.
 */
export async function EkipKatilimiKarti() {
  if (ekipKarsilastirmaErisimi(await oturumuOku()) !== 200) return null;
  const [veri, sprintler] = await Promise.all([
    karsilastirmaVerisiniOku(),
    (await sunucuIstemcisi())
      .schema("ortak")
      .from("sprints")
      .select("name, starts_on, ends_on"),
  ]);
  if (veri === null || sprintler.error) {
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
  const model = ekipKatilimiModeli(
    veri,
    sprintler.data.map((s) => ({
      ad: s.name,
      baslangic: s.starts_on,
      bitis: s.ends_on,
    })),
  );
  return <EkipKatilimiGrafigi model={model} />;
}
