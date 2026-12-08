import type { ListeGirdisi } from "./liste";

/**
 * Listenin verisi. Kaynaklar:
 *   - katılımcı, ad, rol, ekip ve aktiflik: Ortak Veri (ortak.users, ekip üyeliği)
 *   - program günleri: ortak program takvimi
 *   - katılım kayıtları: Dijital Günlük, gunluk.pizle_gunluk_katilim_v1
 *     (etkinlik × katılımcı). Katılım Program İzleme'de tutulmaz (PO, 6 Aralık).
 *     Görünüm yalnızca service_role'e açık; tek giriş noktası
 *     lib/supabase/gunluk-katilim-deposu.ts · gunlukKatiliminiOku() (T-1.1):
 *     önce getUser() + ortak.has_permission, sonra service_role ile okuma,
 *     doğrulama ve ortak katılımcı eşleştirmesi
 *   - aktarım log'u: izleme.import_log (source gunluk, mode screen)
 *
 * Sunucu istemcisi (lib/supabase/sunucu.ts, T-0.3) hazır; okuma henüz yazılmadı.
 * Liste henüz etkinlik bazına ve gunlukKatiliminiOku()'ya bağlanmadı. O zamana
 * kadar veri yok sayılır (null); ekran bunu söyler ve erişim kaydı yazılmaz.
 */
export async function listeVerisiniOku(): Promise<ListeGirdisi | null> {
  return null;
}
