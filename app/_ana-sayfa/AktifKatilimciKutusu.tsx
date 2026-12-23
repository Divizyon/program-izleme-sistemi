import type { OranGunu } from "@/lib/gunluk-aktiflik-orani";
import { formatKisaGun } from "@/lib/tarih";

import { Bos, Kutu, KUTU_BASLIGI } from "./ozet-parcalari";

/** Ana sayfa · Aktif katılımcı: son program günleri. */
export function AktifKatilimciKutusu({
  gunler,
  hata,
}: {
  gunler: readonly OranGunu[];
  hata: boolean;
}) {
  const son = gunler.at(-1);
  return (
    <Kutu>
      <h3 className={KUTU_BASLIGI}>Aktif katılımcı</h3>
      {son ? (
        <p className="flex items-baseline gap-1.5 font-heading text-heading-lg font-semibold text-foreground tabular-nums">
          {son.kisiSayisi}
          <span className="text-body-md font-normal text-muted-foreground">
            / {son.payda}
          </span>
        </p>
      ) : (
        <Bos hata={hata} />
      )}
      {gunler.length > 1 && <Kivrim gunler={gunler} />}
    </Kutu>
  );
}

function Kivrim({
  gunler,
}: {
  gunler: readonly { gun: string; kisiSayisi: number | null }[];
}) {
  const degerler = gunler.map((g) => g.kisiSayisi ?? 0);
  const en = Math.max(...degerler, 1);
  const x = (i: number) => 24 + (i * 412) / (gunler.length - 1);
  const y = (v: number) => 150 - (v / en) * 90;
  const d = degerler.map((v, i) => `${i ? "L" : "M"}${x(i)} ${y(v)}`).join(" ");
  return (
    <svg
      viewBox="0 0 460 190"
      className="mt-auto block h-auto w-full overflow-visible"
      role="img"
      aria-label={`Son program günlerinde Günlük'e yazan katılımcı: ${gunler
        .map((g) => `${formatKisaGun(g.gun)} ${g.kisiSayisi}`)
        .join(", ")}`}
    >
      {[60, 105, 150].map((v) => (
        <line
          key={v}
          x1="24"
          x2="436"
          y1={v}
          y2={v}
          className="stroke-border"
        />
      ))}
      <path
        d={`${d} L${x(degerler.length - 1)} 162 L${x(0)} 162 Z`}
        className="fill-grafik"
        fillOpacity={0.18}
      />
      <path
        d={d}
        fill="none"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-grafik"
      />
      {degerler.map((v, i) => {
        const son = i === degerler.length - 1;
        return (
          <g key={gunler[i].gun}>
            <circle
              cx={x(i)}
              cy={y(v)}
              r={son ? 6 : 4}
              strokeWidth="2"
              className="fill-card stroke-grafik"
            />
            <text
              x={x(i)}
              y={y(v) - 13}
              textAnchor="middle"
              className="fill-foreground text-label font-semibold tabular-nums"
            >
              {v}
            </text>
            <text
              x={x(i)}
              y="186"
              textAnchor="middle"
              className={`text-label ${son ? "fill-foreground font-semibold" : "fill-muted-foreground"}`}
            >
              {formatKisaGun(gunler[i].gun)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
