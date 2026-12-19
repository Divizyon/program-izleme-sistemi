import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

// Katılımcılar › Katılımcı listesi (tüm ekranlar düzeltmesi, 19 Ara). Sayfa
// şimdilik boş; tek rol Direktörlük (`direktor`) açar, rolü olmayan hesap
// 403, oturumu olmayan 401 alır. Karar lib/yetki.ts'ten gelir.

export function katilimciTumListesiErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.katilimci_tum_listesi.adres);
}
