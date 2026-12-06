import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

// CSV yükleme ekranı, şablon indirme ve yükleme işlemi aynı kontrolden geçer:
// yalnızca Direktörlük (rol matrisi; katılımı kimin gireceği PO'ya soruldu).
// Sonuç lib/yetki.ts'ten gelir; oturum lib/oturum.ts'teki oturumuOku() ile okunur.

export function csvYuklemeErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.csv_yukleme.adres);
}
