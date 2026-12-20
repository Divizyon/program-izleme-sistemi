"use client";

import { useState } from "react";

import { BOLUM_BASLIGI, KUTU } from "@/components/gorunum";
import { KayanSecim } from "@/components/KayanSecim";
import { formatOran } from "@/lib/devam";

import type { EkipKatilimiModeli } from "./ekip-katilimi";

const SEKME = (secili: boolean) =>
  `inline-flex h-8 items-center px-3.5 text-body-sm font-medium whitespace-nowrap transition-[background-color,color] duration-200 motion-reduce:transition-none ${
    secili
      ? "font-semibold text-secili-yazi"
      : "text-muted-foreground hover:text-foreground"
  }`;
const SECIM_KABI =
  "inline-flex w-fit flex-wrap items-center gap-1 bg-muted p-1";

const G = 1000;
const X0 = 80;
const X1 = 960;
const Y = (v: number) => 200 - v * 1.7;

/** Değeri olan noktalardan çizgi; boş noktada çizgi kesilir. */
function yol(oranlar: readonly (number | null)[], x: (i: number) => number) {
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
 * Ana sayfa · Ekiplerin toplam etkinlik katılımı (Dashboard V1): seçili
 * ekibin haftalık ya da sprint bazında etkinlik katılımı ve program
 * ortalaması. Noktanın altındaki düğmeyle hafta/sprint seçilir.
 */
export function EkipKatilimiGrafigi({ model }: { model: EkipKatilimiModeli }) {
  const [donem, setDonem] = useState<"hafta" | "sprint">("hafta");
  const [ekipNo, setEkipNo] = useState(0);
  const seri = model[donem];
  const [secim, setSecim] = useState<number | null>(null);
  const n = seri.etiketler.length;
  const secili = secim === null || secim >= n ? n - 1 : secim;
  const ekip = seri.ekipler[Math.min(ekipNo, seri.ekipler.length - 1)];
  const x = (i: number) =>
    n <= 1 ? (X0 + X1) / 2 : X0 + (i * (X1 - X0)) / (n - 1);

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
      className={`${KUTU} flex min-w-0 flex-col gap-4`}
    >
      <div className="flex flex-wrap items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-11 shrink-0 items-center justify-center bg-secili font-heading text-label text-secili-yazi"
        >
          {ekip?.kisa}
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="ekip-katilimi-basligi" className={BOLUM_BASLIGI}>
            Ekiplerin toplam etkinlik katılımı
            {ekip ? ` · ${ekip.ad}` : ""}
          </h2>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-2.5 text-body-sm text-muted-foreground">
            <span className="font-heading text-heading-lg text-foreground tabular-nums">
              {formatOran(deger)}
            </span>
            {fark !== null && (
              <span
                className={`font-semibold text-foreground ${fark < 0 ? "nokta-destructive" : "nokta-success"}`}
              >
                {fark >= 0 ? `▲ +${fark}` : `▼ ${fark}`} puan
              </span>
            )}
            <span>etkinlik katılımı · {etiket}</span>
          </p>
        </div>
        <KayanSecim
          as="div"
          role="group"
          aria-label="Dönem türü"
          className={SECIM_KABI}
        >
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
              className={SEKME(donem === a)}
            >
              {ad}
            </button>
          ))}
        </KayanSecim>
        <KayanSecim
          as="div"
          role="group"
          aria-label="Ekip seçimi"
          className={SECIM_KABI}
        >
          {seri.ekipler.map((e, i) => (
            <button
              key={e.id}
              type="button"
              aria-pressed={ekip?.id === e.id}
              title={e.ad}
              onClick={() => setEkipNo(i)}
              className={SEKME(ekip?.id === e.id)}
            >
              {e.ad}
            </button>
          ))}
        </KayanSecim>
      </div>

      {n === 0 || !ekip ? (
        <p className="py-10 text-center text-body-md text-muted-foreground">
          Veri yok
        </p>
      ) : (
        <>
          <svg
            viewBox={`0 0 ${G} 215`}
            className="block w-full overflow-visible"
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
              d={yol(seri.program, x)}
              fill="none"
              strokeWidth="2"
              strokeDasharray="6 5"
              className="stroke-muted-foreground"
            />
            {deger !== null && (
              <line
                x1={x(secili)}
                x2={x(secili)}
                y1={Y(deger)}
                y2={200}
                strokeWidth="3"
                className="stroke-chart-1"
              />
            )}
            <path
              d={yol(ekip.oranlar, x)}
              fill="none"
              strokeWidth="4"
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
                  r={i === secili ? 8 : 5}
                  strokeWidth="3"
                  className="fill-card stroke-chart-1"
                >
                  <title>{`${seri.etiketler[i]}: ${formatOran(v)} · ortalama ${formatOran(seri.program[i])}`}</title>
                </circle>
              ),
            )}
          </svg>
          <div className="relative h-10">
            {seri.etiketler.map((t, i) => (
              <button
                key={t + i}
                type="button"
                aria-pressed={i === secili}
                onClick={() => setSecim(i)}
                style={{ left: `${(x(i) / G) * 100}%` }}
                className={`absolute top-0 h-10 max-w-32 -translate-x-1/2 truncate px-2 text-body-sm transition-colors duration-200 motion-reduce:transition-none ${
                  i === secili
                    ? "font-semibold text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-5 text-body-sm text-muted-foreground">
            <span className="flex items-center gap-2">
              <span aria-hidden="true" className="h-1 w-5 bg-chart-1" />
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
