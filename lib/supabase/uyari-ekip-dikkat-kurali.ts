import "server-only";

import {
  donemSprintHaritasi,
  ekipGelisimIsaretleri,
  gelisimIsaretSprinti,
} from "@/lib/dikkat-isaretleri";
import { ilerlemeIsaretleriniOku } from "@/lib/ilerleme-isareti-oku";
import { kritikEsigiOku } from "@/lib/kritik-esik-oku";
import { ilerlemeKaynaklariniOku } from "@/lib/program-ilerlemesi-oku";
import { programIlerlemesi } from "@/lib/program-ilerlemesi-secimi";
import { programIlerlemesiVerisiniOku } from "@/lib/program-ilerlemesi-secimi-oku";
import { gelisimDonemleriniGetir } from "@/lib/supabase/gelisim-deposu";
import {
  ekipDikkatKurali as kuralKur,
  okunamayanKaynak,
  type EkipDikkatGirdisi,
} from "@/lib/uyari-ekip-dikkat";

// "Ekip dikkat" kuralının veri ucu · E6-T12. Epic 7 (E7-T01) bu kuralı
// Uyarılar sayfası açılınca ya da Yenile'de çağırır.
//
// Program İlerlemesi'nin ana sayfa okumasıyla aynı (features/
// program-ilerlemesi/ana-sayfa.ts): seçim, kaynaklar, kritik eşik ve
// gelişim işaretleri. Fark: yalnız aktif sprint; aktif sprint yoksa uyarı
// yok. Hepsi kullanıcının oturumuyla (RLS); yalnız ekip düzeyi veri.
//
// - Seçim okunamazsa kural hata verir: Epic 7 türü "hesaplanmadı" sayar ve
//   açık uyarılarına dokunmaz.
// - Bir sütunun kaynağı (Günlük, ClickUp, 360) okunamazsa da kural hata
//   verir (okunamayanKaynak); ekrandaki gibi nedeni düşürmek açık uyarıyı
//   kapatırdı (PO, 14 Aralık).
// - Gelişim işareti yalnızca E5-T06'nın verisi varken hesaplanır.

async function oku(): Promise<EkipDikkatGirdisi | null> {
  const [veri, { kaynaklar }, kritikEsik, ilerlemeVerisi] = await Promise.all([
    programIlerlemesiVerisiniOku(),
    ilerlemeKaynaklariniOku(),
    kritikEsigiOku(),
    ilerlemeIsaretleriniOku(),
  ]);
  if (veri === null) throw new Error("Program İlerlemesi seçimi okunamadı.");

  const ilerleme = programIlerlemesi(veri, undefined);
  const { sprint } = ilerleme;
  if (sprint === null || !ilerleme.aktifSprintMi) return null;

  const gelisim =
    ilerlemeVerisi && ilerleme.satirlar.length > 0
      ? await gelisimDonemleriniGetir(
          ilerleme.sprintler
            .filter((s) => s.baslangic <= sprint.baslangic)
            .map((s) => s.id),
        )
      : null;
  const gelisimSayimlari =
    ilerlemeVerisi && gelisim?.durum === "tamam"
      ? ekipGelisimIsaretleri(
          ilerlemeVerisi,
          gelisimIsaretSprinti(
            sprint,
            ilerleme.aktifSprintMi,
            ilerleme.sprintler,
            gelisim.satirlar,
          ),
          ilerleme.satirlar,
          donemSprintHaritasi(gelisim.satirlar),
        ).sayimlar
      : null;

  const eksik = okunamayanKaynak(
    kaynaklar,
    gelisim === null || gelisim.durum === "tamam",
  );
  if (eksik !== null) throw new Error(`${eksik} okunamadı.`);

  return {
    ekipler: ilerleme.satirlar,
    sprint,
    kaynaklar,
    kritikEsik,
    gelisimSayimlari,
  };
}

/** Uyarılar sayfasının çağırdığı kural (lib/supabase/uyari-kurallari.ts). */
export const ekipDikkatKurali = kuralKur({ oku });
