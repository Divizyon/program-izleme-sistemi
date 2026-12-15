import { formatGun } from "@/lib/tarih";
import { yanitSuresiMetni } from "@/lib/yanit-suresi";

import {
  TALEP_METINLERI as M,
  type HaftaTalepSayilari,
} from "./talep-sayilari";

const CERCEVE = {
  // Küçük (deneme/ui-ux): iki grafik yan yana, her biri ~520 px.
  genislik: 520,
  yukseklik: 180,
  // Sol pay, "140 sa" gibi süre etiketleri kesilmesin diye geniş.
  sol: 52,
  sag: 8,
  ust: 10,
  alt: 26,
} as const;
const SAAT = 3_600_000;

/** Ekseni 4 eşit parçaya bölen, yukarı yuvarlanmış tavan. */
function tavan(enBuyuk: number): number {
  if (enBuyuk <= 4) return 4;
  const adim = Math.ceil(enBuyuk / 4);
  return adim * 4;
}

function haftaEtiketi(h: HaftaTalepSayilari): string {
  return formatGun(h.baslangic).slice(0, 5);
}

/**
 * Seçilen aralıkta haftalık talepler (E4-T03). Üstte gelen ve yanıtlanan
 * sayıları yan yana çubuk (sol gelen, sağ yanıtlanan; yanıtlanan çubuğu
 * çizgili, renk tek başına ayırt edici değil), altta ortalama yanıt süresi
 * (saat). Sunucuda SVG; çubuğun ya da noktanın üzerine gelince kesin değer
 * görünür. Ekran okuyucular için aynı veri gizli bir tabloda.
 */
export function TalepGrafigi({
  haftalar,
  gorunum = "sayi",
}: {
  haftalar: HaftaTalepSayilari[];
  /** "sayi": gelen ve yanıtlanan; "sure": yalnız ortalama yanıt süresi
   *  (küçük; tablodaki düğmeyle açılır). */
  gorunum?: "sayi" | "sure";
}) {
  if (haftalar.length === 0) {
    return <p className="text-body-md text-muted-foreground">{M.haftaYok}</p>;
  }
  const { genislik, yukseklik, sol, sag, ust, alt } = CERCEVE;
  const icGenislik = genislik - sol - sag;
  const icYukseklik = yukseklik - ust - alt;
  const dilim = icGenislik / haftalar.length;
  const cubuk = Math.min(18, dilim / 3);
  const merkez = (i: number) => sol + dilim * i + dilim / 2;
  const etiketAdimi = Math.max(1, Math.ceil(haftalar.length / 10));

  const sayiTavani = tavan(Math.max(...haftalar.map((h) => h.gelen)));
  const ySayi = (n: number) => ust + icYukseklik * (1 - n / sayiTavani);

  const saatler = haftalar.map((h) =>
    h.ortalamaYanitMs === null ? null : h.ortalamaYanitMs / SAAT,
  );
  const saatTavani = tavan(
    Math.ceil(Math.max(0, ...saatler.map((s) => s ?? 0))),
  );
  const ySaat = (s: number) => ust + icYukseklik * (1 - s / saatTavani);
  const parcalar: string[] = [];
  let parca: string[] = [];
  saatler.forEach((s, i) => {
    if (s === null) {
      if (parca.length > 1) parcalar.push(parca.join(" "));
      parca = [];
      return;
    }
    parca.push(`${merkez(i).toFixed(1)},${ySaat(s).toFixed(1)}`);
  });
  if (parca.length > 1) parcalar.push(parca.join(" "));

  const ekseni = (deger: (n: number) => number, ust: number, ek: string) =>
    [0, 1, 2, 3, 4].map((k) => {
      const n = (ust / 4) * k;
      return (
        <g key={k}>
          <line
            x1={sol}
            x2={genislik - sag}
            y1={deger(n)}
            y2={deger(n)}
            className="stroke-border"
            strokeWidth={1}
          />
          <text
            x={sol - 8}
            y={deger(n)}
            textAnchor="end"
            dominantBaseline="middle"
            className="fill-muted-foreground text-label"
          >
            {n}
            {ek}
          </text>
        </g>
      );
    });

  const xEtiketleri = haftalar.map(
    (h, i) =>
      i % etiketAdimi === 0 && (
        <text
          key={h.baslangic}
          x={merkez(i)}
          y={yukseklik - alt + 20}
          textAnchor="middle"
          className="fill-muted-foreground text-label"
        >
          {haftaEtiketi(h)}
        </text>
      ),
  );

  return (
    <figure className="flex w-full flex-col gap-3">
      <svg aria-hidden="true" className="absolute h-0 w-0">
        <defs>
          <pattern
            id="talep-yanitlanan-desen"
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="6" height="6" className="fill-chart-2" />
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="6"
              className="stroke-card"
              strokeWidth={2}
            />
          </pattern>
        </defs>
      </svg>

      {gorunum === "sayi" && (
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          <li className="flex items-center gap-2 text-body-sm font-medium text-foreground">
            <span
              aria-hidden="true"
              className="inline-block size-3 bg-chart-1"
            />
            {M.gelen}
          </li>
          <li className="flex items-center gap-2 text-body-sm font-medium text-foreground">
            <svg aria-hidden="true" width="12" height="12">
              <rect
                width="12"
                height="12"
                rx="6"
                fill="url(#talep-yanitlanan-desen)"
              />
            </svg>
            {M.yanitlanan}{" "}
            <span className="text-body-sm text-muted-foreground">
              (çizgili, sağdaki çubuk)
            </span>
          </li>
        </ul>
      )}
      {/* İki grafik alt alta (deneme/ui-ux). */}
      <div className="flex flex-col gap-6">
        {gorunum === "sayi" && (
          <div className="flex min-w-0 flex-col gap-2">
            <p className="font-heading text-heading-sm text-foreground">
              {M.gelen} ve {M.yanitlanan.toLocaleLowerCase("tr")}
            </p>
            <svg
              viewBox={`0 0 ${genislik} ${yukseklik}`}
              className="h-auto w-full max-w-xl"
              role="img"
              aria-label="Haftalık gelen ve yanıtlanan talep sayısı"
            >
              {ekseni(ySayi, sayiTavani, "")}
              {xEtiketleri}
              {haftalar.map((h, i) => (
                <g key={h.baslangic}>
                  <rect
                    x={merkez(i) - cubuk - 1}
                    y={ySayi(h.gelen)}
                    width={cubuk}
                    height={ySayi(0) - ySayi(h.gelen)}
                    rx={Math.min(3, cubuk / 4)}
                    className="fill-chart-1"
                  >
                    <title>{`${formatGun(h.baslangic)} haftası · ${M.gelen}: ${h.gelen}`}</title>
                  </rect>
                  <rect
                    x={merkez(i) + 1}
                    y={ySayi(h.yanitlanan)}
                    width={cubuk}
                    height={ySayi(0) - ySayi(h.yanitlanan)}
                    rx={Math.min(3, cubuk / 4)}
                    fill="url(#talep-yanitlanan-desen)"
                  >
                    <title>{`${formatGun(h.baslangic)} haftası · ${M.yanitlanan}: ${h.yanitlanan}`}</title>
                  </rect>
                </g>
              ))}
            </svg>
          </div>
        )}

        {gorunum === "sure" && (
          <div className="flex min-w-0 flex-col gap-2">
            <p className="font-heading text-heading-sm text-foreground">
              {M.ortalama} (saat)
            </p>
            <svg
              viewBox={`0 0 ${genislik} ${yukseklik}`}
              className="h-auto w-full max-w-md"
              role="img"
              aria-label="Haftalık ortalama yanıt süresi"
            >
              {ekseni(ySaat, saatTavani, " sa")}
              {xEtiketleri}
              {parcalar.map((p) => (
                <polyline
                  key={p}
                  points={p}
                  fill="none"
                  className="stroke-chart-3"
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              ))}
              {haftalar.map(
                (h, i) =>
                  h.ortalamaYanitMs !== null && (
                    <circle
                      key={h.baslangic}
                      cx={merkez(i)}
                      cy={ySaat(h.ortalamaYanitMs / SAAT)}
                      r={3}
                      className="fill-card stroke-chart-3"
                      strokeWidth={1.5}
                    >
                      <title>{`${formatGun(h.baslangic)} haftası · ${yanitSuresiMetni(h.ortalamaYanitMs)}`}</title>
                    </circle>
                  ),
              )}
            </svg>
          </div>
        )}
      </div>
      <figcaption className="text-body-sm text-muted-foreground">
        {gorunum === "sayi"
          ? "Hafta Pazartesi–Pazar (Türkiye saati); etiket haftanın Pazartesi'si. Çubuğun üzerine gelince kesin değer görünür."
          : "Noktanın üzerine gelince kesin değer görünür. Çizgideki boşluk, o hafta yanıtlanan talep olmadığını gösterir."}
      </figcaption>

      {gorunum === "sayi" && (
        <table className="sr-only">
          <caption>Seçilen aralıkta haftalık talepler</caption>
          <thead>
            <tr>
              <th scope="col">{M.hafta}</th>
              <th scope="col">{M.gelen}</th>
              <th scope="col">{M.yanitlanan}</th>
              <th scope="col">{M.ortalama}</th>
            </tr>
          </thead>
          <tbody>
            {haftalar.map((h) => (
              <tr key={h.baslangic}>
                <th scope="row">{formatGun(h.baslangic)}</th>
                <td>{h.gelen}</td>
                <td>{h.yanitlanan}</td>
                <td>{yanitSuresiMetni(h.ortalamaYanitMs)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </figure>
  );
}
