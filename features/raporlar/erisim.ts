import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

// Raporlar (E9-T01) toplu veri gösterir: ay listesi, rapor notları ve
// gösterge adları; kişi adı ya da kişi düzeyi sonuç yok (US-9.1.3, US-9.2.2).
// Tek rol Direktörlük (`direktor`) açar; rolü olmayan hesap 403, oturumu
// olmayan 401 alır. Karar lib/yetki.ts'ten gelir.

export function raporlarErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.raporlar.adres);
}

/** Yazılım Programı · Program Raporu (eski sprint raporu); kural aynı. */
export function programRaporuErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.program_raporu.adres);
}
