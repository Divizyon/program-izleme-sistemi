import type { ListeGirdisi } from "./liste";

/**
 * Listenin verisi. Kaynaklar:
 *   - katılımcı, ad, rol, ekip ve aktiflik: Ortak Veri (ortak.users, ekip üyeliği)
 *   - program günleri: ortak program takvimi
 *   - katılım kayıtları: izleme.attendance (elle / CSV) ve Günlük okuması
 *     (pizle_gunluk_v1); katılımcıya eşleştirme T-14.1/T-14.2 ile
 *   - başarılı senkron günleri: izleme.import_log
 *
 * Veriyi kullanıcının oturumuyla okuyacak Supabase sunucu istemcisi henüz repoda
 * yok; gelene kadar veri yok sayılır (null). Ekran o durumda bunu söyler.
 */
export async function listeVerisiniOku(): Promise<ListeGirdisi | null> {
  return null;
}
