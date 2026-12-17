import "server-only";

import type { IlerlemeVerisi } from "@/lib/ilerleme-isareti";

// "İlerleme yok" işaretlerinin okuma ucu · E6-T05, E7-T03.
//
// E6-T05'in dikkat işaretleri (Program İlerlemesi) ve E7-T03 uyarısı bu
// okumayı kullanır; bu yüzden lib'de. 360 ekranı (E5-T07) işaretleri kendi
// okumasından hesaplar (lib/degerlendirme-360/ilerleme-hesabi.ts).
//
// Hesap E5-T06'nın (lib/ilerleme-isaretleme.ts); girdilerini yalnız 360
// okuması üretiyor. O okumanın çekirdeği lib/degerlendirme-360/'ya taşındı
// ("A yolu" A1, Selçuk 16 Aralık); okuma ve depo gelene kadar (A2) burası
// null döner, o zaman yalnızca gövdesi değişir.
export async function ilerlemeIsaretleriniOku(): Promise<IlerlemeVerisi | null> {
  return null;
}
