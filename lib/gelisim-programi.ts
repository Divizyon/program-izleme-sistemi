// Gelişim programları (Yazılım, Animasyon, Yeni Medya) · CU-z8r3feekvg
//
// Kodlar Marketplace'in birimleriyle aynıdır (marketplace.units); ürünün
// programı kategorisinden gelir (categories.unit). Ekibin ve etkinliğin
// programı veritabanında yok: bugünküler Yazılım sayılır (geçici, PO'ya
// soruldu). Kaynak gelince yalnız ekipProgrami ve etkinlikProgramlari değişir.
// Öteki iki programın örnek verisi: lib/ornek-program-verisi.ts.

export const GELISIM_PROGRAMLARI = [
  {
    kod: "yazilim",
    kisa: "Yazılım",
    ad: "Yazılım Programı",
    iyelik: "Yazılım Programı'nın",
  },
  {
    kod: "animasyon",
    kisa: "Animasyon",
    ad: "Animasyon Programı",
    iyelik: "Animasyon Programı'nın",
  },
  {
    kod: "yeni_medya",
    kisa: "Yeni Medya",
    ad: "Yeni Medya Programı",
    iyelik: "Yeni Medya Programı'nın",
  },
] as const;

export type GelisimProgrami = (typeof GELISIM_PROGRAMLARI)[number]["kod"];

/** Kaynağı olmayan ekip ve etkinliklerin programı (geçici). */
export const VARSAYILAN_PROGRAM: GelisimProgrami = "yazilim";

/** Ekibin programı; ekipsiz kişi de bugün Yazılım'da sayılır. */
export function ekipProgrami(ekip: string | null): GelisimProgrami {
  void ekip;
  return VARSAYILAN_PROGRAM;
}

/**
 * Etkinliğin programları. Ortak etkinlik bütün programlarının takviminde
 * görünür (PO, 22 Aralık); hangisinin ortak olduğu veritabanında henüz yok.
 */
export function etkinlikProgramlari(
  etkinlikId: string,
): readonly GelisimProgrami[] {
  void etkinlikId;
  return [VARSAYILAN_PROGRAM];
}

/** Her program için bir değer üretir. */
export function programlaraAyir<T>(
  uret: (program: GelisimProgrami) => T,
): Record<GelisimProgrami, T> {
  return {
    yazilim: uret("yazilim"),
    animasyon: uret("animasyon"),
    yeni_medya: uret("yeni_medya"),
  };
}

/** Yayımlanan ürünlerin programlara dağılımı; toplam = bütün ürünler. */
export interface ProgramUrunSayilari {
  toplam: number;
  programlar: Record<GelisimProgrami, number>;
  /** Kategorisi boş ya da birimi bilinmeyen ürün. */
  belirsiz: number;
}

/** Sayılan ürünleri kategorisinin birimine göre programlara dağıtır. */
export function programUrunSayilari(
  urunKimlikleri: readonly string[],
  urunBirimi: ReadonlyMap<string, string>,
): ProgramUrunSayilari {
  const birimler = urunKimlikleri.map((id) => urunBirimi.get(id));
  const programlar = programlaraAyir(
    (p) => birimler.filter((b) => b === p).length,
  );
  const toplam = urunKimlikleri.length;
  return {
    toplam,
    programlar,
    belirsiz:
      toplam - GELISIM_PROGRAMLARI.reduce((t, p) => t + programlar[p.kod], 0),
  };
}
