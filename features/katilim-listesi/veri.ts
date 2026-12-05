import type { ListeGirdisi } from "./liste";

/**
 * Listenin verisi. Kaynaklar:
 *   - katılımcı, ad, rol, ekip ve aktiflik: Ortak Veri (ortak.users, ekip üyeliği)
 *   - program günleri: ortak program takvimi
 *   - katılım kayıtları: izleme.attendance (elle / CSV), kullanıcının
 *     oturumuyla okunur; katılımcıya eşleştirme T-14.1/T-14.2 ile
 *   - Günlük'ten gelen alanlar: gunluk.pizle_gunluk_v1. Bu görünüm yalnızca
 *     service_role'e açık; server-only bir dosyada service_role ile okunur,
 *     önce rol getUser() + ortak.has_permission ile kontrol edilir (AGENTS.md)
 *   - başarılı senkron günleri: izleme.import_log
 *
 * Veriyi kullanıcının oturumuyla okuyacak Supabase sunucu istemcisi henüz repoda
 * yok; gelene kadar veri yok sayılır (null). Ekran o durumda bunu söyler.
 */
export async function listeVerisiniOku(): Promise<ListeGirdisi | null> {
  return null;
}
