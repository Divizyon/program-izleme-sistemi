import "server-only";

import { talepEslesmesiniGetir } from "@/lib/supabase/talep-ekip-sprint-deposu";

import type { Talep, TalepDurumu } from "./talep-ozeti";

// Talep verisi · E6-T08'in okuma ucu.
//
// Karar (PO Ayşegül Kocabaş ve TL Selçuk, 12 Aralık): bu task yalnızca
// gösterir, görünüm okumaz. Veri şuralardan gelecek:
//   - T-18.6 (Fatmagül, pi#175): talep listesi; açılış, ilk yanıt, durum,
//     durum geçmişi (pizle_gunluk_talep_v1, pizle_gunluk_talep_durum_v1).
//   - T-18.7 (Fatmagül): yanıt ve durum bilgisi, yanıt süresinin hesabı.
//   - E6-T07 (Muzaffer): talebin ekip ve sprintle eşlenmesi.
// E6-T07 ile bağlandı: talepEslesmesiniGetir() talep verisinin tek okumasına
// (gunlukTalepVerisiniGetir) ekip ve sprinti ekler. İzin
// yoksa, görünüm yoksa ya da okuma başarısızsa "veri_yok" döner; ekranda
// yalnızca Talep özeti bölümünde "Veri yok" görünür, ekip tablosu etkilenmez.

export type TalepOkumasi =
  | { durum: "tamam"; talepler: Talep[] }
  /** Günlük'e ulaşılamadı ya da görünüm henüz yok. */
  | { durum: "veri_yok" };

// Geri alınan (cancelled) talep okumada zaten yok. Günlük'te yeni bir durum
// kodu çıkarsa sayıma girmez; talep-ozeti.ts yalnız bu dördünü tanır.
const DURUMLAR: ReadonlySet<string> = new Set<TalepDurumu>([
  "open",
  "claimed",
  "answered",
  "closed",
]);

export async function talepleriOku(): Promise<TalepOkumasi> {
  const sonuc = await talepEslesmesiniGetir();
  if (sonuc.durum !== "tamam") return { durum: "veri_yok" };
  return {
    durum: "tamam",
    talepler: sonuc.talepler
      .filter((t) => DURUMLAR.has(t.durum))
      .map((t) => ({
        ekipId: t.ekipId,
        acilma: t.acilisZamani,
        ilkYanit: t.ilkYanitZamani,
        durum: t.durum as TalepDurumu,
      })),
  };
}
