import type { ListeGirdisi } from "./liste";

/**
 * Listenin verisi. Kaynaklar:
 *   - katılımcı, ad, rol, ekip, aktiflik ve programa başlama tarihi: Ortak Veri
 *     (ortak.users, ortak.squad_members.joined_on)
 *   - program günleri: ortak program takvimi (tarih seçicinin sınırı)
 *   - etkinlikler ve katılım kayıtları: Dijital Günlük, gunluk.pizle_gunluk_v1
 *     (PO kararı, 6 Aralık 2026: katılım Program İzleme'de tutulmaz). Görünüm
 *     yalnızca service_role'e açık; server-only bir dosyada service_role ile
 *     okunur, önce rol getUser() + ortak.has_permission ile kontrol edilir (K4,
 *     AGENTS.md). Eşleştirme T-14.1/T-14.2 ile.
 *   - etkinliğin başarılı senkronu ("Kayıt eksik" için): görünümden; Günlük
 *     squad'ına soruldu.
 *
 * Görünüm dev'de henüz yok; bağlama T-1.1 ("Dijital Günlük'ten katılım
 * durumunu oku") ile yapılacak. O zamana kadar veri yok sayılır (null); ekran
 * bunu söyler ve erişim kaydı yazılmaz. Hesap ve ekran test verisiyle hazır
 * (liste.test.ts; kural testleri lib/devam.test.ts).
 */
export async function listeVerisiniOku(): Promise<ListeGirdisi | null> {
  return null;
}
