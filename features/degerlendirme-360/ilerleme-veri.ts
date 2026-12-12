import "server-only";

import type { IlerlemeVerisi } from "./ilerlemeyen-yetkinlikler";

// "İlerleme yok" işaretlerinin okuma ucu · E5-T07.
//
// İşaretler ve değerlendirici türüne göre değişim E5-T06'dan (Esmanur) gelir;
// eşik kuralı orada tutulur. O dev'e girene kadar burası null döner ve
// panelde "İlerleme işaretleri henüz alınmadı." yazar. E5-T06 gelince yalnızca
// bu fonksiyonun gövdesi değişir (E5-T02 ile birlikte takip PR'ı).
export async function ilerlemeIsaretleriniOku(): Promise<IlerlemeVerisi | null> {
  return null;
}
