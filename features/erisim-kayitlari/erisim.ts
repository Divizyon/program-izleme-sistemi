import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

// Erişim kayıtları (E5-T09, US-5.5.3): kişi düzeyindeki sonuçların kim
// tarafından ve ne zaman görüntülendiği. Görüntüleyen ve görüntülenen kişi
// adları göründüğü için bireysel veridir; tek rol Direktörlük (`direktor`)
// açar, tüm Direktörlük kullanıcıları görür. Rolü olmayan hesap 403, oturumu
// olmayan 401 alır. Karar lib/yetki.ts'ten gelir.

export function erisimKayitlariErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.erisim_kayitlari.adres);
}
