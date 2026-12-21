// "İlerleme yok" ve "geriledi" işaretleri · E5-T06 (US-5.4.1–5.4.4)
//
// Saf hesap. Girdi E5-T04'ün puan kayıtları ve E5-T05'in envanter
// iterasyonlarıdır; çıktı E5-T07'nin beklediği `IlerlemeVerisi` (dönem
// bazında işaretler ve değerlendirici türüne göre değişim). Tipler ve işaret
// kuralı `lib/ilerleme-isareti.ts`'te.
//
// Karşılaştırma kaynakları:
//   - iki_donem: her dönem, listedeki bir önceki dönemle (E5-T04'ün değişimi,
//     "genel" puan). Katılımcı, ekip, program.
//   - donem_ici_envanter: dönemin envanter iterasyonundaki fark (E5-T05); E5-T11'den beri
//     form bölümü bazında, işaretin "yetkinlik" alanında bölüm adı durur.
//     Katılımcı farkı, ekip ve program ortalaması.
//   - baslangictan_envanter: 360 henüz vermiyor (E5-T05, 11 Aralık); işaret
//     üretilmez.
//
// Öz algı etiketi ve seviye girdi değildir; işareti etkilemez. Açık uçlu
// cevaplar girdiye hiç girmez. Eşik değişince bu fonksiyon yeni eşiklerle
// yeniden çağrılır; saklanan işaret yoktur.
//
// Kimlik: E5-T04 ve E5-T05 yetkinliği adla verir; eşikler ise yetkinlik
// kimliğiyle (deg360.competencies.id) saklanır. Ad, `yetkinlikKimlikleri` ile
// kimliğe çevrilir; eşik kimlikle aranır ve `yetkinlikId` kimlik olur. Kimliği
// bulunamayan yetkinlikte varsayılan eşik kullanılır, `yetkinlikId` ad kalır.
// `ekipId` şimdilik ekip adıdır.

import {
  esigiBul,
  isaretTuru,
  type DegerlendiriciDegisimi,
  type DegerlendiriciTuru,
  type Duzey,
  type IlerlemeVerisi,
  type YetkinlikEsigi,
  type YetkinlikIsareti,
} from "@/lib/ilerleme-isareti";

import {
  ekipDegisimleri,
  katilimciDegisimleri,
  programDegisimi,
  type Degerlendirici,
  type DegisimHucresi,
  type DonemSecenegi,
  type KarsilastirmaSecimi,
  type PuanKaydi,
} from "./donem-karsilastirma";
import type { EnvanterIterasyonu } from "./envanter-ilerlemesi";

/** E5-T04 değerlendirici kodu → 360 `rater_type` (kırılım). */
const KIRILIM_TURLERI: readonly [Degerlendirici, DegerlendiriciTuru][] = [
  ["oz", "self"],
  ["akran", "teammate"],
  ["mentor", "mentor"],
  ["program", "program_team"],
];

export interface IsaretlemeGirdisi {
  /** Dönemler eskiden yeniye (E5-T07'nin `karsilastirmaDonemleri` sırası). */
  donemler: readonly DonemSecenegi[];
  /** E5-T04 girdisi: katılımcı × yetkinlik × dönem × değerlendirici puanı. */
  puanlar: readonly PuanKaydi[];
  /** Dönemin envanter iterasyonu (E5-T05); bilinmeyen dönem listede yok. */
  envanter: readonly { donem: string; iterasyon: EnvanterIterasyonu }[];
  /** Yetkinliklerin geçerli eşikleri, kimlikle (`yetkinlikEsikleriniOku`). */
  esikler: readonly YetkinlikEsigi[];
  varsayilanEsik: number;
  /** Yetkinlik adı → kimlik (`yetkinlikKimlikHaritasi`, 360 sonuçlarından). */
  yetkinlikKimlikleri: ReadonlyMap<string, string>;
}

interface Konu {
  duzey: Duzey;
  ekip: string | null;
  katilimciId: string | null;
  katilimciAdi: string | null;
}

const PROGRAM: Konu = {
  duzey: "program",
  ekip: null,
  katilimciId: null,
  katilimciAdi: null,
};

function fark(h: DegisimHucresi | undefined): number | null {
  return h?.durum === "var" ? h.degisim.fark : null;
}

/** Bir dönem çiftinde, bir değerlendiricide her konunun yetkinlik değişimi. */
function ikiDonemDegisimleri(
  puanlar: readonly PuanKaydi[],
  secim: KarsilastirmaSecimi,
  degerlendirici: Degerlendirici,
): { konu: Konu; yetkinlik: string; degisim: number | null }[] {
  const sonuc: { konu: Konu; yetkinlik: string; degisim: number | null }[] = [];
  for (const y of programDegisimi(puanlar, secim, degerlendirici)) {
    sonuc.push({
      konu: PROGRAM,
      yetkinlik: y.yetkinlik,
      degisim: fark(y.hucre),
    });
  }
  for (const e of ekipDegisimleri(puanlar, secim, degerlendirici)) {
    if (e.durum !== "iki_donem") continue;
    const konu: Konu = {
      duzey: "ekip",
      ekip: e.ekip,
      katilimciId: null,
      katilimciAdi: null,
    };
    for (const y of e.yetkinlikler) {
      sonuc.push({ konu, yetkinlik: y.yetkinlik, degisim: fark(y.hucre) });
    }
  }
  for (const k of katilimciDegisimleri(puanlar, secim, degerlendirici)) {
    const konu: Konu = {
      duzey: "katilimci",
      ekip: k.ekip,
      katilimciId: k.katilimciId,
      katilimciAdi: k.katilimciAdi,
    };
    for (const y of k.yetkinlikler) {
      sonuc.push({ konu, yetkinlik: y.yetkinlik, degisim: fark(y.hucre) });
    }
  }
  return sonuc;
}

function anahtar(konu: Konu, yetkinlik: string): string {
  return [konu.duzey, konu.ekip ?? "", konu.katilimciId ?? "", yetkinlik].join(
    "\u0000",
  );
}

/**
 * Dönem bazında işaretler ve kırılım. Her yetkinlik kendi eşiğine göre
 * işaretlenir; eşiği belirlenmemiş yetkinlikte varsayılan kullanılır ve
 * işarette `varsayilanEsik: true` olur.
 */
export function ilerlemeIsaretle(g: IsaretlemeGirdisi): IlerlemeVerisi {
  const isaretler: YetkinlikIsareti[] = [];
  const kirilim: DegerlendiriciDegisimi[] = [];

  const isaretKoy = (
    donem: string,
    konu: Konu,
    yetkinlik: string,
    degisim: number | null,
    kaynak: YetkinlikIsareti["kaynak"],
  ): YetkinlikIsareti | null => {
    const kimlik = g.yetkinlikKimlikleri.get(yetkinlik) ?? null;
    const e =
      kimlik === null
        ? { esik: g.varsayilanEsik, varsayilan: true }
        : esigiBul(g.esikler, kimlik, g.varsayilanEsik);
    const tur = isaretTuru(degisim, e.esik);
    if (tur === null || degisim === null) return null;
    const isaret: YetkinlikIsareti = {
      donem,
      yetkinlikId: kimlik ?? yetkinlik,
      yetkinlikAdi: yetkinlik,
      duzey: konu.duzey,
      ekipId: konu.ekip,
      ekipAdi: konu.ekip,
      katilimciId: konu.katilimciId,
      katilimciAdi: konu.katilimciAdi,
      tur,
      kaynak,
      esik: e.esik,
      varsayilanEsik: e.varsayilan,
      degisim,
    };
    isaretler.push(isaret);
    return isaret;
  };

  // İki dönem arası: her dönem bir öncekiyle.
  for (let i = 1; i < g.donemler.length; i++) {
    const secim: KarsilastirmaSecimi = {
      durum: "secili",
      baslangic: g.donemler[i - 1],
      karsilastirma: g.donemler[i],
    };
    const donem = g.donemler[i].anahtar;
    const isaretli = new Map<string, YetkinlikIsareti>();
    for (const d of ikiDonemDegisimleri(g.puanlar, secim, "genel")) {
      const isaret = isaretKoy(
        donem,
        d.konu,
        d.yetkinlik,
        d.degisim,
        "iki_donem",
      );
      if (isaret) isaretli.set(anahtar(d.konu, d.yetkinlik), isaret);
    }
    if (isaretli.size === 0) continue;
    // Kırılım yalnızca işaretli konular için.
    for (const [kod, tur] of KIRILIM_TURLERI) {
      const turDegisimleri = new Map(
        ikiDonemDegisimleri(g.puanlar, secim, kod).map((d) => [
          anahtar(d.konu, d.yetkinlik),
          d.degisim,
        ]),
      );
      for (const [a, isaret] of isaretli) {
        kirilim.push({
          donem,
          yetkinlikId: isaret.yetkinlikId,
          duzey: isaret.duzey,
          ekipId: isaret.ekipId,
          katilimciId: isaret.katilimciId,
          degerlendirici: tur,
          degisim: turDegisimleri.get(a) ?? null,
          esik: isaret.esik,
        });
      }
    }
  }

  // Dönem içi envanter.
  for (const { donem, iterasyon } of g.envanter) {
    for (const p of iterasyon.program) {
      isaretKoy(donem, PROGRAM, p.bolum, p.ortalama, "donem_ici_envanter");
    }
    for (const e of iterasyon.ekipler) {
      isaretKoy(
        donem,
        { duzey: "ekip", ekip: e.ekip, katilimciId: null, katilimciAdi: null },
        e.bolum,
        e.ortalama,
        "donem_ici_envanter",
      );
    }
    for (const k of iterasyon.katilimcilar) {
      isaretKoy(
        donem,
        {
          duzey: "katilimci",
          ekip: k.ekip,
          katilimciId: k.kisiId,
          katilimciAdi: k.ad,
        },
        k.bolum,
        k.fark,
        "donem_ici_envanter",
      );
    }
  }

  return { isaretler, kirilim };
}
