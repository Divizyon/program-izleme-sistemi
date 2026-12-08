// Direktörlük toplu görünümünün veri kaynağı.
//
// Katılım Program İzleme'de tutulmaz, Dijital Günlük'ten okunur (PO kararı,
// 6 Aralık; gunluk.pizle_gunluk_katilim_v1, K4: sunucuda, server-only
// dosyada service_role ile; tek giriş noktası
// lib/supabase/gunluk-katilim-deposu.ts · gunlukKatiliminiOku()). Günlük'ün
// kişi düzeyindeki kayıtları burada ekip toplamına indirilir
// (lib/direktorluk-toplu.ts · ekipToplami); ekrana yalnızca toplam satırları
// (ekip_id, ekip_adi, katildi, payda) gider ve her durumda
// topluSatirlariDogrula()'dan geçer.
//
// Görünüm dev'de henüz yok (divizyon-veri#135) ve ekip (squad_id) kolonu
// vermiyor; okuma katmanı T-1.1 ile hazır, bu ekrana bağlama ayrı iş. O zamana kadar boş liste döner, ekran
// "Henüz devam verisi yok." gösterir.

/** Ekip toplamı satırları; doğrulanmamıştır. */
export async function topluSatirlariOku(): Promise<unknown[]> {
  return [];
}
