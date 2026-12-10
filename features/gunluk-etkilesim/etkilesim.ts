import type { Gun } from "@/lib/devam";
import type { GunlukAktiflikGunu } from "@/lib/gunluk-aktiflik";

// Günlük etkileşim sayısı · T-2.3 (US-2-DG; AC-02.2, 02.3, 02.6)
//
// Her program günü için o gün Dijital Günlük'te kayıt oluşturan farklı kişi
// sayısı. Sayı hiçbir tabloya yazılmaz (K4, AC-00.6; izleme.journal_interactions
// T-0.4 ile kaldırıldı): ekran açılınca ve "Yenile"de T-2.2'nin okumasıyla
// (lib/supabase/gunluk-aktiflik-deposu.ts · gunlukAktifliginiGetir) yeniden
// hesaplanır. Kural belgesi: docs/kurallar/gunluk-etkilesim.md.
//
// Sayma kuralı T-2.2'nindir ve burada yeniden yazılmaz (lib/gunluk-aktiflik.ts):
//   - aynı kişinin aynı gündeki birden çok kaydı bir sayılır,
//   - yalnızca kişinin kendisine açık (gizli) kayıtlar da sayılır; içerik okunmaz,
//   - gelecek tarihli, takvim dışı ya da zorunlu alanı eksik kayıt sayıya girmez,
//   - Günlük'te silinen kayıt görünümde olmadığı için sonraki okumada düşer.
//
// Bu fonksiyon o sayıları program takvimine yerleştirir: takvimdeki her
// gerçekleşmiş program günü (bugün dahil) listede yer alır; o gün kaydı
// olmayan günün sayısı 0'dır. Henüz gelmemiş program günü listede yoktur.

export interface EtkilesimGunu {
  gun: Gun;
  /** O gün kayıt oluşturan farklı kişi sayısı. */
  kisiSayisi: number;
}

/**
 * Program günlerine göre etkileşim sayısı, eskiden yeniye.
 *
 * @param aktiflik T-2.2'nin gün bazındaki sonucu (okuma sonucunun `gunler` alanı).
 * @param programGunleri Ortak program takvimindeki günler.
 * @param bugun Okumanın Türkiye günü; bundan sonraki program günü listelenmez.
 */
export function etkilesimSayilari(
  aktiflik: readonly GunlukAktiflikGunu[],
  programGunleri: Iterable<Gun>,
  bugun: Gun,
): EtkilesimGunu[] {
  const sayilar = new Map(aktiflik.map((g) => [g.gun, g.aktifKisiSayisi]));
  return [...new Set(programGunleri)]
    .filter((gun) => gun <= bugun)
    .sort()
    .map((gun) => ({ gun, kisiSayisi: sayilar.get(gun) ?? 0 }));
}
