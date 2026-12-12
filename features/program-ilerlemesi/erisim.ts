import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

// Program İlerlemesi (E6-T01) toplu veri gösterir: ekip adları ve ekip
// değerleri, kişi bazlı veri yok. Tek rol Direktörlük (`direktor`) açar;
// rolü olmayan hesap 403, oturumu olmayan 401 alır. Karar lib/yetki.ts'ten.

export function programIlerlemesiErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.program_ilerlemesi.adres);
}
