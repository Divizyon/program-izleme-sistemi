import { tamamlandiMi } from "@/lib/is-sayim";
import { kapsamdakiKartlar } from "@/lib/plan-durumu";
import { formatTarih } from "@/lib/tarih";

import { SPRINTTE_KART_YOK } from "./bekleyen";
import {
  AKTIF_SPRINT_YOK,
  aktifSprint,
  programinEkipleri,
  SPRINT_SECIMI_VARSAYILAN,
  TUM_EKIPLER,
  type EkipListesiGirdisi,
  type IsinEkibi,
  type SprintSecimi,
} from "./liste";

// Tamamlanan işler listesi · T-54.1 (US-54)
//
// Seçilen ekibin programın aktif sprintindeki (ya da filtrede seçilen
// sprintteki, T-60.1), durumu CLOSED olan US kartları; her kart bir kez.
// Kapsam ortak iş sayım kuralından (T-53.0) gelir; böylece liste uzunluğu ekip
// satırındaki "Tamamlanan" sayısıyla aynıdır.
//
// Sıralama: en son kapanan kart en üstte; kapanış zamanı eşitse (ya da ikisi
// de boşsa) US kimliği artan sırada. Kapanış tarihi boş kartlar listenin
// sonuna gider.
//
// Atanan kişi / sorumlu saklanmaz ve gösterilmez (PO kararı, 6 Aralık 2026).

export const KAPANIS_TARIHI_YOK = "Kapanış tarihi yok";
export const HENUZ_TAMAMLANAN_YOK = "Bu sprintte henüz tamamlanan iş yok";

export interface TamamlananIs {
  id: string;
  baslik: string;
  /** Son CLOSED zamanı (ISO); bilinmiyorsa null. */
  kapanisZamani: string | null;
  /** Ekranda (tr-TR, Europe/Istanbul): "8 Aralık 2026" ya da "Kapanış tarihi yok". */
  kapanisTarihiMetni: string;
  /** Yalnız ekip seçilmeden açılan listede (bütün ekipler) dolu. */
  ekip?: IsinEkibi;
}

export interface TamamlananListesi {
  ekipAdi: string;
  /** Gösterilen sprintin adı; aktif sprint yoksa null. */
  sprintAdi: string | null;
  isler: TamamlananIs[];
  /** Liste boşsa gösterilecek metin; doluysa null. */
  bosMetni: string | null;
}

function zamanDegeri(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? null : ms;
}

/** Ekip seçilen programda yoksa null. */
export function tamamlananIsler(
  girdi: EkipListesiGirdisi,
  programId: number,
  ekipAnahtari: string,
  sprintSecimi: SprintSecimi = SPRINT_SECIMI_VARSAYILAN,
): TamamlananListesi | null {
  const ekip = programinEkipleri(girdi, programId).find(
    (e) => e.anahtar === ekipAnahtari,
  );
  if (!ekip) return null;

  const sprint =
    sprintSecimi.tur === "sprint"
      ? sprintSecimi.sprint
      : aktifSprint(girdi, programId);
  if (!sprint) {
    return {
      ekipAdi: ekip.ad,
      sprintAdi: null,
      isler: [],
      bosMetni: AKTIF_SPRINT_YOK,
    };
  }

  const ekipKartlari = girdi.kartlar.filter(
    (k) => k.ekip === ekip.anahtar && k.sprintId === sprint.id,
  );
  const kapsam = kapsamdakiKartlar(ekipKartlari);
  const basliklar = new Map(ekipKartlari.map((k) => [k.id, k.baslik]));
  const kapanislar = new Map(
    ekipKartlari.map((k) => [k.id, k.kapanisZamani ?? null]),
  );

  const isler = kapsam
    .filter((k) => tamamlandiMi(k.durum))
    .map((k) => {
      const kapanisZamani = kapanislar.get(k.id) ?? null;
      const ms = zamanDegeri(kapanisZamani);
      return {
        id: k.id,
        baslik: basliklar.get(k.id) ?? k.id,
        kapanisZamani,
        kapanisTarihiMetni:
          ms !== null && kapanisZamani !== null
            ? formatTarih(kapanisZamani)
            : KAPANIS_TARIHI_YOK,
        ms,
      };
    })
    .sort((a, b) => {
      if (a.ms !== null && b.ms !== null && a.ms !== b.ms) {
        return b.ms - a.ms;
      }
      if (a.ms !== null && b.ms === null) return -1;
      if (a.ms === null && b.ms !== null) return 1;
      return a.id.localeCompare(b.id);
    })
    .map(({ id, baslik, kapanisZamani, kapanisTarihiMetni }) => ({
      id,
      baslik,
      kapanisZamani,
      kapanisTarihiMetni,
    }));

  return {
    ekipAdi: ekip.ad,
    sprintAdi: sprint.ad,
    isler,
    bosMetni:
      isler.length > 0
        ? null
        : kapsam.length > 0
          ? HENUZ_TAMAMLANAN_YOK
          : SPRINTTE_KART_YOK,
  };
}

/**
 * Ekip seçilmeden açılınca (deneme/ui-ux: menüden açılan sayfa) programın
 * bütün ekiplerinin tamamlanan işleri; her iş ekibiyle. Ekip başına liste
 * yukarıdaki kuralla kurulur, burada yalnız birleştirilir; sıralama aynı
 * (en son kapanan üstte).
 */
export function tumEkiplerinTamamlananIsleri(
  girdi: EkipListesiGirdisi,
  programId: number,
  sprintSecimi: SprintSecimi = SPRINT_SECIMI_VARSAYILAN,
): TamamlananListesi {
  const sprint =
    sprintSecimi.tur === "sprint"
      ? sprintSecimi.sprint
      : aktifSprint(girdi, programId);
  if (!sprint) {
    return {
      ekipAdi: TUM_EKIPLER,
      sprintAdi: null,
      isler: [],
      bosMetni: AKTIF_SPRINT_YOK,
    };
  }
  const isler = programinEkipleri(girdi, programId)
    .flatMap((e) =>
      (
        tamamlananIsler(girdi, programId, e.anahtar, sprintSecimi)?.isler ?? []
      ).map((is) => ({ ...is, ekip: { anahtar: e.anahtar, ad: e.ad } })),
    )
    .sort((a, b) => {
      const am = zamanDegeri(a.kapanisZamani);
      const bm = zamanDegeri(b.kapanisZamani);
      if (am !== null && bm !== null) return bm - am;
      if (am !== null) return -1;
      if (bm !== null) return 1;
      return 0;
    });
  return {
    ekipAdi: TUM_EKIPLER,
    sprintAdi: sprint.ad,
    isler,
    bosMetni: isler.length > 0 ? null : HENUZ_TAMAMLANAN_YOK,
  };
}
