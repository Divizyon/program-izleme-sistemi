import { formatOran } from "@/lib/devam";
import { formatGun } from "@/lib/tarih";

import type { GrafikSerisi } from "./gorunum";

const CERCEVE = {
  genislik: 720,
  yukseklik: 300,
  sol: 48,
  sag: 16,
  ust: 16,
  alt: 40,
} as const;
const Y_CIZGILERI = [0, 25, 50, 75, 100] as const;

// Seri başına renk ve desen: renk tek başına ayırt edici olmasın diye ikinci
// seri kesik çizgili (DESIGN_RULES §3.2, grafik serisi paleti).
const STILLER = [
  { cizgi: "stroke-chart-1", zemin: "bg-chart-1", desen: undefined },
  { cizgi: "stroke-chart-2", zemin: "bg-chart-2", desen: "6 4" },
] as const;

/**
 * Günlük aktiflik oranının program günlerine göre grafiği (E4-T01, US-3).
 * Program geneli ve seçilen bir ekip aynı grafikte. Sunucuda SVG olarak
 * çizilir; noktanın üzerine gelince gün ve kesin oran görünür. Ekran
 * okuyucular için aynı veri gizli bir tabloda. Oranı olmayan gün nokta almaz,
 * çizgi orada kesilir.
 */
export function AktiflikGrafigi({ seriler }: { seriler: GrafikSerisi[] }) {
  const { genislik, yukseklik, sol, sag, ust, alt } = CERCEVE;
  const gunler = seriler[0]?.noktalar.map((n) => n.gun) ?? [];
  const icGenislik = genislik - sol - sag;
  const icYukseklik = yukseklik - ust - alt;
  const adim = gunler.length > 1 ? icGenislik / (gunler.length - 1) : 0;
  const xKonumu = (i: number) =>
    gunler.length > 1 ? sol + i * adim : sol + icGenislik / 2;
  const yKonumu = (oran: number) => ust + icYukseklik * (1 - oran / 100);
  const etiketAdimi = Math.max(1, Math.ceil(gunler.length / 8));

  const cizimler = seriler.map((seri) => {
    const noktalar = seri.noktalar.map((n, i) => ({
      ...n,
      x: xKonumu(i),
      y: n.oran === null ? null : yKonumu(n.oran),
    }));
    const parcalar: string[] = [];
    let parca: string[] = [];
    for (const n of noktalar) {
      if (n.y === null) {
        if (parca.length > 1) parcalar.push(parca.join(" "));
        parca = [];
        continue;
      }
      parca.push(`${n.x.toFixed(1)},${n.y.toFixed(1)}`);
    }
    if (parca.length > 1) parcalar.push(parca.join(" "));
    return { seri, noktalar, parcalar };
  });

  if (gunler.length === 0) {
    return (
      <p className="text-body-md text-muted-foreground">
        Bu aralıkta gerçekleşmiş program günü yok.
      </p>
    );
  }

  return (
    <figure className="flex flex-col gap-3 motion-safe:animate-belir">
      <ul className="flex flex-wrap gap-x-6 gap-y-2">
        {cizimler.map(({ seri }, i) => (
          <li
            key={seri.ad}
            className="flex items-center gap-2 rounded-full bg-muted px-3 py-1 text-body-sm font-medium text-foreground"
          >
            <span
              aria-hidden="true"
              className={`inline-block h-1 w-5 rounded-full ${STILLER[i].zemin}`}
            />
            {seri.ad}
            {i === 1 && (
              <span className="text-body-sm text-muted-foreground">
                (kesik çizgi)
              </span>
            )}
          </li>
        ))}
      </ul>
      <svg
        viewBox={`0 0 ${genislik} ${yukseklik}`}
        className="h-auto w-full"
        role="img"
        aria-label="Program günlerine göre Günlük aktiflik oranı"
      >
        {Y_CIZGILERI.map((y) => (
          <g key={y}>
            <line
              x1={sol}
              x2={genislik - sag}
              y1={yKonumu(y)}
              y2={yKonumu(y)}
              className="stroke-border"
              strokeWidth={1}
            />
            <text
              x={sol - 8}
              y={yKonumu(y)}
              textAnchor="end"
              dominantBaseline="middle"
              className="fill-muted-foreground text-label"
            >
              %{y}
            </text>
          </g>
        ))}

        {gunler.map(
          (gun, i) =>
            i % etiketAdimi === 0 && (
              <text
                key={gun}
                x={xKonumu(i)}
                y={yukseklik - alt + 20}
                textAnchor="middle"
                className="fill-muted-foreground text-label"
              >
                {formatGun(gun).slice(0, 5)}
              </text>
            ),
        )}

        {cizimler.map(({ seri, noktalar, parcalar }, i) => (
          <g key={seri.ad}>
            {parcalar.map((p) => (
              <polyline
                key={p}
                points={p}
                fill="none"
                className={STILLER[i].cizgi}
                strokeWidth={2.5}
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeDasharray={STILLER[i].desen}
              />
            ))}
            {noktalar.map(
              (n) =>
                n.y !== null && (
                  <circle
                    key={n.gun}
                    cx={n.x}
                    cy={n.y}
                    r={4}
                    className={`fill-card ${STILLER[i].cizgi}`}
                    strokeWidth={2}
                  >
                    <title>
                      {`${seri.ad} · ${formatGun(n.gun)} · ${formatOran(n.oran)}`}
                    </title>
                  </circle>
                ),
            )}
          </g>
        ))}
      </svg>
      <figcaption className="text-body-sm text-muted-foreground">
        Noktanın üzerine gelince gün ve kesin oran görünür. Boşluk, o gün oranın
        hesaplanamadığını (programa başlamış katılımcı yok) gösterir.
      </figcaption>

      <table className="sr-only">
        <caption>Günlük aktiflik oranı, program günlerine göre</caption>
        <thead>
          <tr>
            <th scope="col">Gün</th>
            {seriler.map((s) => (
              <th key={s.ad} scope="col">
                {s.ad}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {gunler.map((gun, i) => (
            <tr key={gun}>
              <th scope="row">{formatGun(gun)}</th>
              {seriler.map((s) => (
                <td key={s.ad}>{formatOran(s.noktalar[i]?.oran ?? null)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
