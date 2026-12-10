// Eşik değişince durumları yeniden hesapla · T-25.2
//
// Kritik eşik (T-25.1) değişince ekip ve katılımcı durumları yeni değerle
// yeniden sınıflandırılır (AC-25.3, AC-26.5). Sınıflandırma ortak durum
// kuralından (T-26.0, lib/durum.ts) gelir; burada yeniden tanımlanmaz.
// Durum saklanmaz, her seferinde eşik + orandan hesaplanır.
// Kuralın yazılı hali docs/kurallar/esik-yeniden-hesap.md'de.
//
// Bu dosyadaki fonksiyonlar saftır: veritabanına, oturuma ya da saate
// dokunmaz. Ekrana bağlama (eşik kaydedilince sayfa yenilenmeden güncelleme)
// eşik ekranıyla birlikte yapılacak.

import { durumSiniflandir, type Durum } from "./durum";
import { gecerliKritikEsik, type KritikEsik } from "./kritik-esik";

/** izleme.critical_thresholds satırının hesap için gereken kısmı. */
export interface EsikKaydi {
  /** Satırın kimliği (bigint); aynı set_at'te büyük olan daha yenidir. */
  id: number;
  value: unknown;
  /** ISO zaman damgası (timestamptz). */
  set_at: string;
}

/**
 * Geçerli kritik eşik: set_at'e göre en son satırın değeri. set_at eşitse
 * id'si büyük olan (sonra eklenen) seçilir; sonuç satır sırasına bağlı değil.
 * Hiç satır yoksa ya da en son satırın değeri bozuksa varsayılan döner
 * (gecerliKritikEsik). Satırların sırası önemli değildir.
 */
export function gecerliEsikKayitlardan(
  kayitlar: readonly EsikKaydi[],
): KritikEsik {
  let enSon: EsikKaydi | null = null;
  let enSonZaman = -Infinity;
  for (const kayit of kayitlar) {
    const zaman = Date.parse(kayit.set_at);
    if (Number.isNaN(zaman)) continue;
    const dahaYeni =
      zaman > enSonZaman ||
      (zaman === enSonZaman && enSon !== null && kayit.id > enSon.id);
    if (dahaYeni) {
      enSon = kayit;
      enSonZaman = zaman;
    }
  }
  return gecerliKritikEsik(enSon?.value);
}

/** Durumu hesaplanacak satır: ekip ya da katılımcı. */
export interface OranliSatir {
  /** Ortak devam kuralından gelen oran (0–100) ya da yok (null). */
  oran: number | null;
}

export type DurumluSatir<T extends OranliSatir> = T & { durum: Durum | null };

/**
 * Satırların durumunu verilen eşikle hesaplar. Satırların sırası korunur,
 * girdi değiştirilmez; her satıra `durum` eklenmiş yeni bir kopya döner.
 * Satırda önceden `durum` varsa yeni değerle ezilir.
 */
export function durumlariHesapla<T extends OranliSatir>(
  satirlar: readonly T[],
  esik: KritikEsik,
): DurumluSatir<T>[] {
  return satirlar.map((satir) => ({
    ...satir,
    durum: durumSiniflandir(satir.oran, esik),
  }));
}

export interface DurumDegisikligi<T extends OranliSatir> {
  satir: T;
  onceki: Durum | null;
  yeni: Durum | null;
}

/**
 * Eşik eskiden yeniye geçince durumu değişen satırlar (girdi sırasıyla).
 * Oranı olmayan satırın durumu her eşikte yoktur, listede çıkmaz.
 * Eşik değişmediyse boş liste döner.
 */
export function esikDegisinceDegisenler<T extends OranliSatir>(
  satirlar: readonly T[],
  eskiEsik: KritikEsik,
  yeniEsik: KritikEsik,
): DurumDegisikligi<T>[] {
  if (eskiEsik === yeniEsik) return [];
  const degisenler: DurumDegisikligi<T>[] = [];
  for (const satir of satirlar) {
    const onceki = durumSiniflandir(satir.oran, eskiEsik);
    const yeni = durumSiniflandir(satir.oran, yeniEsik);
    if (onceki !== yeni) degisenler.push({ satir, onceki, yeni });
  }
  return degisenler;
}
