// Başlangıç planının hafta ve tarihe göre görünümü · T-41.2
//
// US-41: Direktör, sprint başında hangi epic'ler için hangi teslim
// tarihlerinin belirlendiğini görür; seçtiği haftada ekipten hangi
// teslimlerin beklendiğini anlar (AC-41.2, AC-41.3).
// Kuralın yazılı hali docs/kurallar/sprint-baslangic-plani.md'de
// ("Görünüm" bölümü).
//
// Özet:
//   Plan kaydı (T-41.1) iki ayrı sayıyla gösterilir:
//     Seçilen hafta: ilk teslim tarihi haftanın Pazartesi'si ile Pazar'ı
//       arasında olan epic'ler (iki uç gün dahil; hafta T-20.0 ile aynı,
//       Türkiye saati).
//     Bugüne kadar: ilk teslim tarihi bugün ya da daha önce olan epic'ler.
//   Teslim tarihi olmayan epic sayılara girmez, ayrı listede görünür.
//   Kayıt yoksa "Başlangıç planı kaydı bulunmuyor"; bir bölümde epic yoksa
//   "Başlangıçta teslim planlanmadı".

import { haftaAraligi, type Gun } from "./devam";
import {
  planGorunumu,
  type PlanEpigi,
  type SprintBaslangicPlani,
} from "./sprint-baslangic-plani";

export const TESLIM_PLANLANMADI_METNI = "Başlangıçta teslim planlanmadı";
export const TESLIM_TARIHI_EKSIK_METNI = "Teslim tarihi eksik";

export interface PlanBolumu {
  /** Bölümün gün aralığı ("YYYY-AA-GG"); bugüne kadarda başlangıç yok. */
  baslangic: Gun | null;
  bitis: Gun;
  /** İlk teslim tarihine, sonra ada göre sıralı. */
  epicler: readonly PlanEpigi[];
  sayi: number;
  /** Bölüm boşsa "Başlangıçta teslim planlanmadı", değilse null. */
  bosMetni: string | null;
}

export type PlanOzeti =
  | { durum: "kayit_yok"; metin: string }
  | {
      durum: "var";
      kayit: SprintBaslangicPlani;
      hafta: PlanBolumu;
      buguneKadar: PlanBolumu;
      /** Teslim tarihi olmayan epic'ler; sayılara girmez. */
      tarihiEksik: readonly PlanEpigi[];
    };

function sirala(epicler: readonly PlanEpigi[]): PlanEpigi[] {
  return [...epicler].sort(
    (a, b) =>
      (a.ilkTeslimTarihi ?? "").localeCompare(b.ilkTeslimTarihi ?? "") ||
      a.ad.localeCompare(b.ad, "tr"),
  );
}

function bolum(
  baslangic: Gun | null,
  bitis: Gun,
  epicler: readonly PlanEpigi[],
): PlanBolumu {
  const secilen = sirala(
    epicler.filter((epic) => {
      const gun = epic.ilkTeslimTarihi;
      if (gun === null) return false;
      return (baslangic === null || gun >= baslangic) && gun <= bitis;
    }),
  );
  return {
    baslangic,
    bitis,
    epicler: secilen,
    sayi: secilen.length,
    bosMetni: secilen.length === 0 ? TESLIM_PLANLANMADI_METNI : null,
  };
}

/**
 * Ekranın kullanacağı özet. `kayit` veritabanından okunan plan kaydıdır
 * (yoksa null); planGorunumu() ile doğrulanır, bozuk kayıt hata fırlatır.
 * `secilenGun` haftanın herhangi bir günü olabilir.
 */
export function planOzeti(
  kayit: unknown,
  secilenGun: Gun,
  bugun: Gun,
): PlanOzeti {
  const gorunum = planGorunumu(kayit);
  if (gorunum.durum === "veri_yok") {
    return { durum: "kayit_yok", metin: gorunum.metin };
  }

  const { epicler } = gorunum.kayit;
  const hafta = haftaAraligi(secilenGun);
  return {
    durum: "var",
    kayit: gorunum.kayit,
    hafta: bolum(hafta.baslangic, hafta.bitis, epicler),
    buguneKadar: bolum(null, bugun, epicler),
    tarihiEksik: sirala(epicler.filter((e) => e.ilkTeslimTarihi === null)),
  };
}
