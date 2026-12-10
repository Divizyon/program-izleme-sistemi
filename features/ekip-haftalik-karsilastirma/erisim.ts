import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

// Ekiplerin haftalık devam karşılaştırması (T-32.1) toplu veri gösterir:
// yalnızca ekip oranları, kişi bazlı veri yok. Tek rol Direktörlük
// (`direktor`) açar; rolü olmayan hesap 403, oturumu olmayan 401 alır. Karar
// lib/yetki.ts'ten gelir.

export function ekipKarsilastirmaErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.ekip_haftalik_karsilastirma.adres);
}
