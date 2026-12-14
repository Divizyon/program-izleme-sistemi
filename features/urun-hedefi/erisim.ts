import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

// Ürün hedefi ekranı (E6-T09): dönemin hedefi ve değişiklik geçmişi; katılımcı
// verisi yok. Tek rol Direktörlük (`direktor`) açar ve değiştirir; karar
// lib/yetki.ts ve lib/urun-hedefi.ts'ten gelir, burada kural yazılmaz.

export function urunHedefiErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.urun_hedefi.adres);
}
