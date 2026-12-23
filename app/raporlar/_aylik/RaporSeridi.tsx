import type { ReactNode } from "react";

/**
 * Program Raporu'nun üst şeridi: solda raporun türü ve dönemi, sağda Rapor
 * arşivi ve PDF indir (öteki rapora geçiş kalktı; Sıla Aktaş, 23 Aralık).
 * Kutusu yok (22 Aralık). Dönem adresten okunur (?sprint=); şeritte ok yok (PO,
 * 21 Aralık).
 */
export function RaporSeridi({
  ust,
  baslik,
  alt,
  araclar,
}: {
  /** Başlığın üstündeki küçük etiket. */
  ust: string;
  baslik: string;
  alt?: string;
  /** Rapor arşivi ve PDF indir. */
  araclar?: ReactNode;
}) {
  return (
    <section
      aria-label="Rapor dönemi"
      className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3"
    >
      <div className="flex min-w-0 grow basis-64 flex-col gap-1">
        <span className="text-label font-medium text-muted-foreground">
          {ust}
        </span>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="font-heading text-heading-lg text-foreground">
            {baslik}
          </h2>
          {alt && (
            <span className="text-body-sm text-muted-foreground">{alt}</span>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">{araclar}</div>
    </section>
  );
}
