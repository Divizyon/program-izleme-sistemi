import type { AylikRaporModeli } from "./model";

// Aylık raporun grafikleri (sunucuda çizilir). Renkler DESIGN_RULES grafik
// token'larından; seriler sabit sırayla (ekip sırası sabit, renk sırası
// değişmez). Her noktanın değeri üzerine gelince <title> ile, grafiğin
// tamamı aria-label ile okunur; kesin değerler yanındaki tabloda da yazar.

/** Ekip serilerinin renkleri; sırayla, döngüye girmeden. */
export const EKIP_RENKLERI = [
  { cizgi: "stroke-chart-1", zemin: "bg-chart-1" },
  { cizgi: "stroke-chart-2", zemin: "bg-chart-2" },
  { cizgi: "stroke-chart-3", zemin: "bg-chart-3" },
  { cizgi: "stroke-chart-4", zemin: "bg-chart-4" },
  { cizgi: "stroke-chart-5", zemin: "bg-chart-5" },
  { cizgi: "stroke-chart-6", zemin: "bg-chart-6" },
] as const;

export function ekipRengi(sira: number) {
  return EKIP_RENKLERI[Math.min(sira, EKIP_RENKLERI.length - 1)];
}

export function AktifKatilimciGrafigi({
  aktif,
}: {
  aktif: NonNullable<AylikRaporModeli["aktif"]>;
}) {
  const en = Math.max(...aktif.gunler.map((g) => g.payda), 1);
  const n = aktif.gunler.length;
  const genislik = 40;
  const aralik = 300 / n;
  return (
    <svg
      viewBox="0 0 300 160"
      className="block h-auto w-full overflow-visible"
      role="img"
      aria-label={`Son program günlerinde Günlük'e yazan katılımcı: ${aktif.gunler
        .map((g) => `${g.gun} ${g.kisi} / ${g.payda}`)
        .join(", ")}`}
    >
      <line
        x1="0"
        x2="300"
        y1="20"
        y2="20"
        strokeDasharray="5 4"
        className="stroke-border"
      />
      <text
        x="300"
        y="14"
        textAnchor="end"
        className="fill-muted-foreground text-label"
      >
        {en} katılımcı
      </text>
      {aktif.gunler.map((g, i) => {
        const h = (g.kisi / en) * 110;
        const cx = aralik * i + aralik / 2;
        return (
          <g key={g.gun}>
            <rect
              x={cx - genislik / 2}
              y={130 - h}
              width={genislik}
              height={h}
              rx="4"
              className={i === n - 1 ? "fill-chart-7" : "fill-chart-1"}
            >
              <title>{`${g.gun}: ${g.kisi} / ${g.payda}`}</title>
            </rect>
            <text
              x={cx}
              y={130 - h - 6}
              textAnchor="middle"
              className="fill-foreground text-label font-semibold tabular-nums"
            >
              {g.kisi}
            </text>
            <text
              x={cx}
              y="154"
              textAnchor="middle"
              className="fill-muted-foreground text-label"
            >
              {g.gun}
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
        className="stroke-chart-1"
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
