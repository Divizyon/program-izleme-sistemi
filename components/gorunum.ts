/**
 * Sitenin ortak görünüm tanımları (deneme/ui-ux, 16 Aralık). Bir değer
 * burada değişince bütün sitede değişir; sayfalar bu sınıfları kullanır,
 * kendi kopyalarını yazmaz. Renkler, köşe ve yazı boyutları token olarak
 * app/globals.css'te; tablo için components/tablo.ts, aç/kapa için
 * components/ac-kapa.ts.
 *
 * Kullanım: yerleşim sınıfları (flex, gap, genişlik) yanına eklenir:
 * className={`${KUTU} flex flex-col gap-4`}.
 */

/**
 * Panel sayfasının iskeleti: üstte ve kutular arasında 16px, yanlarda ve altta
 * 24px. Başlığı üst şeride taşınınca boş kalan header yer kaplamaz
 * (app/globals.css · main > header:empty).
 */
export const SAYFA = "flex flex-1 flex-col gap-4 px-6 pt-4 pb-6";

/** Kutu (kart): beyaz zemin, ince çerçeve, 5px köşe, hafif gölge, açılışta belirir. */
export const KUTU =
  "kart border border-border bg-card p-5 shadow-card motion-safe:animate-belir";

/** Bölüm başlığı (solundaki çizgi 22 Aralık'ta bütün siteden kalktı). */
export const BOLUM_BASLIGI =
  "flex items-center gap-2 font-heading text-heading-md text-foreground";

/**
 * Başlık + açıklama bloğu, yanında düğme/seçici olan satırlarda (flex-wrap).
 * Satır kırılırken 20rem sayılır (basis-80): sığmazsa yanındakiler
 * alt satıra iner, başlık dar sütuna sıkışmaz.
 */
export const BASLIK_BLOGU = "min-w-0 grow basis-80";

/** Kutu içindeki alt başlık (bir boy küçük). */
export const ALT_BASLIK = "font-heading text-heading-sm text-foreground";

/**
 * Ana eylem düğmesi (Göster, Kaydet, İçe aktar…): gündüz siyah, gece sarı;
 * hepsi aynı yükseklikte. Üzerine gelince hafifçe yükselir.
 */
export const DUGME_BIRINCIL =
  "inline-flex h-10 items-center justify-center gap-2 bg-secili px-4 text-body-md font-medium text-secili-yazi shadow-card transition-[translate,background-color,box-shadow] duration-200 ease-out hover:-translate-y-px hover:bg-secili-2 active:translate-y-0 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none";

/** Yazı girişi (arama, sayı): ana düğmeyle aynı yükseklikte, ince çerçeve. */
export const GIRDI =
  "h-10 rounded-md border border-border bg-card px-4 text-body-md text-foreground transition-colors duration-200 hover:bg-muted focus-visible:border-ring motion-reduce:transition-none";
