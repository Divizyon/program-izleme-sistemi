/**
 * Tablo satırının ortak hover görünümü (deneme/ui-ux): yalnızca zemin
 * `uzerine` rengine döner (globals.css · --color-uzerine). Soldaki çubuk ve
 * içeriğin kayması kaldırıldı (22 Aralık).
 */
export const SATIR =
  "group/satir transition-colors duration-200 ease-out hover:bg-uzerine";

/**
 * Tamamı tıklanan satır (22 Aralık): ayrıntısı olan satırda ad bağlantısının
 * (ya da düğmesinin) tıklama alanı satırın tamamına yayılır; satırda ayrı
 * tıklama işleyicisi gerekmez, klavye yine addan girer. Hücrelere `relative`
 * verilmez, yoksa alan o hücrede kalır.
 *
 * Kullanım: <tr className={TIKLANIR_SATIR}> … <Link className={SATIR_BAGLANTISI}>
 * Satırdaki öteki bağlantılar SATIR_USTU ile bu alanın üstünde kalır.
 */
export const TIKLANIR_SATIR = `${SATIR} relative`;

export const SATIR_BAGLANTISI =
  "font-medium text-foreground after:absolute after:inset-0";

export const SATIR_USTU = "relative z-10";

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
