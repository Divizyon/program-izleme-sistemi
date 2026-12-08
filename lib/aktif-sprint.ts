import type { Gun } from "./devam";

// Aktif sprint · PO kararı (Sıla Aktaş, 7 Aralık 2026 13:45; AC-46.3, AC-48.3)
//
// Aktif sprint, programın bugünü kapsayan ortak sprintidir (ortak.sprints);
// bütün ekipler için aynıdır. Bugünü kapsayan sprint yoksa aktif sprint yok.
// Ekip listesi (T-48.1) ve dönem kısayolları (T-37.1) bu kuralı kullanır.

export interface SprintAraligi {
  baslangic: Gun;
  bitis: Gun;
}

/**
 * Bugünü kapsayan sprint (iki uç dahil). Birden çoksa en son başlayanı;
 * yoksa null. Sprintler aynı programa ait olmalı; süzme çağıranın işi.
 */
export function bugunuKapsayanSprint<S extends SprintAraligi>(
  sprintler: readonly S[],
  bugun: Gun,
): S | null {
  const adaylar = sprintler.filter(
    (s) => s.baslangic <= bugun && bugun <= s.bitis,
  );
  return (
    [...adaylar].sort((a, b) => b.baslangic.localeCompare(a.baslangic))[0] ??
    null
  );
}
