import type {
  Degerlendirici,
  DonemSecenegi as KarsilastirmaSecenegi,
  EkipPuanKaydi,
  PuanKaydi,
} from "@/lib/donem-karsilastirma";

import { AKRAN_TURU, akranEsigiAltinda, type AkranSayimi } from "./akran-esigi";
import type { DonemSecenegi } from "./donem-secimi";

// İki dönem karşılaştırmasının girdisi · E5-T04
//
// 360 satırlarını lib/donem-karsilastirma.ts'in beklediği kayıtlara çevirir.
// Sunucuda (okuma.ts) ve yalnız kişi düzeyi yetkisinde çalışır: kayıtlar
// katılımcı × yetkinlik puanıdır.
//
//   - Dönem: E5-T01 seçeneği (sprint başına; içinde sprintin ekip dönemleri).
//     Yalnız puanı olan seçenekler karşılaştırılır, sıra E5-T01'deki gibi
//     (en yeni üstte).
//   - Toplam: kişinin seviye satırındaki yetkinlik puanı (competency_score);
//     E5-T02'nin program sonucuyla aynı kaynak.
//   - Türler: pizle_360_tur_v1 (self, teammate, mentor, program_team).
//   - Akran eşiği (akran-esigi.ts): akran puanı eşik altındaysa gösterilmez.
//     360 Toplam puanını boş verdiyse ve kişi eşik altındaysa neden "akran
//     sayısı 3'ten az" yazılır. Eşik altındaki kişinin akran satırı hiç
//     gelmediyse de akran puanı "eşik altında" sayılır.
//   - Ekip: 360'ın ekip ortalaması (team_competency_score; PO K11), yalnız
//     Toplam'da.
//
// Puanlar yuvarlanmaz, yeniden hesaplanmaz.

/** pizle_360_v1 satırının kullanılan alanları (okuma.ts'te doğrulanmış). */
export interface KarsilastirmaSonucSatiri {
  period_id: string;
  team_name: string;
  participant_id?: string;
  competency_id?: string | number;
  indicator: string;
  level_label?: string;
  competency_score?: number;
  team_competency_score?: number;
  teammate_score?: number;
}

/** pizle_360_tur_v1 satırının kullanılan alanları. */
export interface KarsilastirmaTurSatiri {
  period_id: string;
  participant_id: string;
  competency_id: string | number;
  rater_type: string;
  score?: number;
}

export interface KarsilastirmaVerisi {
  /** Puanı olan seçenekler, en yeni üstte. */
  secenekler: KarsilastirmaSecenegi[];
  kayitlar: PuanKaydi[];
  ekipPuanlari: EkipPuanKaydi[];
}

const TUR_KODLARI: Readonly<Record<string, Degerlendirici>> = {
  self: "oz",
  [AKRAN_TURU]: "akran",
  mentor: "mentor",
  program_team: "program",
};

export function karsilastirmaGirdisiKur(girdi: {
  sonuclar: readonly KarsilastirmaSonucSatiri[];
  turler: readonly KarsilastirmaTurSatiri[];
  secenekler: readonly DonemSecenegi[];
  akranSayimi: AkranSayimi;
  kisiAdi: (katilimciId: string) => string;
  yetkinlikAdi: (yetkinlikId: string) => string;
}): KarsilastirmaVerisi {
  const secenegi = new Map<string, string>();
  for (const s of girdi.secenekler) {
    for (const id of s.donemIdleri) secenegi.set(id, s.anahtar);
  }
  const kk = (donemId: string, kisiId: string) => `${donemId}:${kisiId}`;

  // Kişinin dönemdeki ekibi ve akran puanı (score satırı).
  const ekibi = new Map<string, string>();
  const akranPuani = new Map<string, number | null>();
  for (const s of girdi.sonuclar) {
    if (!s.participant_id) continue;
    ekibi.set(kk(s.period_id, s.participant_id), s.team_name);
    if (s.indicator === "score") {
      akranPuani.set(
        kk(s.period_id, s.participant_id),
        s.teammate_score ?? null,
      );
    }
  }
  // Kişinin score satırı da dönemin ilişki satırı da yoksa eşik bilinmez;
  // "eşik altında" sayılmaz (neden "değerlendirmesi yok" kalır).
  const esikAltinda = (donemId: string, kisiId: string) =>
    (akranPuani.has(kk(donemId, kisiId)) ||
      girdi.akranSayimi.iliskiliDonemler.has(donemId)) &&
    akranEsigiAltinda(
      donemId,
      kisiId,
      girdi.akranSayimi,
      akranPuani.get(kk(donemId, kisiId)) ?? null,
    );

  const kayitlar: PuanKaydi[] = [];
  const ekipPuanlari: EkipPuanKaydi[] = [];
  const akranVar = new Set<string>();
  const toplamlar: PuanKaydi[] = [];

  for (const s of girdi.sonuclar) {
    const donem = secenegi.get(s.period_id);
    if (donem === undefined) continue;
    if (s.indicator !== "level" || s.level_label === undefined) continue;
    if (s.competency_id === undefined) continue;
    const yetkinlik = girdi.yetkinlikAdi(String(s.competency_id));
    if (!s.participant_id) {
      if (s.team_competency_score !== undefined) {
        ekipPuanlari.push({
          donem,
          ekip: s.team_name,
          yetkinlik,
          puan: s.team_competency_score,
        });
      }
      continue;
    }
    const puan = s.competency_score ?? null;
    const kayit: PuanKaydi = {
      donem,
      katilimciId: s.participant_id,
      katilimciAdi: girdi.kisiAdi(s.participant_id),
      ekip: s.team_name,
      yetkinlik,
      degerlendirici: "genel",
      puan,
      akranEsigiAltinda:
        puan === null && esikAltinda(s.period_id, s.participant_id),
    };
    kayitlar.push(kayit);
    toplamlar.push({ ...kayit, donem: s.period_id });
  }

  for (const t of girdi.turler) {
    const donem = secenegi.get(t.period_id);
    const tur = TUR_KODLARI[t.rater_type];
    const ekip = ekibi.get(kk(t.period_id, t.participant_id));
    if (donem === undefined || tur === undefined || ekip === undefined) {
      continue;
    }
    const yetkinlik = girdi.yetkinlikAdi(String(t.competency_id));
    const altinda =
      tur === "akran" &&
      akranEsigiAltinda(
        t.period_id,
        t.participant_id,
        girdi.akranSayimi,
        t.score ?? null,
      );
    if (tur === "akran") {
      akranVar.add(`${kk(t.period_id, t.participant_id)}:${yetkinlik}`);
    }
    kayitlar.push({
      donem,
      katilimciId: t.participant_id,
      katilimciAdi: girdi.kisiAdi(t.participant_id),
      ekip,
      yetkinlik,
      degerlendirici: tur,
      puan: altinda ? null : (t.score ?? null),
      akranEsigiAltinda: altinda,
    });
  }

  // Eşik altındaki kişinin akran satırı hiç gelmediyse: akran puanı da eşik
  // altında sayılır (neden "değerlendirmesi yok" değil, "3'ten az akran").
  for (const k of toplamlar) {
    const donemId = k.donem;
    if (akranVar.has(`${kk(donemId, k.katilimciId)}:${k.yetkinlik}`)) continue;
    if (!esikAltinda(donemId, k.katilimciId)) continue;
    kayitlar.push({
      ...k,
      donem: secenegi.get(donemId)!,
      degerlendirici: "akran",
      puan: null,
      akranEsigiAltinda: true,
    });
  }

  const puanli = new Set([
    ...kayitlar.map((k) => k.donem),
    ...ekipPuanlari.map((k) => k.donem),
  ]);
  return {
    secenekler: girdi.secenekler
      .filter((s) => puanli.has(s.anahtar))
      .map((s) => ({ anahtar: s.anahtar, ad: s.ad })),
    kayitlar,
    ekipPuanlari,
  };
}
