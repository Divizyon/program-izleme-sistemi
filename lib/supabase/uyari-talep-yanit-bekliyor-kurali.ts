import "server-only";

import { talepEslesmesiniGetir } from "@/lib/supabase/talep-ekip-sprint-deposu";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { EPIC7_ESIKLERI, type UyariKurali } from "@/lib/uyari";
import {
  TALEP_YANIT_BEKLIYOR,
  talepYanitBekliyorDurumlari,
} from "@/lib/uyari-talep-yanit-bekliyor";

// "Talep yanıt bekliyor" kuralının veri ucu · E7-T02. Epic 7 (E7-T01) bu
// kuralı Uyarılar sayfası açılınca ya da Yenile'de çağırır.
//
// - Talepler, ekip ve ilk yanıt E6-T07'nin eşlemesinden
//   (talepEslesmesiniGetir): izin, okuma ve import_log onun içinde. Talep
//   sahibi bu dosyadan dışarı çıkmaz.
// - Ekip adları ortak.squads'tan, kullanıcının oturumuyla.
// - Talep verisi okunamazsa kural hata verir: Epic 7 bu türü "hesaplanmadı"
//   sayar ve açık uyarılarına dokunmaz (veri yokken uyarı kapanmasın).
// - Eşik Epic 7'nin ayar tablosundan gelecek (E7-T01 şeması); o gelene kadar
//   varsayılan 10 gün.

export function talepYanitBekliyorKurali(
  esikGun: number = EPIC7_ESIKLERI.talep_suresi_gun.varsayilan,
): UyariKurali {
  return {
    tur: TALEP_YANIT_BEKLIYOR,
    async hesapla() {
      const [eslesme, ekipler] = await Promise.all([
        talepEslesmesiniGetir(),
        (await sunucuIstemcisi())
          .schema("ortak")
          .from("squads")
          .select("id, name"),
      ]);
      if (eslesme.durum !== "tamam") {
        throw new Error("Talep verisi okunamadı");
      }
      if (ekipler.error) {
        throw new Error(`Ekipler okunamadı: ${ekipler.error.message}`);
      }
      return talepYanitBekliyorDurumlari(
        eslesme.talepler,
        new Map(ekipler.data.map((e) => [e.id, e.name])),
        { simdi: new Date(), esikGun },
      );
    },
  };
}
