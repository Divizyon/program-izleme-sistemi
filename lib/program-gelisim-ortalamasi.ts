import type { GelisimSatiri } from "@/lib/gelisim-sutunu";

// Son yayımlanan 360° döneminin program ortalaması · E8-T03 (IZL-US8.1.3)
//
// Kaynak: deg360.pizle_360_donem_v1 (dönem × ekip; yalnız published).
// Ortalama = geçerli genel dönem puanlarının toplamı ÷ geçerli puanı olan
// katılımcı sayısı (A9; kart): Σ sprint_total_score ÷ Σ scored_count, dönemin
// bütün ekipleri üzerinden. Eksik puan paydaya girmez (360 scored_count'a
// saymaz). Puanlar ve ağırlıklar 360'tan hazır gelir, yeniden hesaplanmaz;
// burada yalnızca ekip toplamları birleştirilir. Kişi verisi yoktur.
//
// Dönem: E5-T01 gibi sprint başına (sprintin ekip dönemleri birlikte). "Son
// yayımlanan": ekiplerinden birinin yayım zamanı en geç olan sprint.
// Hesap tek yerde: Direktörlük özeti (ve ileride ana sayfa) bunu çağırır
// (PO Ayşegül, 16 Aralık).

export interface ProgramGelisimOrtalamasi {
  sprintId: number;
  /** En geç yayım zamanı (ISO). */
  yayimTarihi: string;
  /** null: dönemde geçerli puan yok. */
  ortalama: number | null;
  /** Geçerli puanı olan katılımcı sayısı (payda). */
  katilimciSayisi: number;
}

/**
 * Son yayımlanan dönemin program ortalaması; yayımlanmış dönem yoksa null.
 * Sprinti olmayan (aktarılan eski) dönem seçilmez.
 */
export function programGelisimOrtalamasi(
  satirlar: readonly GelisimSatiri[],
): ProgramGelisimOrtalamasi | null {
  const yayimlanan = satirlar.filter(
    (s) =>
      s.result_status === "published" &&
      s.sprint_id !== undefined &&
      s.published_at !== undefined,
  );
  if (yayimlanan.length === 0) return null;

  const enGec = new Map<number, string>();
  for (const s of yayimlanan) {
    const onceki = enGec.get(s.sprint_id!);
    const zaman = s.published_at!;
    if (onceki === undefined || Date.parse(zaman) > Date.parse(onceki)) {
      enGec.set(s.sprint_id!, zaman);
    }
  }
  const [sprintId, yayimTarihi] = [...enGec].sort(
    (a, b) => Date.parse(b[1]) - Date.parse(a[1]) || b[0] - a[0],
  )[0];

  let toplam = 0;
  let sayi = 0;
  for (const s of yayimlanan) {
    if (s.sprint_id !== sprintId) continue;
    const n = s.scored_count ?? 0;
    if (n <= 0 || s.sprint_total_score === undefined) continue;
    toplam += s.sprint_total_score;
    sayi += n;
  }
  return {
    sprintId,
    yayimTarihi,
    ortalama: sayi > 0 ? toplam / sayi : null,
    katilimciSayisi: sayi,
  };
}
