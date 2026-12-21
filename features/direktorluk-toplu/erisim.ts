import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

// Direktörlük toplu görünümü (T-23.1) toplu veri gösterir. Tek rol
// Direktörlük (`direktor`, PO kararı 5 Aralık); o açar, rolü olmayan hesap 403,
// oturumu olmayan 401 alır. Karar lib/yetki.ts'ten gelir; bu dosya yalnızca
// ekranın adresini verir. Oturum lib/oturum.ts'teki oturumuOku() ile okunur.

export function direktorlukTopluErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.direktorluk_ozeti.adres);
}
