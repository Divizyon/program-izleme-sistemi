import "server-only";

import type { Talep } from "./talep-ozeti";

// Talep verisi · E6-T08'in okuma ucu.
//
// Talepler Günlük'ün talep görünümünden (divizyon-veri#214) okunacak:
// temel alanlar T-18.6, ilk yanıt ve durum T-18.7, ekip ve sprint eşlemesi
// E6-T07. O okuma bu repoya gelene kadar burası "veri_yok" döner ve ekranda
// yalnızca Talep özeti bölümünde "Veri yok" görünür; ekip tablosu etkilenmez.
// Okuma gelince yalnızca bu fonksiyonun gövdesi değişir; sayma kuralı
// (talep-ozeti.ts) ve ekran aynı kalır.

export type TalepOkumasi =
  | { durum: "tamam"; talepler: Talep[] }
  /** Günlük'e ulaşılamadı ya da görünüm henüz yok. */
  | { durum: "veri_yok" };

export async function talepleriOku(): Promise<TalepOkumasi> {
  return { durum: "veri_yok" };
}
