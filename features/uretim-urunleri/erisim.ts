import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

// Üretim görünümü ürün listesi (E4-T04) yalnızca Direktörlük (`direktor`)
// girişiyle açılır; rolü olmayan hesap 403, oturumu olmayan 401 alır. Karar
// lib/yetki.ts'ten gelir.

export function uretimUrunleriErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.uretim_urunleri.adres);
}
