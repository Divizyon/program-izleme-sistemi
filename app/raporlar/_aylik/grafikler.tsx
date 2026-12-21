import { formatOran } from "@/lib/devam";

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

const G = 640;
const X0 = 60;
const X1 = 610;
const Y0 = 20;
const Y1 = 180;

/** Değeri olan noktalardan çizgi; boş noktada çizgi kesilir. */
function yol(
  oranlar: readonly (number | null)[],
  x: (i: number) => number,
  y: (v: number) => number,
) {
  let d = "";
  let kopuk = true;
  oranlar.forEach((v, i) => {
    if (v === null) {
      kopuk = true;
      return;
    }
    d += `${kopuk ? "M" : "L"}${x(i).toFixed(1)} ${y(v).toFixed(1)} `;
    kopuk = false;
  });
  return d.trim();
}

export function EkipSeyriGrafigi({
  seyir,
}: {
  seyir: NonNullable<AylikRaporModeli["seyir"]>;
}) {
  const n = seyir.etiketler.length;
  const degerler = [
    ...seyir.program,
    ...seyir.ekipler.flatMap((e) => e.oranlar),
  ].filter((v): v is number => v !== null);
  // Alt sınır verinin altındaki ilk 10'luk; en çok 0.
  const alt = Math.max(
    0,
    Math.floor((Math.min(...degerler, 100) - 5) / 10) * 10,
  );
  const ust = 100;
  const x = (i: number) =>
    n <= 1 ? (X0 + X1) / 2 : X0 + (i * (X1 - X0)) / (n - 1);
  const y = (v: number) => Y1 - ((v - alt) / (ust - alt)) * (Y1 - Y0);
  const adim = ust - alt > 40 ? 20 : 10;
  const izgara: number[] = [];
  for (let v = alt; v <= ust; v += adim) izgara.push(v);

  return (
    <svg
      viewBox={`0 0 ${G} 210`}
      className="block h-auto w-full overflow-visible"
      role="img"
      aria-label={`Ekiplerin haftalık etkinlik katılımı: ${seyir.ekipler
        .map(
          (e) =>
            `${e.ad} ${e.oranlar.map((v, i) => `${seyir.etiketler[i]} ${formatOran(v)}`).join(", ")}`,
        )
        .join("; ")}. Program ortalaması: ${seyir.program
        .map((v, i) => `${seyir.etiketler[i]} ${formatOran(v)}`)
        .join(", ")}`}
    >
      {izgara.map((v) => (
        <g key={v}>
          <line
            x1={X0 - 10}
            x2={X1 + 10}
            y1={y(v)}
            y2={y(v)}
            className="stroke-border"
          />
          <text
            x={X0 - 18}
            y={y(v) + 4}
            textAnchor="end"
            className="fill-muted-foreground text-label"
          >
            %{v}
          </text>
        </g>
      ))}
      <path
        d={yol(seyir.program, x, y)}
        fill="none"
        strokeWidth="2"
        strokeDasharray="6 5"
        className="stroke-muted-foreground"
      />
      {seyir.ekipler.map((e, s) => (
        <path
          key={e.id}
          d={yol(e.oranlar, x, y)}
          fill="none"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={ekipRengi(s).cizgi}
        />
      ))}
      {seyir.ekipler.map((e, s) =>
        e.oranlar.map((v, i) =>
          v === null ? null : (
            <circle
              key={`${e.id}-${i}`}
              cx={x(i)}
              cy={y(v)}
              r="4"
              strokeWidth="2"
              className={`fill-card ${ekipRengi(s).cizgi}`}
            >
              <title>{`${e.ad} · ${seyir.etiketler[i]} haftası: ${formatOran(v)}`}</title>
            </circle>
          ),
        ),
      )}
      {seyir.etiketler.map((t, i) => (
        <text
          key={t}
          x={x(i)}
          y="204"
          textAnchor="middle"
          className={`fill-foreground text-label ${i === n - 1 ? "font-semibold" : ""}`}
        >
          {t}
        </text>
      ))}
    </svg>
  );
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
