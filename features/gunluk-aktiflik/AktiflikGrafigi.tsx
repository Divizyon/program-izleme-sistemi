import { formatOran } from "@/lib/devam";
import { formatGun } from "@/lib/tarih";

import type { GrafikSerisi } from "./gorunum";
import { GrafikBilgiKutusu } from "./GrafikBilgiKutusu";

// Küçük sütun grafiği (deneme/ui-ux): en çok max-w-2xl (672 px), 1:1 ölçek;
// yazılar büyümez.
const CERCEVE = {
  genislik: 672,
  yukseklik: 170,
  sol: 36,
  sag: 4,
  ust: 8,
  alt: 22,
} as const;
const Y_CIZGILERI = [0, 50, 100] as const;

// Seri başına görünüm: renk tek başına ayırt edici olmasın diye ikinci seri
// içi boş, kenarlı sütun (DESIGN_RULES §3.2, grafik serisi paleti).
const STILLER = [
  // İlk seri marka sarısı (deneme/ui-ux).
  { sutun: "fill-brand", isaret: "bg-brand", kenar: undefined },
  {
    sutun: "fill-card stroke-chart-2",
    isaret: "border-2 border-chart-2",
    kenar: 1.5,
  },
] as const;

/**
 * Günlük aktiflik oranının program günlerine göre sütun grafiği (E4-T01,
 * US-3). Program geneli ve seçilen bir ekip yan yana sütunlarda. Sunucuda SVG
 * olarak çizilir; sütunun üzerine gelince gün ve kesin oran görünür. Ekran
 * okuyucular için aynı veri gizli bir tabloda. Oranı olmayan gün sütun almaz.
 */
export function AktiflikGrafigi({ seriler }: { seriler: GrafikSerisi[] }) {
  const { genislik, yukseklik, sol, sag, ust, alt } = CERCEVE;
  const gunler = seriler[0]?.noktalar.map((n) => n.gun) ?? [];

  if (gunler.length === 0) {
    return (
      <p className="text-body-md text-muted-foreground">
        Bu aralıkta gerçekleşmiş program günü yok.
      </p>
    );
  }

  const icGenislik = genislik - sol - sag;
  const icYukseklik = yukseklik - ust - alt;
  const dilim = icGenislik / gunler.length;
  // Gün dilimi içinde sütun grubu %70, aralarında boşluk; sütun en çok 18 px.
  const sutunGenisligi = Math.min(18, (dilim * 0.7) / seriler.length);
  const grupGenisligi = sutunGenisligi * seriler.length;
  const yKonumu = (oran: number) => ust + icYukseklik * (1 - oran / 100);
  const taban = yKonumu(0);
  const etiketAdimi = Math.max(1, Math.ceil(gunler.length / 10));

  return (
    <GrafikBilgiKutusu bosMetin="Bir sütunun üzerine gelin: gün ve kesin oran burada görünür.">
      <figure className="flex w-full max-w-2xl flex-col gap-2 motion-safe:animate-belir">
        <ul className="flex flex-wrap gap-x-4 gap-y-1">
          {seriler.map((seri, i) => (
            <li
              key={seri.ad}
              className="flex items-center gap-2 text-body-sm font-medium text-foreground"
            >
              <span
                aria-hidden="true"
                className={`inline-block size-2.5 ${STILLER[i].isaret}`}
              />
              {seri.ad}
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
                strokeDasharray={y === 0 ? undefined : "3 5"}
              />
              <text
                x={sol - 6}
                y={yKonumu(y)}
                textAnchor="end"
                dominantBaseline="middle"
                className="fill-muted-foreground text-label"
              >
                %{y}
              </text>
            </g>
          ))}

          {gunler.map((gun, g) => {
            const grupBasi = sol + g * dilim + (dilim - grupGenisligi) / 2;
            // Günün bilgisi sağdaki kutuya gider (GrafikBilgiKutusu).
            const satirlar = seriler
              .map(
                (seri) =>
                  `${seri.ad} · ${formatOran(seri.noktalar[g]?.oran ?? null)}`,
              )
              .join("\n");
            return (
              <g
                key={gun}
                data-baslik={formatGun(gun)}
                data-satirlar={satirlar}
                className="group/gun"
              >
                {/* Günün bütün dilimi üzerine gelmeyi yakalar (görünmez). */}
                <rect
                  x={sol + g * dilim}
                  y={ust}
                  width={dilim}
                  height={icYukseklik}
                  className="fill-transparent group-hover/gun:fill-uzerine"
                />
                {seriler.map((seri, i) => {
                  const oran = seri.noktalar[g]?.oran ?? null;
                  if (oran === null) return null;
                  const y = yKonumu(oran);
                  const stil = STILLER[i];
                  return (
                    <rect
                      key={seri.ad}
                      x={grupBasi + i * sutunGenisligi + (stil.kenar ?? 0) / 2}
                      y={Math.min(y, taban - 1)}
                      width={sutunGenisligi - (stil.kenar ?? 0) - 1}
                      height={Math.max(1, taban - y)}
                      className={stil.sutun}
                      strokeWidth={stil.kenar}
                    />
                  );
                })}
                {g % etiketAdimi === 0 && (
                  <text
                    x={sol + g * dilim + dilim / 2}
                    y={yukseklik - alt + 15}
                    textAnchor="middle"
                    className="fill-muted-foreground text-label"
                  >
                    {formatGun(gun).slice(0, 5)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        <figcaption className="text-body-sm text-muted-foreground">
          Sütunun üzerine gelince gün ve kesin oran sağdaki kutuda görünür.
          Sütun olmayan gün, oranın hesaplanamadığını (programa başlamış
          katılımcı yok) gösterir.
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
    </GrafikBilgiKutusu>
  );
}
