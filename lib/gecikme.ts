// Ortak gecikme kuralı · T-47.0
//
// US-42, 47, 50, 51 ve 55 kartın gecikip gecikmediğini buradan alır;
// kuralın yazılı hali docs/kurallar/gecikme-kurali.md'de.
//
// Özet:
//   Hedef günü geçmiş ve CLOSED olmayan kart gecikmiştir.
//   Gecikme süresi = bugün − hedef gün (gün olarak).
//   Günler projenin yerel takvimine (Europe/Istanbul) göre hesaplanır.
//   Açık engel kuralı değiştirmez.

import { tamamlandiMi } from "./is-sayim";

const SAAT_DILIMI = "Europe/Istanbul";
const GUN_MS = 24 * 60 * 60 * 1000;

export type TarihGirdisi = Date | string | number;

export interface GecikmeKarti {
  /** ClickUp durumu; büyük/küçük harf fark etmez. */
  durum: string;
  /** Kartın hedef tarihi (ClickUp due date). Yoksa null. */
  hedefTarih: TarihGirdisi | null;
}

export type GecikmeSonucu =
  | { durum: "gecikmis"; gun: number }
  | { durum: "gecikmemis" }
  | { durum: "tarih_yok" };

const gunBicimi = new Intl.DateTimeFormat("en-CA", {
  timeZone: SAAT_DILIMI,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/**
 * Tarihin İstanbul takvimindeki günü, gün sayısı olarak.
 * "YYYY-AA-GG" biçimindeki metin saat dilimine çevrilmeden o gün kabul edilir.
 */
function yerelGun(tarih: TarihGirdisi): number {
  if (typeof tarih === "string" && /^\d{4}-\d{2}-\d{2}$/.test(tarih)) {
    return Date.parse(`${tarih}T00:00:00Z`) / GUN_MS;
  }
  const d = tarih instanceof Date ? tarih : new Date(tarih);
  if (Number.isNaN(d.getTime())) {
    throw new RangeError(`Geçersiz tarih: ${String(tarih)}`);
  }
  return Date.parse(`${gunBicimi.format(d)}T00:00:00Z`) / GUN_MS;
}

/** Kartın gecikme durumu. `simdi` testlerde sabit bir an vermek içindir. */
export function gecikme(
  kart: GecikmeKarti,
  simdi: TarihGirdisi = new Date(),
): GecikmeSonucu {
  if (tamamlandiMi(kart.durum)) return { durum: "gecikmemis" };
  if (kart.hedefTarih === null) return { durum: "tarih_yok" };

  const gun = yerelGun(simdi) - yerelGun(kart.hedefTarih);
  return gun > 0 ? { durum: "gecikmis", gun } : { durum: "gecikmemis" };
}

/** Ekrandaki metin: "1 gün gecikmiş", "Gecikmemiş"; tarih yoksa null. */
export function formatGecikme(sonuc: GecikmeSonucu): string | null {
  if (sonuc.durum === "gecikmis") return `${sonuc.gun} gün gecikmiş`;
  if (sonuc.durum === "gecikmemis") return "Gecikmemiş";
  return null;
}
