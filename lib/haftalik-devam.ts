import {
  ekipEtkinlikDevami,
  gunEkle,
  haftaAraligi,
  type EtkinlikDevamGirdisi,
  type EtkinlikKatilimcisi,
  type Gun,
} from "./devam";

// Haftalık ortalama devam · T-30.1 (US-30)
//
// Program başından bugüne her hafta için programın ortalama devamı. Hafta
// Pazartesi–Pazar, Türkiye saati (T-20.0). Her haftanın oranı, o haftadaki
// gerçekleşmiş etkinliklerle ortak devam kuralından (lib/devam.ts ·
// ekipEtkinlikDevami) hesaplanır: programdaki bütün katılımcılar tek bir
// grup gibi sayılır, her katılımcı kendi başlangıç gününden sonraki
// etkinliklerle girer. Oran Katıldı toplamı / paydalar toplamıdır.
//
// Verisiz hafta (sayılan etkinlik yok) %0 değil, oran yok (null) olarak
// döner; grafikte boşluk olur (AC-30.x). Kişi bazlı bilgi dönmez.

export interface HaftaNoktasi {
  /** Programın kaçıncı haftası (1'den başlar). */
  no: number;
  /** Haftanın Pazartesi'si. */
  baslangic: Gun;
  /** Haftanın Pazar'ı. */
  bitis: Gun;
  /** 0–100; haftada sayılan etkinlik yoksa null. */
  oran: number | null;
  /** Oranın paydası (sayılan katılımcı × etkinlik); 0 ise oran null. */
  payda: number;
  /**
   * Bugünün haftası: henüz bitmedi, oran o ana kadarki etkinliklerle.
   * Haftalık değişim bu haftayı saymaz (son biten hafta, T-31.1); grafikte
   * "devam ediyor" diye işaretlenir.
   */
  devamEdiyor: boolean;
}

export interface HaftalikDevamGirdisi extends EtkinlikDevamGirdisi {
  katilimcilar: readonly EtkinlikKatilimcisi[];
  /** Programın ilk günü; grafik bu günün haftasından başlar. */
  programBaslangic: Gun;
}

/** Program başından bugünün haftasına kadar her hafta için bir nokta. */
export function haftalikDevam(girdi: HaftalikDevamGirdisi): HaftaNoktasi[] {
  if (girdi.programBaslangic > girdi.bugun) return [];
  const sonHafta = haftaAraligi(girdi.bugun).baslangic;
  const noktalar: HaftaNoktasi[] = [];
  for (
    let baslangic = haftaAraligi(girdi.programBaslangic).baslangic, no = 1;
    baslangic <= sonHafta;
    baslangic = gunEkle(baslangic, 7), no++
  ) {
    const bitis = gunEkle(baslangic, 6);
    const sonuc = ekipEtkinlikDevami(girdi.katilimcilar, {
      etkinlikler: girdi.etkinlikler.filter(
        (e) => baslangic <= e.gun && e.gun <= bitis,
      ),
      kayitlar: girdi.kayitlar,
      sayilar: girdi.sayilar,
      bugun: girdi.bugun,
    });
    noktalar.push({
      no,
      baslangic,
      bitis,
      oran: sonuc.oran,
      payda: sonuc.payda,
      devamEdiyor: baslangic === sonHafta,
    });
  }
  return noktalar;
}
