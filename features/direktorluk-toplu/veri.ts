// Direktörlük toplu görünümünün veri kaynağı.
//
// Satırlar kişi bilgisi içermeyen ayrı bir görünümden okunur (her satır bir
// ekibin toplamı: ekip_id, ekip_adi, katildi, payda). Sözleşme:
// docs/kurallar/direktorluk-toplu-gorunum.md → "Görünüm sözleşmesi".
//
// Görünüm divizyon-veri'de açılacak; Supabase sunucu istemcisi
// (lib/supabase/server.ts) ve lib/database.types.ts de henüz repoda yok.
// Hepsi gelene kadar boş liste döner; ekran "henüz veri yok" gösterir.
// Bağlanınca burada yalnızca görünümün dört kolonu seçilir
// (select("ekip_id, ekip_adi, katildi, payda")); dönen değer her durumda
// ekranda topluSatirlariDogrula()'dan geçer.

/** Görünümün ham satırları; doğrulanmamıştır. */
export async function topluSatirlariOku(): Promise<unknown[]> {
  return [];
}
