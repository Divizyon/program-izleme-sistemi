import type { ReactNode } from "react";

import { RAPOR_BASLIGI } from "./dugmeler";

/**
 * Raporların üst şeridi: yalnız Rapor arşivi ve PDF indir (Sıla Aktaş, 23
 * Aralık). Arşivden eski bir rapor açılınca, güncel raporla karışmasın diye
 * dönemi solda yazar.
 */
export function RaporSeridi({
  donem,
  araclar,
}: {
  /** Yalnız arşivden açılan raporda; güncel raporda verilmez. */
  donem?: string;
  araclar: ReactNode;
}) {
  return (
    <section
      aria-label="Rapor dönemi"
      className="flex flex-wrap items-center gap-x-4 gap-y-3"
    >
      {donem && <h2 className={RAPOR_BASLIGI}>{donem}</h2>}
      <div className="ml-auto flex flex-wrap items-center gap-2">{araclar}</div>
    </section>
  );
}
