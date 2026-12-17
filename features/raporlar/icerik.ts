import type { RaporIstegi, RaporSecimi } from "./dosya";
import { raporIstegiSemasi } from "./dosya";
import {
  AYLIK_GOSTERGELER,
  aylikRaporIcerigi,
  gostergeListesi,
  type GostergeOkumasi,
  type GostergeTanimi,
} from "./gostergeler";
import { sprintOzeti, sprintRaporIcerigi } from "./sprint-ozeti";
import type { SprintOzetiVerisi } from "./sprint-verisi";

// Rapor dosyasının içeriği sunucuda kurulur (E9-T06 ön şartı, Selçuk 17
// Aralık): istemci yalnız seçimleri gönderir; değerler ekranın okuyucularıyla
// okunur (icerik-oku.ts) ve burada ekranın saf fonksiyonlarıyla içeriğe
// dönüşür. Böylece dosyadaki ve arşivdeki değer ekrandakiyle aynıdır ve
// istemciden değer alınmaz. Saf: okuma yok.

/** Okunan veri: aylık raporda göstergelerin okuması, sprint özetinde özetin verisi. */
export type IcerikVerisi =
  | { tur: "aylik"; okumalar: Readonly<Record<string, GostergeOkumasi>> }
  | { tur: "sprint"; veri: SprintOzetiVerisi };

/**
 * Seçilen göstergelerin tanımı, listedeki sırayla. Bilinmeyen kod varsa null:
 * istek geçersizdir.
 */
export function seciliGostergeler(
  kodlar: readonly string[],
): GostergeTanimi[] | null {
  const secili = new Set(kodlar);
  const tanimlar = AYLIK_GOSTERGELER.filter((t) => secili.has(t.kod));
  return tanimlar.length === secili.size ? tanimlar : null;
}

/**
 * Seçimden ve okunan veriden rapor içeriği. Kurulamazsa null (400): bilinmeyen
 * gösterge, seçilmemiş ya da başlamamış sprint, sınırları aşan içerik.
 */
export function raporIcerigi(
  secim: RaporSecimi,
  okunan: IcerikVerisi,
  s: { simdi: Date; veriTarihi: Date | null },
): RaporIstegi | null {
  let icerik: unknown = null;
  if (secim.tur === "aylik" && okunan.tur === "aylik") {
    const tanimlar = seciliGostergeler(secim.gostergeler);
    if (tanimlar === null) return null;
    icerik = {
      ...aylikRaporIcerigi(
        secim.ay,
        gostergeListesi(tanimlar, okunan.okumalar),
        new Set(secim.gostergeler),
      ),
      bicim: secim.bicim,
    };
  } else if (secim.tur === "sprint" && okunan.tur === "sprint") {
    // Seçim okunan sprintle eşleşmeli; okuma başka sprint döndürdüyse geçersiz.
    if (String(okunan.veri.sprint?.id) !== secim.sprint) return null;
    const ozet = sprintOzeti({ ...okunan.veri, ...s });
    if (ozet.tur !== "ozet") return null;
    icerik = { ...sprintRaporIcerigi(ozet), bicim: secim.bicim };
  }
  const sonuc = raporIstegiSemasi.safeParse(icerik);
  return sonuc.success ? sonuc.data : null;
}
