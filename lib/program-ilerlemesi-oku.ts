import "server-only";

import { istanbulGunu, type Gun } from "@/lib/devam";
import type { Sprint } from "@/lib/ekip-listesi";
import { ekipListesiVerisiniOku } from "@/lib/ekip-listesi-oku";
import {
  katilimKaynaginiKur,
  programSprintleri,
  type ProgramIlerlemesiGirdisi,
} from "@/lib/program-ilerlemesi";
import type { SonGuncellemeVerisi } from "@/lib/son-guncelleme";
import {
  sonBasariliGuncellemeyiOku,
  sonGuncellemeyiOku,
} from "@/lib/son-guncelleme-oku";
import { gunlukKatiliminiOku } from "@/lib/supabase/gunluk-katilim-deposu";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

// Program İlerlemesi'nin verisi · E6-T02. Ekrandan bağımsızdır; ekran
// (E6-T01) bunu okur, sprinti seçer (lib/program-secimi.ts · sprintSec) ve
// lib/program-ilerlemesi.ts · programIlerlemesi ile satırları kurar.
//
// Epic 2 ve 3'ün okumaları yeniden kullanılır, ayrıca yazılmaz:
//   - Katılım: Dijital Günlük katılım okuması (gunlukKatiliminiOku; rol
//     kontrolü ve service_role orada, K4) ve ortak.squad_members,
//     ortak.iterations, ortak.events (kullanıcının oturumuyla, RLS). Ekip
//     özetiyle aynı okuma.
//   - Üretim: ekip listesinin okuması (ekipListesiVerisiniOku; ortak ve
//     izleme tabloları, RLS).
//   - Son güncelleme (T-24.1): katılım için Günlük'ün son güncellemesi
//     (katılım ekranı gibi), üretim için ClickUp'ın son başarılı güncellemesi
//     (ekip listesi gibi).
//
// Bir kaynak okunamazsa yalnızca o sütun "Veri yok" olur (AC-04). Ekipler ya
// da sprintler okunamazsa ekran hiçbir şey gösteremez: null.

export interface ProgramIlerlemesiVerisi {
  bugun: Gun;
  /** Seçilebilecek sprintler (bugünkü programın), başlangıca göre sıralı. */
  sprintler: Sprint[];
  girdi: ProgramIlerlemesiGirdisi;
  /** Sütunların son güncellemesi. */
  sonGuncelleme: {
    katilim: SonGuncellemeVerisi;
    uretim: SonGuncellemeVerisi;
  };
}

/** Ekipler ya da sprintler okunamazsa null; ekran bunu söyler. */
export async function programIlerlemesiVerisiniOku(): Promise<ProgramIlerlemesiVerisi | null> {
  const bugun = istanbulGunu(new Date());
  const ortak = (await sunucuIstemcisi()).schema("ortak");

  const [
    squadlar,
    iterasyonlar,
    sprintler,
    uyelikler,
    olaylar,
    katilim,
    uretim,
    katilimGuncellemesi,
    uretimGuncellemesi,
  ] = await Promise.all([
    ortak.from("squads").select("id, app_id, name"),
    ortak.from("iterations").select("id, name, starts_on, ends_on"),
    ortak.from("sprints").select("id, iteration_id, name, starts_on, ends_on"),
    ortak
      .from("squad_members")
      .select("squad_id, user_id, member_role, joined_on, left_on"),
    ortak.from("events").select("id, iteration_id"),
    gunlukKatiliminiOku(),
    ekipListesiVerisiniOku(),
    sonGuncellemeyiOku("gunluk"),
    sonBasariliGuncellemeyiOku("clickup"),
  ]);
  if (squadlar.error || iterasyonlar.error || sprintler.error) return null;

  return {
    bugun,
    sprintler: programSprintleri(iterasyonlar.data, sprintler.data, bugun),
    girdi: {
      ekipler: squadlar.data.map((s) => ({
        id: s.id,
        appId: s.app_id,
        ad: s.name,
      })),
      // Üyelik ya da etkinlik okunamazsa katılım hesaplanamaz.
      katilim:
        uyelikler.error || olaylar.error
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
