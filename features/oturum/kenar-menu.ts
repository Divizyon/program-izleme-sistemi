/**
 * Kenar menüsünün dar/geniş seçimi bu çerezde saklanır. Sunucu ilk çizimde
 * okur (yanıp sönme olmaz), istemci düğmeye basılınca yazar. Kişiye özel
 * veri değildir; yalnızca görünüm tercihidir.
 *
 * Çerez yoksa menü geniştir. Eski `divizyon-menu` çerezi okunmaz: menü sayfa
 * seçilince kendiliğinden daraldığı için kullanıcının seçimini göstermiyordu
 * (CU-z8r3feekud).
 */
export const KENAR_MENU_CEREZI = "divizyon-kenar-menu";
export const KENAR_MENU_DAR = "dar";

/**
 * Açık menünün genişliği (rem). Kenardaki tutamaçla ayarlanır; saklanmaz,
 * sayfa yenilenince varsayılana döner. Varsayılan: bütün başlıklar tek satır
 * (en uzunu oklu "Yazılım programı", 241 px). En az: "Direktörlük Özeti" tek
 * satır, oklu uzun başlık iki satır. En çok: içeriğe yer kalır.
 */
export const KENAR_MENU_GENISLIK = { enAz: 13.5, varsayilan: 15.5, enCok: 25 };

/** Sınırların içine çeker, çeyrek rem'e yuvarlar; sayı değilse varsayılan. */
export function menuGenisligi(rem: number): number {
  const { enAz, varsayilan, enCok } = KENAR_MENU_GENISLIK;
  if (!Number.isFinite(rem)) return varsayilan;
  return Math.min(enCok, Math.max(enAz, Math.round(rem * 4) / 4));
}
