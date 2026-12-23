import type { GelisimProgrami } from "@/lib/gelisim-programi";

import type { AylikRaporModeli } from "./model";

// Aylık raporun grafikleri (sunucuda çizilir). Renkler DESIGN_RULES grafik
// token'larından; her programın rengi sabittir. Her noktanın değeri üzerine
// gelince <title> ile, grafiğin tamamı aria-label ile okunur.

/** Programların seri renkleri (Ürünler panosuyla aynı). */
export const PROGRAM_RENGI: Record<
  GelisimProgrami,
  { cizgi: string; zemin: string }
> = {
  yazilim: { cizgi: "stroke-chart-1", zemin: "bg-chart-1" },
  animasyon: { cizgi: "stroke-chart-4", zemin: "bg-chart-4" },
  yeni_medya: { cizgi: "stroke-chart-3", zemin: "bg-chart-3" },
};

/** Son dört haftada haftalık ortalama aktif katılımcı; hafta başına çubuk. */
export function AktifKatilimciGrafigi({
  aktif,
}: {
  aktif: NonNullable<AylikRaporModeli["aktif"]>;
}) {
  const en = Math.max(...aktif.haftalar.map((h) => h.payda), 1);
  const n = aktif.haftalar.length;
  const genislik = 56;
  const aralik = 400 / n;
  return (
    <svg
      viewBox="0 0 400 170"
      className="block h-auto w-full overflow-visible"
      role="img"
      aria-label={`Haftalık aktif katılımcı: ${aktif.haftalar
        .map((h) => `${h.hafta} haftası ${h.kisi} / ${h.payda}`)
        .join(", ")}`}
    >
      <line
        x1="0"
        x2="400"
        y1="20"
        y2="20"
        strokeDasharray="5 4"
        className="stroke-border"
      />
      <text
        x="400"
        y="14"
        textAnchor="end"
        className="fill-muted-foreground text-label"
      >
        {en} katılımcı
      </text>
      {aktif.haftalar.map((h, i) => {
        const boy = (h.kisi / en) * 120;
        const cx = aralik * i + aralik / 2;
        return (
          <g key={h.hafta}>
            <rect
              x={cx - genislik / 2}
              y={140 - boy}
              width={genislik}
              height={boy}
              rx="4"
              className={i === n - 1 ? "fill-chart-7" : "fill-grafik"}
            >
              <title>{`${h.hafta} haftası: ${h.kisi} / ${h.payda}`}</title>
            </rect>
            <text
              x={cx}
              y={140 - boy - 6}
              textAnchor="middle"
              className="fill-foreground text-label font-semibold tabular-nums"
            >
              {h.kisi}
            </text>
            <text
              x={cx}
              y="164"
              textAnchor="middle"
              className="fill-muted-foreground text-label"
            >
              {h.hafta}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function PlanHalkasi({
  gerceklesen,
  planlanan,
}: {
  gerceklesen: number;
  planlanan: number;
}) {
  const yuzde =
    planlanan === 0 ? 0 : Math.min(100, (gerceklesen / planlanan) * 100);
  return (
    <svg
      viewBox="0 0 120 120"
      className="size-24 shrink-0"
      role="img"
      aria-label={`Gerçekleşen ${gerceklesen} / planlanan ${planlanan} etkinlik`}
    >
      <circle
        cx="60"
        cy="60"
        r="48"
        fill="none"
        strokeWidth="12"
        className="stroke-muted"
      />
      <circle
        cx="60"
        cy="60"
        r="48"
        pathLength={100}
        fill="none"
        strokeWidth="12"
        strokeDasharray={`${yuzde} 100`}
        transform="rotate(-90 60 60)"
        className="stroke-grafik"
      />
      <text
        x="60"
        y="60"
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-foreground font-heading text-heading-sm tabular-nums"
      >
        {gerceklesen}/{planlanan}
      </text>
    </svg>
  );
}
