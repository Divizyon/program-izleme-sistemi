import "server-only";

import { ekipDikkatKurali } from "@/lib/supabase/uyari-ekip-dikkat-kurali";
import { talepYanitBekliyorKurali } from "@/lib/supabase/uyari-talep-yanit-bekliyor-kurali";
import { urunHedefiGerisindeKurali } from "@/lib/supabase/uyari-urun-hedefi-kurali";
import type { UyariKurali } from "@/lib/uyari";

// Uyarılar sayfasının çağırdığı kural fonksiyonları · E7-T01.
//
// Her epic kendi türünün kuralını yazar (UyariKurali) ve buraya ekler;
// kapalı türün kuralı çağrılmaz (alert_types.is_enabled). Kuralı henüz
// eklenmemiş tür hesaplanmaz; açık uyarısı da olmaz.
//
// Eklenecekler: Birden fazla dönem ilerleme yok (E7-T03), Epic 2, 3, 5 ve
// 10'un türleri.
export const UYARI_KURALLARI: readonly UyariKurali[] = [
  // Talep yanıt bekliyor (E7-T02, 155).
  talepYanitBekliyorKurali,
  // Ekip dikkat ve Ürün hedefinin gerisinde (E6-T12).
  ekipDikkatKurali,
  urunHedefiGerisindeKurali,
];
