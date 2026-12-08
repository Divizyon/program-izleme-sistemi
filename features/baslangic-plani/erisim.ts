import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

// Başlangıç planı ve teslimler (T-41.2 · T-42.1) toplu veri gösterir: kart
// adları ve ekipler, kişi yok. Tek rol Direktörlük (`direktor`); kural
// lib/yetki.ts'te.

export function baslangicPlaniErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.baslangic_plani.adres);
}
