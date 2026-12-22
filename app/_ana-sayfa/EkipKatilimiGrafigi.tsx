"use client";

import { useEffect, useId, useRef, useState } from "react";

import { KUTU } from "@/components/gorunum";
import { formatOran } from "@/lib/devam";

import type { EkipKatilimiModeli } from "./ekip-katilimi";
import { enYakinNokta } from "./en-yakin-nokta";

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
 * ortalaması. Noktanın altındaki düğmeyle hafta/sprint seçilir. Çizgi soldan
 * çizilerek gelir; fare (ya da klavye odağı) bir dönemin üzerindeyken o bölüm
 * öne çıkar, kalanı soluklaşır ve yanında oranı yazar.
 */
export function EkipKatilimiGrafigi({
  baslik,
  model,
}: {
  /** Kartın üst etiketi, ör. "Yazılım programının etkinlik katılımı". */
  baslik: string;
  model: EkipKatilimiModeli;
}) {
  const [donem, setDonem] = useState<"hafta" | "sprint">("hafta");
  const [ekipNo, setEkipNo] = useState(0);
  const seri = model[donem];
  const [secim, setSecim] = useState<number | null>(null);
  /** Farenin ya da odağın üzerinde olduğu dönem. */
  const [uzeri, setUzeri] = useState<number | null>(null);
  const kirpma = useId();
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
  const one = uzeri !== null && uzeri < n ? uzeri : null;
  const oneDeger = one === null ? null : (ekip?.oranlar[one] ?? null);
  const oneOrtalama = one === null ? null : (seri.program[one] ?? null);
  const oneY = Y(oneDeger ?? oneOrtalama ?? 50);
  const adim = n <= 1 ? X1 - X0 : (X1 - X0) / (n - 1);
  const soluk = `transition-opacity duration-200 motion-reduce:transition-none ${
    one === null ? "" : "opacity-40"
  }`;
  const imlectenSira = (e: { clientX: number; currentTarget: Element }) => {
    const { left, width } = e.currentTarget.getBoundingClientRect();
    return enYakinNokta(((e.clientX - left) / width) * G, n, X0, X1);
  };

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
          <p className="text-label font-semibold tracking-wider text-vurgu-yazi uppercase">
            {baslik}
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
                setUzeri(null);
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
                ? "border-kehribar bg-grafik/20 text-foreground"
                : "ic-kutu border-border bg-muted/40 text-foreground hover:bg-muted"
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
          <div
            ref={kap}
            className="relative min-h-28 flex-1 cursor-pointer"
            onPointerMove={(e) => setUzeri(imlectenSira(e))}
            onPointerLeave={() => setUzeri(null)}
            onClick={(e) => setSecim(imlectenSira(e))}
          >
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
              {one !== null && (
                <line
                  x1={x(one)}
                  x2={x(one)}
                  y1={Y(100)}
                  y2={Y(0)}
                  strokeWidth="2"
                  className="stroke-grafik/40"
                />
              )}
              <path
                d={yol(seri.program, x, Y)}
                fill="none"
                strokeWidth="2"
                strokeDasharray="6 5"
                className={`stroke-muted-foreground ${soluk}`}
              />
              <path
                key={`${donem}-${ekip.id}`}
                pathLength={1}
                d={yol(ekip.oranlar, x, Y)}
                fill="none"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={`eo-yol stroke-grafik ${soluk}`}
              />
              {/* Üzerine gelinen dönemin çizgi parçası: kalın ve dolu renk. */}
              {one !== null && (
                <>
                  <clipPath id={kirpma}>
                    <rect
                      x={x(one) - adim / 2}
                      y={0}
                      width={adim}
                      height={yukseklik}
                    />
                  </clipPath>
                  <path
                    d={yol(ekip.oranlar, x, Y)}
                    clipPath={`url(#${kirpma})`}
                    fill="none"
                    strokeWidth="5"
                    strokeLinejoin="round"
                    className="stroke-grafik"
                  />
                </>
              )}
              {ekip.oranlar.map((v, i) =>
                v === null ? null : (
                  <circle
                    key={i}
                    cx={x(i)}
                    cy={Y(v)}
                    r={i === one ? 11 : i === secili ? 7 : 4}
                    strokeWidth="2"
                    className={`grafik-parcasi stroke-grafik ${
                      i === one
                        ? "fill-grafik"
                        : one === null
                          ? "fill-card"
                          : "fill-card opacity-40"
                    }`}
                  />
                ),
              )}
            </svg>
            {one !== null && (
              <div
                aria-hidden="true"
                style={{
                  left: `${(x(one) / G) * 100}%`,
                  top: `${(oneY / yukseklik) * 100}%`,
                }}
                className={`pointer-events-none absolute z-10 ${
                  one === 0
                    ? "-translate-x-4"
                    : one === n - 1
                      ? "-translate-x-full"
                      : "-translate-x-1/2"
                } ${oneY < yukseklik / 2 ? "pt-4" : "-translate-y-full pb-4"}`}
              >
                <div className="ic-kutu flex flex-col gap-0.5 rounded-md border border-border bg-card px-3 py-2 whitespace-nowrap shadow-md motion-safe:animate-belir">
                  <span className="text-label font-normal text-muted-foreground">
                    {seri.etiketler[one]}
                    {donem === "hafta" ? " haftası" : ""}
                  </span>
                  <span className="font-heading text-heading-lg font-semibold text-foreground tabular-nums">
                    {formatOran(oneDeger)}
                  </span>
                  <span className="text-label font-normal text-muted-foreground">
                    Ortalama {formatOran(oneOrtalama)}
                  </span>
                </div>
              </div>
            )}
          </div>
          <div className="relative h-8">
            {seri.etiketler.map((t, i) => (
              <button
                key={t + i}
                type="button"
                aria-pressed={i === secili}
                onClick={() => setSecim(i)}
                onPointerEnter={() => setUzeri(i)}
                onPointerLeave={() => setUzeri(null)}
                onFocus={(e) => {
                  if (e.currentTarget.matches(":focus-visible")) setUzeri(i);
                }}
                onBlur={() => setUzeri(null)}
                style={{ left: `${(x(i) / G) * 100}%` }}
                className={`absolute top-0 h-8 max-w-32 -translate-x-1/2 truncate px-2 text-label transition-colors duration-200 motion-reduce:transition-none ${
                  i === secili || i === one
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
              <span aria-hidden="true" className="h-0.5 w-5 bg-grafik" />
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
