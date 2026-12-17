// Çubuk grafiğin saf hesabı (182 · Sayfalara eksik grafikleri ekle).
//
// Grafik sayıları sayfanın tablosundan ve kartlarından gelir; burada yeniden
// hesaplanmaz, yalnızca çubuk genişliğine çevrilir. Olmayan değer (null)
// sıfır gösterilmez: çubuk çizilmez, değer "—" yazar. Hiç değer yoksa
// grafik yerine ortak "Veri yok" yazar (components/CubukGrafik.tsx).

/** Çubukların dizilişi: üst üste (toplamın parçaları) ya da yan yana. */
export type CubukTuru = "yigin" | "yan-yana";

export interface CubukSatiri {
  /** Satırın adı (ekip, epic, sprint…). */
  ad: string;
  /** Her seri için bir değer, serilerle aynı sırada; olmayan değer null. */
  degerler: readonly (number | null)[];
}

export interface CubukParcasi {
  seri: number;
  deger: number;
  /** Çubuk izinin yüzdesi (0–100). */
  genislik: number;
  /** Yığında parçanın başladığı yer (yüzde); yan yana çubukta 0. */
  baslangic: number;
}

export interface CubukSatirModeli {
  ad: string;
  parcalar: CubukParcasi[];
  /** Satırda hiç değer yok: çubuk çizilmez, "—" yazar. */
  bos: boolean;
}

export interface CubukModeli {
  /** Grafiğin üst sınırı (ölçek); verilmezse en büyük satır. */
  ust: number;
  satirlar: CubukSatirModeli[];
  /** Hiçbir satırda değer yok: grafik yerine "Veri yok". */
  veriYok: boolean;
}

function sayiMi(d: number | null | undefined): d is number {
  return typeof d === "number" && Number.isFinite(d);
}

const yuzde = (deger: number, ust: number) =>
  ust <= 0 ? 0 : Math.min(100, Math.max(0, (deger / ust) * 100));

/**
 * Satırları çubuk genişliklerine çevirir. Yığında ölçek satır toplamının en
 * büyüğü, yan yana çubukta tek değerin en büyüğüdür; `ust` verilirse (ör.
 * oran için 100) o kullanılır. Negatif değer çizilmez.
 */
export function cubukModeli(
  satirlar: readonly CubukSatiri[],
  tur: CubukTuru,
  ust?: number,
): CubukModeli {
  const enBuyuk = Math.max(
    0,
    ...satirlar.map((s) => {
      const sayilar = s.degerler.filter(sayiMi).filter((d) => d > 0);
      return tur === "yigin"
        ? sayilar.reduce((a, b) => a + b, 0)
        : Math.max(0, ...sayilar);
    }),
  );
  const olcek = ust ?? enBuyuk;

  const modeller = satirlar.map((s) => {
    let birikim = 0;
    const parcalar: CubukParcasi[] = [];
    s.degerler.forEach((d, seri) => {
      if (!sayiMi(d)) return;
      const genislik = yuzde(Math.max(0, d), olcek);
      parcalar.push({
        seri,
        deger: d,
        genislik,
        baslangic: tur === "yigin" ? birikim : 0,
      });
      if (tur === "yigin") birikim = Math.min(100, birikim + genislik);
    });
    return { ad: s.ad, parcalar, bos: parcalar.length === 0 };
  });

  return {
    ust: olcek,
    satirlar: modeller,
    veriYok: modeller.every((m) => m.bos),
  };
}

/** Eşik çizgisinin yeri (yüzde); ölçeğin dışındaysa null. */
export function esikKonumu(esik: number, ust: number): number | null {
  if (ust <= 0 || esik < 0 || esik > ust) return null;
  return (esik / ust) * 100;
}
