"use client";

import { useState } from "react";

import { formatOran } from "@/lib/devam";
import type { EkipSerisi } from "@/lib/ekip-haftalik-devam";
import { aralikMetni, Y_CIZGILERI } from "@/lib/haftalik-grafik";

import {
  ekipIpucuMetni,
  gorunurluguDegistir,
  KARSILASTIRMA_CERCEVESI,
  serileriCiz,
  ucEtiketleri,
} from "./grafik";

/**
 * Ekiplerin haftalık devam karşılaştırması (T-32.1). Her ekip ayrı renk,
 * desen ve adla tek grafikte çizilir. Lejanttaki kutuyla bir ekip gizlenir ve
 * tekrar gösterilir; gizleme yalnızca bu ekranda, tarayıcıda tutulur. Noktanın
 * üzerine gelince ekip, hafta, tarih aralığı ve kesin oran görünür. Ekran
 * okuyucular için görünen ekiplerin verisi gizli bir tabloda.
 *
 * Bileşene yalnızca ekiplerin haftalık oranları gelir; kişi bazlı veri yok.
 */
export function EkipKarsilastirmaGrafigi({
  seriler,
}: {
  seriler: readonly EkipSerisi[];
}) {
  const [gizli, setGizli] = useState<ReadonlySet<string>>(() => new Set());

  const tumCizimler = serileriCiz(seriler);
  const gorunenler = tumCizimler.filter((c) => !gizli.has(c.ekip.id));
  const etiketler = ucEtiketleri(gorunenler);
  const { genislik, yukseklik, sol, sag, alt } = KARSILASTIRMA_CERCEVESI;
  const haftalar = seriler[0]?.noktalar ?? [];
  const yKonumu = tumCizimler[0]?.cizim.yKonumu;
  const xKonumlari = tumCizimler[0]?.cizim.noktalar.map((n) => n.x) ?? [];
  const etiketAdimi = Math.max(1, Math.ceil(haftalar.length / 10));

  function degistir(ekipId: string) {
    setGizli((onceki) => gorunurluguDegistir(onceki, ekipId));
  }

  return (
    <figure className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-2">
        <legend className="text-label text-muted-foreground">
          Ekipler · gizlemek için kutuyu kaldırın
        </legend>
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {tumCizimler.map(({ ekip, stil }) => (
            <li key={ekip.id}>
              <label className="flex items-center gap-2 text-body-md text-foreground">
                <input
                  type="checkbox"
                  checked={!gizli.has(ekip.id)}
                  onChange={() => degistir(ekip.id)}
                  className="accent-primary"
                />
                <svg width="28" height="10" aria-hidden="true">
                  <line
                    x1="1"
                    x2="27"
                    y1="5"
                    y2="5"
                    className={stil.renk.cizgi}
                    strokeWidth={3}
                    strokeDasharray={stil.desen}
                  />
                </svg>
                {ekip.ad}
              </label>
            </li>
          ))}
        </ul>
        {gizli.size > 0 && (
          <button
            type="button"
            onClick={() => setGizli(new Set())}
            className="self-start text-body-sm text-foreground underline decoration-primary underline-offset-2 hover:decoration-2"
          >
            Bütün ekipleri göster
          </button>
        )}
      </fieldset>

      {yKonumu && (
        <svg
          viewBox={`0 0 ${genislik} ${yukseklik}`}
          className="h-auto w-full"
          role="img"
          aria-label="Ekiplerin program haftalarına göre devam oranı"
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

          {haftalar.map((n, i) =>
            i % etiketAdimi === 0 ? (
              <text
                key={n.no}
                x={xKonumlari[i]}
                y={yukseklik - alt + 20}
                textAnchor="middle"
                className="fill-muted-foreground text-label"
              >
                {n.no}. hafta
              </text>
            ) : null,
          )}

          {gorunenler.map(({ ekip, stil, cizim }) => (
            <g key={ekip.id}>
              {cizim.parcalar.map((p) => (
                <polyline
                  key={p}
                  points={p}
                  fill="none"
                  className={stil.renk.cizgi}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeDasharray={stil.desen}
                />
              ))}
              {cizim.noktalar.map(({ nokta, x, y }) =>
                y === null ? null : (
                  <circle
                    key={nokta.no}
                    cx={x}
                    cy={y}
                    r={4}
                    className={`fill-card ${stil.renk.cizgi}`}
                    strokeWidth={2}
                    // Devam eden hafta kesik çizgili; anlamı ipucunda ve tabloda da yazılı.
                    strokeDasharray={nokta.devamEdiyor ? "3 2" : undefined}
                  >
                    <title>{ekipIpucuMetni(ekip.ad, nokta)}</title>
                  </circle>
                ),
              )}
            </g>
          ))}

          {etiketler.map((e) => (
            <g key={e.ekipId}>
              <line
                x1={e.x + 6}
                x2={genislik - sag + 6}
                y1={e.y}
                y2={e.etiketY}
                className="stroke-border"
                strokeWidth={1}
              />
              <text
                x={genislik - sag + 10}
                y={e.etiketY}
                dominantBaseline="middle"
                className="fill-foreground text-label"
              >
                {e.ad}
              </text>
            </g>
          ))}
        </svg>
      )}

      <figcaption className="text-body-sm text-muted-foreground">
        Her ekip ayrı renk ve desenle çizilir; adı çizginin ucunda ve lejantta
        yazar. Noktanın üzerine gelince ekip, haftanın tarih aralığı ve kesin
        oran görünür. Boşluklar o hafta sayılan etkinlik olmadığını gösterir.
        Kesik çizgili nokta devam eden haftadır.
      </figcaption>

      <table className="sr-only">
        <caption>Ekiplerin haftalık devamı</caption>
        <thead>
          <tr>
            <th scope="col">Hafta</th>
            <th scope="col">Tarih aralığı</th>
            {gorunenler.map(({ ekip }) => (
              <th key={ekip.id} scope="col">
                {ekip.ad}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {haftalar.map((h, i) => (
            <tr key={h.no}>
              <td>
                {h.no}. hafta{h.devamEdiyor ? " (hafta devam ediyor)" : ""}
              </td>
              <td>{aralikMetni(h.baslangic, h.bitis)}</td>
              {gorunenler.map(({ ekip }) => {
                const oran = ekip.noktalar[i]?.oran ?? null;
                return (
                  <td key={ekip.id}>
                    {oran === null ? "Veri yok" : formatOran(oran)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
