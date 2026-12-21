import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

// Kaynak durumu (T-12.3) yalnızca kaynakların son güncellemesini gösterir;
// kişisel veri yok. Tek rol Direktörlük (`direktor`) açar; rolü olmayan hesap
// 403, oturumu olmayan 401 alır. Karar lib/yetki.ts'ten gelir.

export function kaynakDurumuErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.kaynak_durumu.adres);
}
