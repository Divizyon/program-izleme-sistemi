import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

// Ekip listesi toplu veri gösterir; tek rol Direktörlük (`direktor`) açar,
// rolü olmayan hesap 403 alır. Kural lib/yetki.ts'te; burada yazılmaz.
// Oturum lib/oturum.ts'teki oturumuOku() ile okunur.

export function ekipListesiErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.ekip_listesi.adres);
}
