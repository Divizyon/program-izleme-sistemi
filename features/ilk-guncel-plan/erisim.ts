import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

// İlk ve güncel plan (T-44.1) toplu veri gösterir: epic, kart adı, ekip ve
// tarihler; kişi yok. Tek rol Direktörlük (`direktor`); kural lib/yetki.ts'te.

export function ilkGuncelPlanErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.ilk_guncel_plan.adres);
}
