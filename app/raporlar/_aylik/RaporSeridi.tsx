import type { ReactNode } from "react";

import { KUTU } from "@/components/gorunum";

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
 * türü ve dönemi, sağda öteki rapora geçiş, Rapor arşivi ve PDF indir.
 * Dönem adresten okunur (?ay=, ?sprint=); şeritte ok yok (PO, 21 Aralık).
 */
export function RaporSeridi({
  gorunum,
  ust,
  baslik,
  alt,
  gecisAdresi,
  araclar,
}: {
  gorunum: RaporGorunumu;
  /** Başlığın üstündeki küçük etiket ("Aylık rapor"). */
  ust: string;
  baslik: string;
  alt?: string;
  /** Öteki raporun adresi (seçili dönemler korunur). */
  gecisAdresi: string;
  /** Rapor arşivi ve PDF indir. */
  araclar?: ReactNode;
}) {
  const diger: RaporGorunumu = gorunum === "aylik" ? "sprint" : "aylik";

  return (
    <section
      aria-label="Rapor dönemi"
      className={`${KUTU} flex flex-wrap items-center gap-x-4 gap-y-3`}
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
