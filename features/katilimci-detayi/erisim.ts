import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

// Katılımcı detay ekranı ve servisi aynı kontrolden geçer (T-23.2).
// Hangi rolün göreceğine lib/yetki.ts karar verir; burada kural yazılmaz.
// Oturum lib/oturum.ts'teki oturumuOku() ile okunur.

export function katilimciDetayiErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.katilimci_detayi.adres);
}
