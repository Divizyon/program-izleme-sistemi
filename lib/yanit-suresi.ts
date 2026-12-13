// Talebin yanıt süresi ve yanıt durumu (T-18.7, AC-18.4–18.5).
//
// Tek hesap: E4-T03 ve E6-T08 de buradan kullanır, kendi hesaplarını
// yazmaz. Günlük'ten hazır süre alınmaz; süre Program İzleme'de hesaplanır.
//
// - Yanıt süresi: açılış zamanından ilk yanıt zamanına kadar geçen süre.
//   İki zaman da mutlak (zaman dilimli) olduğu için fark, Türkiye saatiyle
//   ölçülenle aynıdır.
// - Yanıtlandı / bekliyor: yalnızca ilk yanıtın olup olmadığına bakılır.
//   Durum (çözüldü, kapatıldı) bu ayrımda kullanılmaz.
// - Yeniden açılan talepte ilk yanıt değişmez; süre de değişmez.

export type YanitDurumu = "yanitlandi" | "bekliyor";

/** İlk yanıt varsa "yanıtlandı", yoksa "yanıt bekliyor". */
export function yanitDurumu(ilkYanitZamani: string | null): YanitDurumu {
  return ilkYanitZamani === null ? "bekliyor" : "yanitlandi";
}

/**
 * Açılıştan ilk yanıta geçen süre (milisaniye). Yanıt yoksa null.
 * İlk yanıt açılıştan önceyse veri hatalıdır; süre verilmez (null).
 */
export function yanitSuresiMs(
  acilisZamani: string,
  ilkYanitZamani: string | null,
): number | null {
  if (ilkYanitZamani === null) return null;
  const fark = Date.parse(ilkYanitZamani) - Date.parse(acilisZamani);
  return Number.isFinite(fark) && fark >= 0 ? fark : null;
}

const DAKIKA = 60_000;
const SAAT = 60 * DAKIKA;
const GUN = 24 * SAAT;

/**
 * Ekranda gösterim: "45 dk", "2 sa 30 dk", "3 gün 4 sa". Dakikanın altı
 * "1 dk'dan az" yazılır. Süre yoksa "—".
 */
export function yanitSuresiMetni(ms: number | null): string {
  if (ms === null) return "—";
  if (ms < DAKIKA) return "1 dk'dan az";
  const gun = Math.floor(ms / GUN);
  const saat = Math.floor((ms % GUN) / SAAT);
  const dakika = Math.floor((ms % SAAT) / DAKIKA);
  if (gun > 0) return saat > 0 ? `${gun} gün ${saat} sa` : `${gun} gün`;
  if (saat > 0) return dakika > 0 ? `${saat} sa ${dakika} dk` : `${saat} sa`;
  return `${dakika} dk`;
}
