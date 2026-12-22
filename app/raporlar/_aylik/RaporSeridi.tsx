import type { ReactNode } from "react";

import { IKINCIL_DUGME } from "./dugmeler";
import { GecisBaglantisi } from "./gecis";

export type RaporGorunumu = "aylik" | "sprint";

const AD: Record<RaporGorunumu, string> = {
  aylik: "Aylık rapor",
  sprint: "Sprint özeti",
};

/** Görünüm düğmelerinin ikonları (24'lük çizgi ikon, currentColor). */
const IKON: Record<RaporGorunumu, string> = {
  // Aylık: takvim
  aylik: "M4 5h16v15H4zM4 10h16M9 3v4M15 3v4",
  // Sprint: ileri giden döngü oku
  sprint: "M4 12a8 8 0 0 1 14-5.3M20 4v4h-4M20 12a8 8 0 0 1-14 5.3M4 20v-4h4",
};

function GorunumIkonu({ gorunum }: { gorunum: RaporGorunumu }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={IKON[gorunum]} />
    </svg>
  );
}

/**
 * Raporlar'ın üst şeridi (Aylık rapor V1, Sprint raporu V1): solda raporun
 * türü ve dönemi, sağda öteki rapora geçiş, Rapor arşivi ve PDF indir. Kutusu
 * yok (22 Aralık). Dönem adresten okunur (?ay=, ?sprint=); şeritte ok yok
 * (PO, 21 Aralık). `tarih` verilirse PDF'in ilk sayfasındaki başlık düzeni:
 * dönem başlığın altında, düğmelerin altında hazırlanma tarihi, altta kehribar
 * çizgi.
 */
export function RaporSeridi({
  gorunum,
  ust,
  baslik,
  alt,
  tarih,
  gecisAdresi,
  araclar,
}: {
  gorunum: RaporGorunumu;
  /** Başlığın üstündeki küçük etiket. */
  ust: string;
  baslik: string;
  alt?: string;
  /** Hazırlanma tarihi ("22.12.2026"); PDF'teki başlık düzenini açar. */
  tarih?: string;
  /** Öteki raporun adresi (seçili dönemler korunur). */
  gecisAdresi: string;
  /** Rapor arşivi ve PDF indir. */
  araclar?: ReactNode;
}) {
  const diger: RaporGorunumu = gorunum === "aylik" ? "sprint" : "aylik";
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
        <nav
          aria-label="Rapor görünümleri"
          className="flex flex-wrap items-center gap-2"
        >
          <GecisBaglantisi
            href={gecisAdresi}
            nereden={gorunum}
            nereye={diger}
            className={IKINCIL_DUGME}
          >
            <GorunumIkonu gorunum={diger} />
            {AD[diger]}
          </GecisBaglantisi>

          {araclar && (
            <>
              <span aria-hidden="true" className="mx-1 h-7 w-px bg-border" />
              <span className="flex items-center gap-2">{araclar}</span>
            </>
          )}
        </nav>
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

/** Raporların adresi; seçili ay ve sprint korunur. */
export function raporAdresi(
  gorunum: RaporGorunumu,
  donem: { ay?: string | null; sprint?: number | null },
): string {
  const yol = gorunum === "aylik" ? "/raporlar" : "/raporlar/sprint";
  const sorgu = new URLSearchParams();
  if (donem.ay) sorgu.set("ay", donem.ay);
  if (donem.sprint) sorgu.set("sprint", String(donem.sprint));
  const s = sorgu.toString();
  return s ? `${yol}?${s}` : yol;
}
