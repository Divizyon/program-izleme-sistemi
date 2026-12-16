// Kaynak okunamadığında görünümlerdeki uyarı alanı · E4-T07
// (AC-14.1–14.6, 15.1–15.6, 16.1–16.6)
//
// Dijital Günlük, Marketplace ve 360° için ortak uyarı metinleri. Alan
// ekranlardan bağımsızdır: components/OrtakYenileme.tsx `kaynak` verilen her
// görünümde bunları kullanır.
//   - Başarısız okuma: "<kaynak> şu an ulaşılamıyor." Daha önce başarılı
//     okunmuş veri ekranda kalır; son başarılı okumanın zamanı Türkiye
//     saatiyle yazar (import_log'daki son success/partial satırı).
//   - Hiç başarılı okuma yoksa: veri yerine "Veri yok"; son başarılı
//     güncelleme "—".
//   - Kısmi başarılı okuma: "x kayıt alınamadı." x, import_log.rejected'tır;
//     eşleşmeyen kayıtlar reddedilmez, bu sayıya girmez.
//   - "Yenile" / "Tekrar dene" okumayı yeniden dener; başarılı olunca uyarı
//     kalkar.
// Uyarı yalnızca kendi kaynağının görünümünü etkiler: her ekran kendi
// kaynağını verir.
// ClickUp senkron uyarısı ayrıdır: lib/clickup-guncelleme-uyarisi.ts (E4-T08).

/** Ekran okuması yapılan kaynaklar (import_log.source). */
export type OkunanKaynak = "gunluk" | "marketplace" | "degerlendirme";

/** Kaynakların ekranda görünen adları. */
export const OKUNAN_KAYNAK_ADLARI: Record<OkunanKaynak, string> = {
  gunluk: "Dijital Günlük",
  marketplace: "Marketplace",
  degerlendirme: "360° Değerlendirme",
};

/** Başarısız okumada uyarı metni (ek Türkçe ünlü uyumuna göre elle yazılır). */
export const KAYNAK_ULASILAMIYOR: Record<OkunanKaynak, string> = {
  gunluk: "Dijital Günlük'e şu an ulaşılamıyor.",
  marketplace: "Marketplace'e şu an ulaşılamıyor.",
  degerlendirme: "360° Değerlendirme'ye şu an ulaşılamıyor.",
};

/**
 * Gösterilecek veri yokken yazılan ortak metin: hiç başarılı okuma yoksa ve
 * kaynakta henüz veri yokken (boş durum). Kartlar ve ekranlar bu sabiti
 * kullanır; metin burada değişirse hepsi birlikte değişir.
 */
export const VERI_YOK = "Veri yok";

/** Hiç başarılı okuma yokken "son başarılı güncelleme"nin yerine yazılan. */
export const SON_BASARILI_YOK = "—";

/**
 * Kısmi okumanın metni: "x kayıt alınamadı." Sayı bilinmiyorsa (0 ya da
 * yok) null; çağıran genel kısmi metnini yazar (T-52.2 · YENILEME_METINLERI).
 */
export function alinamayanKayitMetni(alinamayan: number | null): string | null {
  return alinamayan !== null && alinamayan > 0
    ? `${alinamayan} kayıt alınamadı.`
    : null;
}
