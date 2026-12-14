import "server-only";

import { talepEslesmesiniGetir } from "@/lib/supabase/talep-ekip-sprint-deposu";
import { uyariEsiginiOku } from "@/lib/supabase/uyari-esigi-deposu";
import {
  TALEP_YANIT_BEKLIYOR,
  talepYanitBekliyorKurali as kuralKur,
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
// - Eşik Epic 7'nin ayar tablosundan (alert_types.threshold_value), talep
//   okumasıyla aynı anda; tabloda değer yoksa varsayılan 10 gün.

/** Uyarılar sayfasının çağırdığı kural (lib/supabase/uyari-kurallari.ts). */
export const talepYanitBekliyorKurali = kuralKur({
  talepler: talepEslesmesiniGetir,
  esik: () => uyariEsiginiOku(TALEP_YANIT_BEKLIYOR),
});
