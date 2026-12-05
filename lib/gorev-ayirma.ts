import type { z } from "zod";

import { clickupGorevSemasi, dogrula, type DogrulamaHatasi } from "./dogrulama";

// Geçersiz ClickUp görevini atlayıp diğerlerini işlemeye devam etme (T-11.2,
// AC-11.3). Aktarım ClickUp'tan gelen görevleri bu fonksiyondan geçirir:
// T-11.1 kontrolünden (`clickupGorevSemasi`) geçen görevler kaydedilmek üzere
// döner, geçemeyenler atlanır ve hata raporuna yazılır. Bir görevin geçersiz
// olması aktarımı durdurmaz.
//
// İki yerde kullanılır:
//   - İlk tam aktarım (T-5.3): bütün görevler tek çağrıda verilir.
//   - Anlık değişiklik (T-10.2): her gelen değişiklik ayrı çağrıda verilir;
//     geçersiz olan işlenmez, arkasından gelenler etkilenmez.
//
// Veritabanına yazmaz; kaydetme ve hata raporunu saklama ayrı adımdır.

export type ClickupGorevi = z.infer<typeof clickupGorevSemasi>;

export type GorevHatasi = DogrulamaHatasi & {
  /** Görevin gelen listedeki sırası (1'den başlar). */
  sira: number;
  /** Görevin ClickUp kimliği; kimlik eksik ya da metin değilse null. */
  gorevId: string | null;
};

export type GorevAyirmaSonucu = {
  /** Kontrolden geçen görevler, geliş sırasıyla. */
  gecerliGorevler: ClickupGorevi[];
  /** Atlanan görevlerin hataları. Bir görevde birden çok hata olabilir. */
  hatalar: GorevHatasi[];
  /** Atlanan görev sayısı. */
  atlananGorevSayisi: number;
};

function gorevKimligi(gorev: unknown): string | null {
  if (typeof gorev !== "object" || gorev === null) return null;
  const id = (gorev as { id?: unknown }).id;
  if (typeof id !== "string") return null;
  const kirpilmis = id.trim();
  return kirpilmis === "" ? null : kirpilmis;
}

/**
 * Görevleri T-11.1 kurallarıyla kontrol eder; geçerlileri döner, geçersizleri
 * atlayıp hata raporuna yazar. Hiçbir görev diğerinin işlenmesini engellemez.
 */
export function gorevleriAyir(gorevler: readonly unknown[]): GorevAyirmaSonucu {
  const gecerliGorevler: ClickupGorevi[] = [];
  const hatalar: GorevHatasi[] = [];
  let atlananGorevSayisi = 0;

  gorevler.forEach((gorev, i) => {
    const sonuc = dogrula(clickupGorevSemasi, gorev);
    if (sonuc.basarili) {
      gecerliGorevler.push(sonuc.veri);
      return;
    }
    atlananGorevSayisi++;
    const gorevId = gorevKimligi(gorev);
    for (const h of sonuc.hatalar) {
      hatalar.push({ ...h, sira: i + 1, gorevId });
    }
  });

  return { gecerliGorevler, hatalar, atlananGorevSayisi };
}
