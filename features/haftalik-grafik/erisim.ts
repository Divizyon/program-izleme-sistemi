import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

// Haftalık devam grafiği (T-30.1) toplu veri gösterir; kişi bazlı veri yok.
// Tek rol Direktörlük (`direktor`) açar; rolü olmayan hesap 403, oturumu
// olmayan 401 alır. Karar lib/yetki.ts'ten gelir.

export function haftalikGrafikErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.haftalik_grafik.adres);
}
