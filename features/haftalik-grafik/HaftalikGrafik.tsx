import { formatOran } from "@/lib/devam";
import type { HaftaNoktasi } from "@/lib/haftalik-devam";
import {
  aralikMetni,
  cizimHesapla,
  GRAFIK,
  ipucuMetni,
  Y_CIZGILERI,
} from "@/lib/haftalik-grafik";

/**
 * Haftalık ortalama devam grafiği (T-30.1). Sunucuda SVG olarak çizilir.
 * Noktanın üzerine gelince hafta, tarih aralığı ve kesin oran görünür
 * (SVG <title>). Ekran okuyucular için aynı veri gizli bir tabloda.
 */
export function HaftalikGrafik({ noktalar }: { noktalar: HaftaNoktasi[] }) {
  const { noktalar: cizim, parcalar, yKonumu } = cizimHesapla(noktalar);
  const { genislik, yukseklik, sol, sag, alt } = GRAFIK;
  // Çok hafta olunca etiketler sıkışmasın: en çok ~10 etiket.
  const etiketAdimi = Math.max(1, Math.ceil(noktalar.length / 10));

  return (
    <figure className="flex flex-col gap-3">
      <svg
        viewBox={`0 0 ${genislik} ${yukseklik}`}
        className="h-auto w-full"
        role="img"
        aria-label="Program haftalarına göre ortalama devam oranı"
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

        {cizim.map(({ nokta, x, y }, i) => (
          <g key={nokta.no}>
            {i % etiketAdimi === 0 && (
              <text
                x={x}
                y={yukseklik - alt + 20}
                textAnchor="middle"
                className="fill-muted-foreground text-label"
              >
                {nokta.no}. hafta
              </text>
            )}
            {y !== null && (
              <circle
                cx={x}
                cy={y}
                r={5}
                className="fill-card stroke-primary"
                strokeWidth={2}
                // Devam eden hafta kesik çizgili; anlamı ipucunda ve tabloda da yazılı.
                strokeDasharray={nokta.devamEdiyor ? "3 2" : undefined}
              >
                <title>{ipucuMetni(nokta)}</title>
              </circle>
            )}
          </g>
        ))}
      </svg>
      <figcaption className="text-body-sm text-muted-foreground">
        Noktanın üzerine gelince haftanın tarih aralığı ve kesin oranı görünür.
        Boşluklar o hafta sayılan etkinlik olmadığını gösterir. Kesik çizgili
        nokta devam eden haftadır; oranı o ana kadarki etkinliklerle.
      </figcaption>

      <table className="sr-only">
        <caption>Haftalık ortalama devam</caption>
        <thead>
          <tr>
            <th scope="col">Hafta</th>
            <th scope="col">Tarih aralığı</th>
            <th scope="col">Ortalama devam</th>
          </tr>
        </thead>
        <tbody>
          {noktalar.map((n) => (
            <tr key={n.no}>
              <td>{n.no}. hafta</td>
              <td>{aralikMetni(n.baslangic, n.bitis)}</td>
              <td>
                {n.oran === null ? "Veri yok" : formatOran(n.oran)}
                {n.devamEdiyor ? " (hafta devam ediyor)" : ""}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
