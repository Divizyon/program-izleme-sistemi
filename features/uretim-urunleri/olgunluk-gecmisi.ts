import { istanbulGunu } from "@/lib/devam";
import type { OlgunlukGecisi } from "@/lib/marketplace-olgunluk-gecmisi";
import { formatGun } from "@/lib/tarih";

import { olgunlukAdi } from "./urunler";

// Ürün detayında olgunluk geçmişi · E4-T06 (AC-09.1–09.4)
//
// Geçmiş T-4.5'in okumasından gelir (lib/marketplace-olgunluk-gecmisi.ts):
// sıra, önceki seviyede kalınan gün ve tahmini başlangıç orada hesaplanır.
// Bu dosya yalnızca gösterimi yapar. Değişikliği yapan kişi okumada da yoktur,
// burada da gösterilmez.

export const OLGUNLUK_GECMISI_METINLERI = {
  baslik: "Olgunluk geçmişi",
  ilkSecim: "İlk seçim",
  tahmini: "Tahmini",
  tahminiAciklama:
    "Tahmini başlangıç: gerçek geçiş zamanı değil, gün hesabına girmez.",
  bos: "Henüz olgunluk değişikliği yok.",
  veriYok: "Olgunluk geçmişi henüz bağlı değil.",
  okunamadi: "Olgunluk geçmişi okunamadı.",
} as const;

const M = OLGUNLUK_GECMISI_METINLERI;

export interface OlgunlukGecmisiSatiri {
  id: number;
  /** "Demo → Beta" ya da "İlk seçim: Demo" */
  gecisMetni: string;
  /** "7 gün"; hesaplanmadıysa (ilk kayıt, tahmini başlangıç) null. */
  gunMetni: string | null;
  /** "08.12.2026" (Türkiye günü) */
  tarihMetni: string;
  tahmini: boolean;
}

function tarihMetni(an: string): string {
  return formatGun(istanbulGunu(new Date(an)));
}

/**
 * Okumadan gelen geçişleri ekran satırlarına çevirir. Sıra okumadakiyle
 * aynıdır (tarih sırası, ilk seçim dahil). Önceki seviyesi olmayan geçiş ilk
 * seçimdir. Boş seviye "Belirtilmemiş" yazar. Tahmini başlangıç etiketlenir ve
 * gün sayısı göstermez (okumada da hesaplanmaz).
 */
export function olgunlukGecmisiSatirlari(
  gecisler: readonly OlgunlukGecisi[],
): OlgunlukGecmisiSatiri[] {
  return gecisler.map((g) => {
    const yeni = olgunlukAdi(g.yeniSeviye);
    const gecisMetni =
      g.oncekiSeviye === null
        ? `${M.ilkSecim}: ${yeni}`
        : `${olgunlukAdi(g.oncekiSeviye)} → ${yeni}`;
    return {
      id: g.id,
      gecisMetni,
      gunMetni:
        g.tahmini || g.oncekiSeviyedeGun === null
          ? null
          : `${g.oncekiSeviyedeGun} gün`,
      tarihMetni: tarihMetni(g.tarih),
      tahmini: g.tahmini,
    };
  });
}

/** Ürün detayının adresi. */
export function urunDetayiAdresi(urunId: string): string {
  return `/uretim/${encodeURIComponent(urunId)}`;
}
