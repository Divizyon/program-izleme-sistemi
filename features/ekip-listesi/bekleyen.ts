import { gecikme } from "@/lib/gecikme";
import { tamamlandiMi } from "@/lib/is-sayim";
import { kapsamdakiKartlar } from "@/lib/plan-durumu";
import { formatGun } from "@/lib/tarih";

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

// Bekleyen işler listesi · T-55.1 (US-55)
//
// Seçilen ekibin programın aktif sprintindeki (ya da filtrede seçilen
// sprintteki, T-60.1), durumu CLOSED olmayan US kartları; her kart bir kez. Kapsam ortak iş sayım kuralından (T-53.0),
// gecikme ortak gecikme kuralından (T-47.0) gelir; burada yeniden yazılmaz.
// Böylece liste uzunluğu ekip satırındaki "Bekleyen" sayısıyla aynıdır.
//
// Sorumlu ve "Açık engel var" gösterilmez: ClickUp kişileri tutulmuyor, engel
// bilgisi ekrana kapalı (PO kararı, 6 Aralık 2026).

export const TARIH_BELIRLENMEDI = "Tarih belirlenmedi";
export const GECIKMIS = "Gecikmiş";
export const TUM_ISLER_TAMAMLANDI = "Bu sprintteki tüm işler tamamlandı";
export const SPRINTTE_KART_YOK = "Sprintte kart yok";

export interface BekleyenIs {
  id: string;
  baslik: string;
  /** Ekranda: "12.12.2026" ya da "Tarih belirlenmedi". */
  hedefTarihMetni: string;
  gecikmis: boolean;
  /** Yalnız ekip seçilmeden açılan listede (bütün ekipler) dolu. */
  ekip?: IsinEkibi;
}

export interface BekleyenListesi {
  ekipAdi: string;
  /** Gösterilen sprintin adı; aktif sprint yoksa null. */
  sprintAdi: string | null;
  isler: BekleyenIs[];
  /** Liste boşsa gösterilecek metin; doluysa null. */
  bosMetni: string | null;
}

/** Ekip seçilen programda yoksa null. */
export function bekleyenIsler(
  girdi: EkipListesiGirdisi,
  programId: number,
  ekipAnahtari: string,
  sprintSecimi: SprintSecimi = SPRINT_SECIMI_VARSAYILAN,
): BekleyenListesi | null {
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

  const kapsam = kapsamdakiKartlar(
    girdi.kartlar.filter(
      (k) => k.ekip === ekip.anahtar && k.sprintId === sprint.id,
    ),
  );
  const basliklar = new Map(girdi.kartlar.map((k) => [k.id, k.baslik]));

  // Hedef tarihi en yakın olan üstte; tarihsizler sonda.
  const isler = kapsam
    .filter((k) => !tamamlandiMi(k.durum))
    .sort(
      (a, b) =>
        String(a.hedefTarih ?? "9999").localeCompare(
          String(b.hedefTarih ?? "9999"),
        ) || a.id.localeCompare(b.id),
    )
    .map((k) => ({
      id: k.id,
      baslik: basliklar.get(k.id) ?? k.id,
      hedefTarihMetni:
        typeof k.hedefTarih === "string"
          ? formatGun(k.hedefTarih)
          : TARIH_BELIRLENMEDI,
      gecikmis: gecikme(k, girdi.simdi).durum === "gecikmis",
    }));

  return {
    ekipAdi: ekip.ad,
    sprintAdi: sprint.ad,
    isler,
    bosMetni:
      isler.length > 0
        ? null
        : kapsam.length > 0
          ? TUM_ISLER_TAMAMLANDI
          : SPRINTTE_KART_YOK,
  };
}

/**
 * Ekip seçilmeden açılınca (deneme/ui-ux: menüden açılan sayfa) programın
 * bütün ekiplerinin bekleyen işleri; her iş ekibiyle, ekip sırasıyla. Ekip
 * başına liste yukarıdaki kuralla kurulur, burada yalnız birleştirilir.
 */
export function tumEkiplerinBekleyenIsleri(
  girdi: EkipListesiGirdisi,
  programId: number,
  sprintSecimi: SprintSecimi = SPRINT_SECIMI_VARSAYILAN,
): BekleyenListesi {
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
  const isler = programinEkipleri(girdi, programId).flatMap((e) =>
    (bekleyenIsler(girdi, programId, e.anahtar, sprintSecimi)?.isler ?? []).map(
      (is) => ({ ...is, ekip: { anahtar: e.anahtar, ad: e.ad } }),
    ),
  );
  return {
    ekipAdi: TUM_EKIPLER,
    sprintAdi: sprint.ad,
    isler,
    bosMetni: isler.length > 0 ? null : TUM_ISLER_TAMAMLANDI,
  };
}
