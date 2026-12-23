import type { ReactNode } from "react";

import { RAPOR_BASLIGI } from "./dugmeler";

/**
 * Raporların üst şeridi: yalnız Rapor arşivi ve PDF indir (Sıla Aktaş, 23
 * Aralık). Arşivden eski bir rapor açılınca, güncel raporla karışmasın diye
 * dönemi solda yazar.
 */
export function RaporSeridi({
  donem,
  hazirlanma,
  araclar,
}: {
  /** Yalnız arşivden açılan raporda; güncel raporda verilmez. */
  donem?: string;
  /** "23.12.2026" */
  hazirlanma?: string;
  araclar: ReactNode;
}) {
  return (
    <section
      aria-label="Rapor dönemi"
      className="flex flex-wrap items-center gap-x-4 gap-y-3"
    >
      {donem && <h2 className={RAPOR_BASLIGI}>{donem}</h2>}
      {hazirlanma && (
        <p className="ml-auto text-label text-muted-foreground">
          Hazırlanma tarihi{" "}
          <b className="font-bold text-foreground tabular-nums">{hazirlanma}</b>
        </p>
      )}
      <div
        className={`flex flex-wrap items-center gap-2 ${hazirlanma ? "" : "ml-auto"}`}
      >
        {araclar}
      </div>
    </section>
  );
}
