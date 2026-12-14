import "server-only";

import type { UyariKurali } from "@/lib/uyari";

// Uyarılar sayfasının çağırdığı kural fonksiyonları · E7-T01.
//
// Her epic kendi türünün kuralını yazar (UyariKurali) ve buraya ekler;
// kapalı türün kuralı çağrılmaz (alert_types.is_enabled). Kuralı henüz
// eklenmemiş tür hesaplanmaz; açık uyarısı da olmaz.
//
// Eklenecekler: Talep yanıt bekliyor (E7-T02, 155), Birden fazla dönem
// ilerleme yok (E7-T03), Ekip dikkat ve Ürün hedefinin gerisinde (E6-T12),
// Epic 2, 3, 5 ve 10'un türleri.
export const UYARI_KURALLARI: readonly UyariKurali[] = [];
