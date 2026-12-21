import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

// Sprint plan / gerçekleşme özeti (T-40.1) toplu veri gösterir: proje
// (ekip), sprint, sayılar ve kart adları; kişi yok. Tek rol Direktörlük
// (`direktor`); kural lib/yetki.ts'te.

export function planOzetiErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.plan_ozeti.adres);
}
