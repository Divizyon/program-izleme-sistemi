import type { ReactNode } from "react";

/**
 * Raporların üst şeridi (Aylık rapor V1, Program Raporu): solda raporun türü ve
 * dönemi, sağda yalnız Rapor arşivi ve PDF indir (öteki rapora geçiş kalktı;
 * Sıla Aktaş, 23 Aralık). Kutusu yok (22 Aralık). Dönem adresten okunur (?ay=,
 * ?sprint=); şeritte ok yok (PO, 21 Aralık). `tarih` verilirse PDF'in ilk
 * sayfasındaki başlık düzeni: dönem başlığın altında, düğmelerin altında
 * hazırlanma tarihi, altta kehribar çizgi.
 */
export function RaporSeridi({
  ust,
  baslik,
  alt,
  tarih,
  araclar,
}: {
  /** Başlığın üstündeki küçük etiket. */
  ust: string;
  baslik: string;
  alt?: string;
  /** Hazırlanma tarihi ("22.12.2026"); PDF'teki başlık düzenini açar. */
  tarih?: string;
  /** Rapor arşivi ve PDF indir. */
  araclar?: ReactNode;
}) {
  const pdfDuzeni = tarih !== undefined;

  return (
    <section
      aria-label="Rapor dönemi"
      className={`flex flex-wrap justify-between gap-x-4 gap-y-3 ${
        pdfDuzeni ? "items-end border-b-4 border-kehribar pb-4" : "items-center"
      }`}
    >
      <div className="flex min-w-0 grow basis-64 flex-col gap-1">
        <span
          className={
            pdfDuzeni
              ? "font-heading text-label font-bold tracking-wider text-menu-secili-yazi"
              : "text-label font-medium text-muted-foreground"
          }
        >
          {ust}
        </span>
        <div
          className={
            pdfDuzeni
              ? "flex flex-col gap-1"
              : "flex flex-wrap items-baseline gap-x-3 gap-y-1"
          }
        >
          <h2
            className={`font-heading text-foreground ${
              pdfDuzeni ? "text-display font-extrabold" : "text-heading-lg"
            }`}
          >
            {baslik}
          </h2>
          {alt && (
            <span
              className={`text-muted-foreground ${
                pdfDuzeni ? "text-body-md" : "text-body-sm"
              }`}
            >
              {alt}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col items-end gap-3">
        <div className="flex flex-wrap items-center gap-2">{araclar}</div>
        {tarih && (
          <p className="flex flex-col items-end text-label text-muted-foreground">
            Hazırlanma tarihi
            <b className="font-heading text-body-md font-bold text-foreground tabular-nums">
              {tarih}
            </b>
          </p>
        )}
      </div>
    </section>
  );
}
