/**
 * Tablo satırının ortak hover görünümü (deneme/ui-ux).
 *
 * - Satır zemini `uzerine` rengine döner (globals.css · --color-uzerine;
 *   tbody tr:hover muted zemininin yerine).
 * - İlk hücrenin solunda marka renkli ince bir çubuk yukarıdan aşağı uzar ve
 *   hücrenin içeriği hafifçe sağa kayar: satır "öne çıkar".
 * Hareketi azaltma tercihinde yalnızca renk değişir.
 *
 * Kullanım: <tr className={SATIR}> … <td className={ILK_HUCRE}><span
 * className={`flex ${ILK_HUCRE_ICERIK}`}>…</span></td>
 */
export const SATIR =
  "group/satir transition-colors duration-200 ease-out hover:bg-uzerine";

export const ILK_HUCRE =
  "relative before:absolute before:inset-y-2 before:start-0 before:w-1 before:origin-top before:scale-y-0 before:bg-secili before:transition-transform before:duration-300 before:ease-out group-hover/satir:before:scale-y-100 motion-reduce:before:transition-none";

export const ILK_HUCRE_ICERIK =
  "transition-transform duration-300 ease-out group-hover/satir:translate-x-1 motion-reduce:transition-none";

/**
 * Tablo başlık hücresi · ortak tanım (deneme/ui-ux, 16 Aralık). Bütün
 * tablolar buradan alır; boşluk iki seviye:
 * - TABLO_BASLIK: normal; yer yetmezse başlık iki satıra iner (tablo yana
 *   taşmasın diye, 16 Aralık), alta hizalanır.
 * - TABLO_BASLIK_SIKI: çok sütunlu ya da dar tablolar; başlık gerekirse iki
 *   satıra iner, alta hizalanır.
 * Başlık satırının gri zemini ve 7px köşeleri globals.css'te
 * (thead > tr.bg-krem): <tr className="bg-krem"> yeterli.
 */
export const TABLO_BASLIK =
  "border-b-0 px-3 py-2.5 align-bottom font-heading text-heading-sm text-foreground";

export const TABLO_BASLIK_SIKI =
  "border-b-0 px-2.5 py-3 align-bottom font-heading text-heading-sm text-foreground";
