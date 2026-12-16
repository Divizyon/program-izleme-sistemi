import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

// Günlük aktiflik ekranı (E4-T01) toplu veri gösterir: gün ve ekip başına
// sayı ve oran, kişi yok. Tek rol Direktörlük (`direktor`) açar; rolü
// olmayan hesap 403, oturumu olmayan 401 alır. Karar lib/yetki.ts'ten.

export function gunlukAktiflikErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.gunluk_aktiflik.adres);
}

/** Talepler sekmesi (/katilim/gunluk/talepler); aynı kural, kendi adresi. */
export function gunlukTaleplerErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.gunluk_talepler.adres);
}
