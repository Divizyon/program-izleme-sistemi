import type { SprintAraligi } from "./aktif-sprint";
import { gunEkle, haftaAraligi, type Gun } from "./devam";
import {
  filtreyiDegistir,
  ortakFiltreSorgusu,
  type OrtakFiltre,
  type TarihFiltresi,
} from "./ortak-filtre";
import type { ProgramSiniri } from "./tarih-araligi";

// Hazır dönem kısayolları · T-37.1 (US-37, AC-37.1, AC-37.2, AC-37.3)
//
// Bu Hafta, Geçen Hafta, Son 2 Hafta, Aktif Sprint ve Tüm Program. Kısayol
// tarih filtresini (lib/ortak-filtre.ts, ?baslangic=…&bitis=…) doğrudan
// değiştirir; 'Uygula' gerekmez. Diğer filtreler (ekip, devam, sıralama)
// korunur. Kuralın yazılı hali docs/kurallar/donem-kisayollari.md'de.
//
//   Hafta: Pazartesi–Pazar, Türkiye saati (T-20.0, haftaAraligi). "Bugün"
//          istanbulGunu() ile bulunur; Pazartesi 00:00'da (TR) Bu Hafta yeni
//          haftaya geçer.
//   Son 2 Hafta: geçen haftanın Pazartesi'si – bu haftanın Pazar'ı.
//   Aktif Sprint: programın bugünü kapsayan ortak sprinti (lib/aktif-sprint.ts).
//   Aktif Sprint bu haftanın içinde kalıyorsa (ör. Pazartesi–Cuma sprinti)
//   ayrıca gösterilmez: Bu Hafta ile aynı günleri kapsar, Bu Hafta'da
//   birleşir (deneme/ui-ux, 16 Aralık). İki haftalık sprintte görünür.
//   Program dışı: program dışındaki günler alınmaz; aralık program sınırına
//   kırpılır (PO kararı, 7 Aralık 2026). Programla hiç kesişmeyen kısayol
//   seçilemez.

export const KISAYOLLAR = [
  { kod: "bu-hafta", ad: "Bu Hafta" },
  { kod: "gecen-hafta", ad: "Geçen Hafta" },
  { kod: "son-2-hafta", ad: "Son 2 Hafta" },
  { kod: "aktif-sprint", ad: "Aktif Sprint" },
  { kod: "tum-program", ad: "Tüm Program" },
] as const;

export type KisayolKodu = (typeof KISAYOLLAR)[number]["kod"];

export interface KisayolGirdisi {
  /** Türkiye saatine göre bugün (istanbulGunu). */
  bugun: Gun;
  /** Programın bugünü kapsayan sprinti; yoksa null. */
  aktifSprint: SprintAraligi | null;
  /** Programın ilk ve son günü; bilinmiyorsa null (kırpma yapılmaz). */
  sinir: ProgramSiniri | null;
}

function kirp(
  aralik: { baslangic: Gun; bitis: Gun },
  sinir: ProgramSiniri | null,
): TarihFiltresi | null {
  const baslangic =
    sinir && aralik.baslangic < sinir.ilk ? sinir.ilk : aralik.baslangic;
  const bitis = sinir && aralik.bitis > sinir.son ? sinir.son : aralik.bitis;
  if (baslangic > bitis) return null; // programla kesişmiyor
  return { tur: "aralik", baslangic, bitis };
}

/**
 * Kısayolun seçtiği tarih filtresi. Seçilemiyorsa (aktif sprint yok ya da
 * aralık programın dışında) null.
 */
export function kisayolTarihi(
  kod: KisayolKodu,
  girdi: KisayolGirdisi,
): TarihFiltresi | null {
  const buHafta = haftaAraligi(girdi.bugun);
  switch (kod) {
    case "bu-hafta":
      return kirp(buHafta, girdi.sinir);
    case "gecen-hafta":
      return kirp(haftaAraligi(gunEkle(buHafta.baslangic, -7)), girdi.sinir);
    case "son-2-hafta":
      return kirp(
        { baslangic: gunEkle(buHafta.baslangic, -7), bitis: buHafta.bitis },
        girdi.sinir,
      );
    case "aktif-sprint":
      return girdi.aktifSprint ? kirp(girdi.aktifSprint, girdi.sinir) : null;
    case "tum-program":
      return { tur: "tum-program" };
  }
}

function ayniTarih(a: TarihFiltresi, b: TarihFiltresi): boolean {
  if (a.tur === "tum-program" || b.tur === "tum-program") {
    return a.tur === b.tur;
  }
  return a.baslangic === b.baslangic && a.bitis === b.bitis;
}

export interface Kisayol {
  kod: KisayolKodu;
  ad: string;
  /** Tıklanınca gidilecek adres sorgusu (başında "?" olmadan); seçilemiyorsa null. */
  sorgu: string | null;
  /** Şu anki tarih filtresi bu kısayolun aralığı mı? */
  secili: boolean;
}

/**
 * Ekrandaki kısayollar. Her biri yalnızca tarih filtresini değiştirir; ekip,
 * devam filtresi ve sıralama korunur. Aynı aralığa düşen kısayollar (ör. Bu
 * Hafta ile Aktif Sprint) birlikte seçili görünür.
 */
export function donemKisayollari(
  filtre: OrtakFiltre,
  girdi: KisayolGirdisi,
): Kisayol[] {
  const buHafta = kisayolTarihi("bu-hafta", girdi);
  const sprint = kisayolTarihi("aktif-sprint", girdi);
  const sprintHaftaninIcinde =
    buHafta?.tur === "aralik" &&
    sprint?.tur === "aralik" &&
    sprint.baslangic >= buHafta.baslangic &&
    sprint.bitis <= buHafta.bitis;
  return KISAYOLLAR.filter(
    ({ kod }) => !(kod === "aktif-sprint" && sprintHaftaninIcinde),
  ).map(({ kod, ad }) => {
    const tarih = kisayolTarihi(kod, girdi);
    return {
      kod,
      ad,
      sorgu: tarih
        ? ortakFiltreSorgusu(filtreyiDegistir(filtre, { tarih }))
        : null,
      secili: tarih !== null && ayniTarih(tarih, filtre.tarih),
    };
  });
}
