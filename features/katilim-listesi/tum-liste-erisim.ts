import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

// Katılımcılar › Katılımcı listesi V1 (z8r3fedvdk). Sayfa
// kişi verisi gösterir; tek rol Direktörlük (`direktor`) açar, rolü olmayan hesap
// 403, oturumu olmayan 401 alır. Karar lib/yetki.ts'ten gelir.

export function katilimciTumListesiErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.katilimci_tum_listesi.adres);
}
