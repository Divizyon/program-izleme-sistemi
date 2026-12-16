import { bekleyenIsler, tumEkiplerinBekleyenIsleri } from "./bekleyen";
import {
  SPRINT_SECIMI_VARSAYILAN,
  type EkipListesiGirdisi,
  type SprintSecimi,
} from "./liste";
import { tamamlananIsler, tumEkiplerinTamamlananIsleri } from "./tamamlanan";

// Tamamlanan / Bekleyen iş sayıları · T-60.1 (US-60, AC-60.2, AC-60.3)
//
// Seçilen ekibin, seçilen sprintteki (sprint seçilmediyse aktif sprintteki)
// tamamlanan ve bekleyen iş sayıları. Sayılar iki listenin kendi uzunluğundan
// alınır; böylece ekrandaki sayı ile liste her zaman aynıdır. Eşleşen kart ya
// da aktif sprint yoksa iki sayı da 0 olur.

export interface ListeSayilari {
  tamamlanan: number;
  bekleyen: number;
}

/** Ekip seçilen programda yoksa null. */
export function listeSayilari(
  girdi: EkipListesiGirdisi,
  programId: number,
  ekipAnahtari: string,
  sprintSecimi: SprintSecimi = SPRINT_SECIMI_VARSAYILAN,
): ListeSayilari | null {
  const tamamlanan = tamamlananIsler(
    girdi,
    programId,
    ekipAnahtari,
    sprintSecimi,
  );
  const bekleyen = bekleyenIsler(girdi, programId, ekipAnahtari, sprintSecimi);
  if (!tamamlanan || !bekleyen) return null;
  return {
    tamamlanan: tamamlanan.isler.length,
    bekleyen: bekleyen.isler.length,
  };
}

/** Ekip seçilmeden açılan listelerde bütün ekiplerin sayıları (deneme/ui-ux). */
export function tumEkiplerinSayilari(
  girdi: EkipListesiGirdisi,
  programId: number,
  sprintSecimi: SprintSecimi = SPRINT_SECIMI_VARSAYILAN,
): ListeSayilari {
  return {
    tamamlanan: tumEkiplerinTamamlananIsleri(girdi, programId, sprintSecimi)
      .isler.length,
    bekleyen: tumEkiplerinBekleyenIsleri(girdi, programId, sprintSecimi).isler
      .length,
  };
}
