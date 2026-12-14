import "server-only";

import { talepEslesmesiniGetir } from "@/lib/supabase/talep-ekip-sprint-deposu";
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
// - Ekip adı tutulmaz (divizyon-veri#259); ekranda kaynaktan okunur.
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
      const eslesme = await talepEslesmesiniGetir();
      if (eslesme.durum !== "tamam") {
        throw new Error("Talep verisi okunamadı");
      }
      return talepYanitBekliyorDurumlari(eslesme.talepler, {
        simdi: new Date(),
        esikGun,
      });
    },
  };
}
