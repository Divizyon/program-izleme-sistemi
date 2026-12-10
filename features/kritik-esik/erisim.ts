import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

// Kritik eşik ekranı (T-25.1) tek bir eşik değeri gösterir; kişisel veri yok.
// Tek rol Direktörlük (`direktor`) açar ve değiştirir; karar lib/yetki.ts ve
// lib/kritik-esik.ts'ten gelir, burada kural yazılmaz.

export function kritikEsikErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.kritik_esik.adres);
}
