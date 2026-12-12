import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

// Etkinlikler ekranı (T10.2) yalnızca Direktörlük (`direktor`) girişiyle
// açılır; rolü olmayan hesap 403, oturumu olmayan 401 alır. Karar
// lib/yetki.ts'ten gelir (Epic 2 T-21.0 matrisi değişirse orada güncellenir).

export function etkinliklerErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.etkinlikler.adres);
}
