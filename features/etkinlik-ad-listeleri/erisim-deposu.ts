import "server-only";

import type { EtkinlikAdListesiErisimKaydiDeposu } from "./erisim";

// YER TUTUCU · E10-T04. izleme.participant_access_log etkinlik hedefini ve
// "etkinlik_ad_listesi" ekranını henüz kabul etmiyor (divizyon-veri'de ayrı
// iş, Teknik Liderlik kararı bekliyor). Tablo hazır olunca bu dosya, kaydı
// service_role ile yazan gerçek depoyla değişir (lib/supabase/
// erisim-kaydi-deposu.ts gibi); ekran ve listeler değişmez.
//
// Kayıt yazılamazsa liste açılmaz kuralı gereği yer tutucu her çağrıda hata
// verir: gerçek depo gelene kadar ad listeleri bilerek kapalı kalır.
export const etkinlikAdListesiErisimKaydiDeposu: EtkinlikAdListesiErisimKaydiDeposu =
  {
    async ekle() {
      throw new Error(
        "Etkinlik ad listesi erişim kaydı henüz yazılamıyor: participant_access_log etkinlik hedefini kabul etmiyor.",
      );
    },
  };
