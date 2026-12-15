import type { AcilisErisimKaydiDeposu } from "@/lib/erisim-kaydi";
import { kisiselVeriyiGorebilir, type Oturum } from "@/lib/yetki";

// Erişim kayıtları ekranının kendi erişim kaydı (E5-T09, Kural 5).
//
// Ekran görüntülenen katılımcıların adlarını gösterdiği için bireyseldir ve
// kişisel veriye her erişim kayda geçer (Kural 5, docs/kurallar/
// rol-ve-ekran-yetkileri.md). Liste gösterilmeden önce açılış başına tek satır
// yazılır (screen = 'erisim_kayitlari'), kişi kolonları boş: kişi başına
// yazılsa her görüntüleme aynı listeye 50'ye kadar satır eklerdi (Teknik
// Liderlik, 15 Aralık; etkinlik detayı ve Uyarılar ile aynı kural). Boş
// listenin açılışı da kayda geçer. Kayıt yazılamazsa liste gösterilmez.

/**
 * Ekranın açılışını erişim kaydına yazar. Kayıt yazıldıysa true; rol kişisel
 * veriyi göremiyorsa ya da kayıt yazılamadıysa false (liste gösterilmez).
 */
export async function goruntulemeyiKaydet(girdi: {
  oturum: Oturum;
  erisimDeposu: AcilisErisimKaydiDeposu;
  simdi?: () => Date;
}): Promise<boolean> {
  const { oturum, simdi = () => new Date() } = girdi;
  if (oturum === null || !kisiselVeriyiGorebilir(oturum.rol)) return false;
  try {
    await girdi.erisimDeposu.ekleAcilis({
      kullaniciId: oturum.kullaniciId,
      ekran: "erisim_kayitlari",
      zaman: simdi(),
    });
    return true;
  } catch {
    return false;
  }
}
