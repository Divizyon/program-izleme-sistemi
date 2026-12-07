// Direktörlük toplu görünümünün veri kaynağı.
//
// Katılım Program İzleme'de tutulmaz, Dijital Günlük'ten okunur (PO kararı,
// 6 Aralık; pizle_gunluk_v1, K4: sunucuda, server-only dosyada service_role
// ile). Günlük'ün kişi düzeyindeki kayıtları burada ekip toplamına indirilir
// (lib/direktorluk-toplu.ts · ekipToplami); ekrana yalnızca toplam satırları
// (ekip_id, ekip_adi, katildi, payda) gider ve her durumda
// topluSatirlariDogrula()'dan geçer.
//
// Görünüm dev'de henüz yok; bağlama T-1.1 ("Dijital Günlük'ten katılım
// durumunu oku") ile yapılacak. O zamana kadar boş liste döner, ekran
// "Henüz devam verisi yok." gösterir.

/** Ekip toplamı satırları; doğrulanmamıştır. */
export async function topluSatirlariOku(): Promise<unknown[]> {
  return [];
}
