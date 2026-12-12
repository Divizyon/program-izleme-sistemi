import "server-only";

import type { Talep } from "./talep-ozeti";

// Talep verisi · E6-T08'in okuma ucu.
//
// Karar (PO Ayşegül Kocabaş ve TL Selçuk, 12 Aralık): bu task yalnızca
// gösterir, görünüm okumaz. Veri şuralardan gelecek:
//   - T-18.6 (Fatmagül, pi#175): talep listesi; açılış, ilk yanıt, durum,
//     durum geçmişi (pizle_gunluk_talep_v1, pizle_gunluk_talep_durum_v1).
//   - T-18.7 (Fatmagül): yanıt ve durum bilgisi, yanıt süresinin hesabı.
//   - E6-T07 (Muzaffer): talebin ekip ve sprintle eşlenmesi.
// Onlar gelene kadar burası "veri_yok" döner; ekranda yalnızca Talep özeti
// bölümünde "Veri yok" görünür, ekip tablosu etkilenmez. Bağlantı gelince
// yalnızca bu fonksiyonun gövdesi değişir; sayma kuralı (talep-ozeti.ts) ve
// ekran aynı kalır.

export type TalepOkumasi =
  | { durum: "tamam"; talepler: Talep[] }
  /** Günlük'e ulaşılamadı ya da görünüm henüz yok. */
  | { durum: "veri_yok" };

export async function talepleriOku(): Promise<TalepOkumasi> {
  return { durum: "veri_yok" };
}
