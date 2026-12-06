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
 * Sunucu istemcisi (lib/supabase/sunucu.ts, T-0.3) hazır; okuma henüz yazılmadı.
 * "Kaynağın o gün başarılı senkronu" elle/CSV katılım için nereden okunacak
 * (docs/kurallar/devam-hesaplama.md, 5. açık soru) netleşince bağlanacak. O zamana
 * kadar veri yok sayılır (null); ekran bunu söyler ve erişim kaydı yazılmaz.
 */
export async function listeVerisiniOku(): Promise<ListeGirdisi | null> {
  return null;
}
