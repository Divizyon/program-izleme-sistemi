"use client";

import { useEffect, useRef, useState } from "react";

import { KUTU } from "@/components/gorunum";
import { OrnekVeriEtiketi } from "@/components/OrnekVeriEtiketi";
import { formatOran } from "@/lib/devam";
import type { GelisimProgrami } from "@/lib/gelisim-programi";

import type { EkipKatilimiModeli } from "./ekip-katilimi";

const G = 1000;
const X0 = 80;
const X1 = 960;
/** Grafiğin ilk (ölçülmeden önceki) yüksekliği, viewBox biriminde. */
const ILK_YUKSEKLIK = 215;
const UST = 30;
const ALT = 15;

/** Oranın dikey yeri: yükseklik kartın boyuna göre ölçülür (kart sayfanın altına uzar). */
function yDegeri(yukseklik: number) {
  return (v: number) => UST + ((100 - v) / 100) * (yukseklik - UST - ALT);
}

/** Değeri olan noktalardan çizgi; boş noktada çizgi kesilir. */
function yol(
  oranlar: readonly (number | null)[],
  x: (i: number) => number,
  Y: (v: number) => number,
) {
  let d = "";
  let kopuk = true;
  oranlar.forEach((v, i) => {
    if (v === null) {
      kopuk = true;
      return;
    }
    d += `${kopuk ? "M" : "L"}${x(i).toFixed(1)} ${Y(v).toFixed(1)} `;
    kopuk = false;
  });
  return d;
}

/**
 * Ana sayfa · Programın etkinlik katılımı (Dashboard V1): seçili
 * ekibin haftalık ya da sprint bazında etkinlik katılımı ve program
 * ortalaması. Noktanın altındaki düğmeyle hafta/sprint seçilir.
 */
export function EkipKatilimiGrafigi({
  program,
  baslik,
  model,
}: {
  program: GelisimProgrami;
  /** Kartın üst etiketi, ör. "Yazılım programının etkinlik katılımı". */
  baslik: string;
  model: EkipKatilimiModeli;
}) {
  const [donem, setDonem] = useState<"hafta" | "sprint">("hafta");
  const [ekipNo, setEkipNo] = useState(0);
  const seri = model[donem];
  const [secim, setSecim] = useState<number | null>(null);
  const n = seri.etiketler.length;
  const secili = secim === null || secim >= n ? n - 1 : secim;
  const ekip = seri.ekipler[Math.min(ekipNo, seri.ekipler.length - 1)];
  const x = (i: number) =>
    n <= 1 ? (X0 + X1) / 2 : X0 + (i * (X1 - X0)) / (n - 1);
  const kap = useRef<HTMLDivElement>(null);
  const [yukseklik, setYukseklik] = useState(ILK_YUKSEKLIK);
  useEffect(() => {
    const el = kap.current;
    if (!el) return;
    const olc = () => {
      const { width, height } = el.getBoundingClientRect();
      if (width > 0 && height > 0) setYukseklik((height / width) * G);
    };
    olc();
    const gozcu = new ResizeObserver(olc);
    gozcu.observe(el);
    return () => gozcu.disconnect();
  }, [n]);
  const Y = yDegeri(yukseklik);

  const deger = ekip?.oranlar[secili] ?? null;
  const onceki = secili > 0 ? (ekip?.oranlar[secili - 1] ?? null) : null;
  const fark =
    deger === null || onceki === null ? null : Math.round(deger - onceki);
  const etiket =
    n === 0
      ? ""
      : `${seri.etiketler[secili]}${donem === "hafta" ? " haftası" : ""}${
          secili === n - 1 && seri.sonDevamEdiyor ? " (sürüyor)" : ""
        }`;

  return (
    <section
      aria-labelledby="ekip-katilimi-basligi"
      className={`${KUTU} flex min-w-0 flex-1 flex-col gap-4`}
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          {/* tasarim-kurallari-yoksay: kartın üst etiketi kehribar (PO tasarımı, 21 Aralık). */}
          <p className="text-label font-semibold tracking-wider text-kehribar uppercase">
            {baslik}
            <OrnekVeriEtiketi program={program} />
          </p>
          <h2
            id="ekip-katilimi-basligi"
            className="mt-0.5 font-heading text-heading-md text-foreground"
          >
            {ekip?.ad ?? "Ekip yok"}
          </h2>
        </div>
        <div role="group" aria-label="Dönem türü" className="flex gap-3">
          {(
            [
              ["hafta", "Haftalık"],
              ["sprint", "Sprint"],
            ] as const
          ).map(([a, ad]) => (
            <button
              key={a}
              type="button"
              aria-pressed={donem === a}
              onClick={() => {
                setDonem(a);
                setSecim(null);
              }}
              className={`border-b-2 pb-0.5 text-body-sm font-semibold transition-colors duration-200 motion-reduce:transition-none ${
                donem === a
                  ? "border-foreground text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {ad}
            </button>
          ))}
        </div>
      </div>

      {ekip && (
        <div className="flex min-w-0 items-center gap-3">
          <span className="shrink-0 font-heading text-heading-lg font-semibold text-foreground tabular-nums">
            {formatOran(deger)}
          </span>
          {fark !== null && (
            <span
              className={`shrink-0 rounded-sm border px-1.5 py-0.5 text-label font-semibold text-foreground ${
                fark < 0
                  ? "border-destructive/60 bg-destructive-subtle"
                  : "border-success/60 bg-success-subtle"
              }`}
            >
              {fark >= 0 ? `▲ +${fark}` : `▼ ${fark}`} puan
            </span>
          )}
          <span className="text-label font-normal text-muted-foreground">
            etkinlik katılımı · {etiket}
          </span>
        </div>
      )}

      <div
        role="group"
        aria-label="Ekip seçimi"
        className="grid grid-cols-2 gap-1.5"
      >
        {seri.ekipler.map((e, i) => (
          <button
            key={e.id}
            type="button"
            aria-pressed={ekip?.id === e.id}
            title={e.ad}
            onClick={() => setEkipNo(i)}
            className={`h-9 min-w-0 truncate rounded-md border px-3 text-body-sm font-semibold whitespace-nowrap transition-colors duration-200 motion-reduce:transition-none ${
              ekip?.id === e.id
                ? "border-kehribar bg-chart-1/20 text-foreground"
                : "border-border bg-muted/40 text-foreground hover:bg-muted"
            }`}
          >
            {e.ad}
          </button>
        ))}
      </div>

      {n === 0 || !ekip ? (
        <p className="py-10 text-center text-body-md text-muted-foreground">
          Veri yok
        </p>
      ) : (
        <>
          <div ref={kap} className="relative min-h-28 flex-1">
            <svg
              viewBox={`0 0 ${G} ${yukseklik.toFixed(0)}`}
              className="absolute inset-0 block size-full overflow-visible"
              role="img"
              aria-label={`${ekip.ad}: ${seri.etiketler
                .map((t, i) => `${t} ${formatOran(ekip.oranlar[i])}`)
                .join(", ")}. Program ortalaması: ${seri.program
                .map((v) => formatOran(v))
                .join(", ")}`}
            >
              {[100, 75, 50, 25, 0].map((v) => (
                <g key={v}>
                  <line
                    x1={X0 - 10}
                    x2={X1 + 20}
                    y1={Y(v)}
                    y2={Y(v)}
                    className="stroke-border"
                  />
                  <text
                    x={X0 - 22}
                    y={Y(v) + 4}
                    textAnchor="end"
                    className="fill-muted-foreground text-label"
                  >
                    %{v}
                  </text>
                </g>
              ))}
              <path
                d={yol(seri.program, x, Y)}
                fill="none"
                strokeWidth="2"
                strokeDasharray="6 5"
                className="stroke-muted-foreground"
              />
              <path
                d={yol(ekip.oranlar, x, Y)}
                fill="none"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="stroke-chart-1"
              />
              {ekip.oranlar.map((v, i) =>
                v === null ? null : (
                  <circle
                    key={i}
                    cx={x(i)}
                    cy={Y(v)}
                    r={i === secili ? 7 : 4}
                    strokeWidth="2"
                    className="fill-card stroke-chart-1"
                  >
                    <title>{`${seri.etiketler[i]}: ${formatOran(v)} · ortalama ${formatOran(seri.program[i])}`}</title>
                  </circle>
                ),
              )}
            </svg>
          </div>
          <div className="relative h-8">
            {seri.etiketler.map((t, i) => (
              <button
                key={t + i}
                type="button"
                aria-pressed={i === secili}
                onClick={() => setSecim(i)}
                style={{ left: `${(x(i) / G) * 100}%` }}
                className={`absolute top-0 h-8 max-w-32 -translate-x-1/2 truncate px-2 text-label transition-colors duration-200 motion-reduce:transition-none ${
                  i === secili
                    ? "font-semibold text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-5 text-label font-normal text-muted-foreground">
            <span className="flex items-center gap-2">
              <span aria-hidden="true" className="h-0.5 w-5 bg-chart-1" />
              Seçili ekip
            </span>
            <span className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="w-5 border-t-2 border-dashed border-muted-foreground"
              />
              Program ortalaması ({formatOran(seri.program[secili] ?? null)})
            </span>
          </div>
        </>
      )}
    </section>
  );
}
