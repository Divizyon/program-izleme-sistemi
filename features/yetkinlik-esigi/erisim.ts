import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

// "İlerleme yok" eşikleri ekranı (E5-T06): yetkinlik adı ve eşik; kişisel
// veri yok, erişim kaydı yazılmaz. Tek rol Direktörlük açar ve değiştirir.

export function esikEkraniErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.ilerleme_esikleri.adres);
}
