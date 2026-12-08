import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

// Ekip özet tablosu (T-20.1) toplu veri gösterir. Tek rol Direktörlük
// (`direktor`) açar; rolü olmayan hesap 403, oturumu olmayan 401 alır. Karar
// lib/yetki.ts'ten gelir; bu dosya yalnızca ekranın adresini verir.

export function ekipOzetiErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.ekip_ozeti.adres);
}
