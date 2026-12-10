import { formatDegisim, YON_IKONLARI } from "@/lib/degisim";
import { formatOran } from "@/lib/devam";
import type { SprintNoktasi } from "@/lib/sprint-devam";

import {
  aralikMetni,
  cizimHesapla,
  GRAFIK,
  Y_CIZGILERI,
} from "@/lib/haftalik-grafik";

/** Noktanın üzerine gelince görünen metin: sprint, tarih aralığı, kesin oran. */
export function sprintIpucuMetni(n: SprintNoktasi): string {
  const oran = n.oran === null ? "veri yok" : formatOran(n.oran);
  const devam = n.devamEdiyor ? " (sprint devam ediyor)" : "";
  return `${n.ad} · ${aralikMetni(n.baslangic, n.bitis)} · ${oran}${devam}`;
}

/**
 * Sprint bazlı ortalama devam (T-34.1): haftalık grafikle aynı çizim, x
 * ekseninde programın sprintleri. Altında her sprintin tarih aralığı,
 * ortalaması ve önceki sprinte göre değişimi tabloda.
 */
export function SprintGrafigi({ noktalar }: { noktalar: SprintNoktasi[] }) {
  const { noktalar: cizim, parcalar, yKonumu } = cizimHesapla(noktalar);
  const { genislik, yukseklik, sol, sag, alt } = GRAFIK;

  return (
    <figure className="flex flex-col gap-4">
      <svg
        viewBox={`0 0 ${genislik} ${yukseklik}`}
        className="h-auto w-full"
        role="img"
        aria-label="Program sprintlerine göre ortalama devam oranı"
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

        {parcalar.map((p) => (
          <polyline
            key={p}
            points={p}
            fill="none"
            className="stroke-primary"
            strokeWidth={2}
            strokeLinejoin="round"
          />
        ))}

        {cizim.map(({ x, y }, i) => {
          const n = noktalar[i];
          return (
            <g key={n.id}>
              <text
                x={x}
                y={yukseklik - alt + 20}
                // Son etiket sağ kenarda kesilmesin.
                textAnchor={
                  noktalar.length > 1 && i === noktalar.length - 1
                    ? "end"
                    : "middle"
                }
                className="fill-muted-foreground text-label"
              >
                {n.ad}
              </text>
              {y !== null && (
                <circle
                  cx={x}
                  cy={y}
                  r={5}
                  className="fill-card stroke-primary"
                  strokeWidth={2}
                  strokeDasharray={n.devamEdiyor ? "3 2" : undefined}
                >
                  <title>{sprintIpucuMetni(n)}</title>
                </circle>
              )}
            </g>
          );
        })}
      </svg>
      <figcaption className="text-body-sm text-muted-foreground">
        Sprint tarihleri Ortak Veri&apos;den. Boşluklar o sprintte sayılan
        etkinlik olmadığını gösterir. Kesik çizgili nokta devam eden sprinttir;
        oranı o ana kadarki etkinliklerle.
      </figcaption>

      <table className="w-full text-left text-body-md">
        <caption className="sr-only">Sprint bazlı ortalama devam</caption>
        <thead className="text-label text-muted-foreground">
          <tr className="border-b border-border">
            <th scope="col" className="px-3 py-2">
              Sprint
            </th>
            <th scope="col" className="px-3 py-2">
              Tarih aralığı
            </th>
            <th scope="col" className="px-3 py-2 text-right">
              Ortalama devam
            </th>
            <th scope="col" className="px-3 py-2 text-right">
              Değişim
            </th>
          </tr>
        </thead>
        <tbody>
          {noktalar.map((n) => (
            <tr key={n.id} className="border-b border-border hover:bg-muted">
              <td className="px-3 py-2">
                {n.ad}
                {n.devamEdiyor && (
                  <span className="ml-2 text-body-sm text-muted-foreground">
                    (devam ediyor)
                  </span>
                )}
              </td>
              <td className="px-3 py-2">{aralikMetni(n.baslangic, n.bitis)}</td>
              <td className="px-3 py-2 text-right tabular-nums">
                {formatOran(n.oran)}
              </td>
              <td
                className={
                  n.degisim === null
                    ? "px-3 py-2 text-right text-muted-foreground"
                    : n.degisim.yon === "artis"
                      ? "px-3 py-2 text-right text-foreground nokta-success"
                      : n.degisim.yon === "dusus"
                        ? "px-3 py-2 text-right text-foreground nokta-destructive"
                        : "px-3 py-2 text-right"
                }
              >
                {n.degisim && (
                  <span aria-hidden="true" className="mr-1">
                    {YON_IKONLARI[n.degisim.yon]}
                  </span>
                )}
                <span className="tabular-nums">{formatDegisim(n.degisim)}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
