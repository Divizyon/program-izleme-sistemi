import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

// Direktörlük özeti (E8-T01) toplu veri gösterir: dönem bilgisi ve kart
// başlıkları; kişi adı, e-posta ya da kişi bazlı kayıt yok. Tek rol
// Direktörlük (`direktor`) açar; rolü olmayan hesap 403, oturumu olmayan 401
// alır. Karar lib/yetki.ts'ten gelir.

export function direktorlukOzetiErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.ozet.adres);
}
