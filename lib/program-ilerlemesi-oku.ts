import "server-only";

import { istanbulGunu } from "@/lib/devam";
import { ekipListesiVerisiniOku } from "@/lib/ekip-listesi-oku";
import {
  katilimKaynaginiKur,
  type IlerlemeKaynaklari,
} from "@/lib/program-ilerlemesi";
import type { SonGuncellemeVerisi } from "@/lib/son-guncelleme";
import {
  okumaGuncellemesi,
  sonBasariliGuncellemeyiOku,
} from "@/lib/son-guncelleme-oku";
import { gunlukKatiliminiOku } from "@/lib/supabase/gunluk-katilim-deposu";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

// Program İlerlemesi'nin Katılım ve Üretim sütunlarının verisi · E6-T02.
// Ekran (E6-T01) satırları ve sprinti kendi kurar; hücreler bu kaynaklardan
// lib/program-ilerlemesi.ts · ekipSutunlari ile hesaplanır.
//
// Epic 2 ve 3'ün okumaları yeniden kullanılır, ayrıca yazılmaz:
//   - Katılım: Dijital Günlük katılım okuması (gunlukKatiliminiOku; rol
//     kontrolü ve service_role orada, K4) ve ortak.squad_members,
//     ortak.iterations, ortak.events (kullanıcının oturumuyla, RLS). Ekip
//     özetiyle aynı okuma. Katılımcı verisi sunucuda kalır; ekrana yalnızca
//     ekip oranı gider.
//   - Üretim: ekip listesinin okuması (ekipListesiVerisiniOku; ortak ve
//     izleme tabloları, RLS).
//   - Son güncelleme (T-24.1): katılım için Günlük'ün son güncellemesi
//     (katılım ekranları gibi), üretim için ClickUp'ın son başarılı
//     güncellemesi (ekip listesi gibi).
//
// Bir kaynak okunamazsa yalnızca o sütun "Veri yok" olur (AC-04); okuma hiç
// null dönmez.

export interface IlerlemeKaynaklariVerisi {
  kaynaklar: IlerlemeKaynaklari;
  /** Sütunların son güncellemesi. */
  sonGuncelleme: {
    katilim: SonGuncellemeVerisi;
    uretim: SonGuncellemeVerisi;
  };
}

export async function ilerlemeKaynaklariniOku(): Promise<IlerlemeKaynaklariVerisi> {
  const bugun = istanbulGunu(new Date());
  const ortak = (await sunucuIstemcisi()).schema("ortak");

  const [
    iterasyonlar,
    uyelikler,
    olaylar,
    katilim,
    uretim,
    uretimGuncellemesi,
  ] = await Promise.all([
    ortak.from("iterations").select("id, name, starts_on, ends_on"),
    ortak
      .from("squad_members")
      .select("squad_id, user_id, member_role, joined_on, left_on"),
    ortak.from("events").select("id, iteration_id"),
    gunlukKatiliminiOku(),
    ekipListesiVerisiniOku(),
    sonBasariliGuncellemeyiOku("clickup"),
  ]);
  // Katılımın son güncellemesi okumanın kendisinden (Performans 2); okumadan sonra.
  const katilimGuncellemesi = await okumaGuncellemesi("gunluk");

  return {
    kaynaklar: {
      // Program, üyelik ya da etkinlik okunamazsa katılım hesaplanamaz.
      katilim:
        iterasyonlar.error || uyelikler.error || olaylar.error
          ? null
          : katilimKaynaginiKur(
              katilim,
              uyelikler.data,
              iterasyonlar.data,
              olaylar.data,
              bugun,
            ),
      uretim,
    },
    sonGuncelleme: {
      katilim: katilimGuncellemesi,
      uretim: uretimGuncellemesi,
    },
  };
}
