import type { ErisimKaydi, TopluErisimKaydiDeposu } from "@/lib/erisim-kaydi";
import { kisiselVeriyiGorebilir, type Oturum } from "@/lib/yetki";

// Erişim kayıtları ekranının kendi erişim kaydı (E5-T09, Kural 5).
//
// Ekran görüntülenen katılımcıların adlarını gösterdiği için bireyseldir ve
// kişisel veriye her erişim kayda geçer (Kural 5, docs/kurallar/
// rol-ve-ekran-yetkileri.md; aynı kural ürün listesinde ekip üyesi adları için
// uygulanır, uretim-urun-listesi.md). Liste gösterilmeden önce, ekranda adı
// görünen her katılımcı için tek istekle bir kayıt yazılır
// (screen = 'erisim_kayitlari'). Görüntüleyen Direktörlük kullanıcıları
// katılımcı değildir, kayda girmez. Kayıt yazılamazsa liste gösterilmez.

/**
 * Ekranda adı görünen katılımcılar için erişim kaydını yazar. Kaydedilecek
 * kimse yoksa ya da kayıt yazıldıysa true; rol kişisel veriyi göremiyorsa
 * ya da kayıt yazılamadıysa false (liste gösterilmez).
 */
export async function goruntulemeyiKaydet(
  katilimciKimlikleri: readonly string[],
  girdi: {
    oturum: Oturum;
    erisimDeposu: TopluErisimKaydiDeposu;
    simdi?: () => Date;
  },
): Promise<boolean> {
  const { oturum, simdi = () => new Date() } = girdi;
  if (oturum === null || !kisiselVeriyiGorebilir(oturum.rol)) return false;
  const kimlikler = [...new Set(katilimciKimlikleri)];
  if (kimlikler.length === 0) return true;
  const zaman = simdi();
  const kayitlar: ErisimKaydi[] = kimlikler.map((katilimciId) => ({
    kullaniciId: oturum.kullaniciId,
    katilimciId,
    ekran: "erisim_kayitlari",
    zaman,
  }));
  try {
    await girdi.erisimDeposu.ekleHepsi(kayitlar);
    return true;
  } catch {
    return false;
  }
}
