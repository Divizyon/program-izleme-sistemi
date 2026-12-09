import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

// Kapanmış sprint sonucu (T-45.2) toplu veri gösterir: kart adları ve
// ekipler, kişi yok. Tek rol Direktörlük (`direktor`); kural lib/yetki.ts'te.

export function kapanisSonucuErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.kapanis_sonucu.adres);
}
