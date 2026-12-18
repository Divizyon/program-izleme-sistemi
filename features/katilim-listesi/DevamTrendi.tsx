"use client";

import { useState } from "react";

import { KayanSecim } from "@/components/KayanSecim";
import { formatOran } from "@/lib/devam";
import { formatGun } from "@/lib/tarih";

import type { Esik, TrendModeli, TrendNoktasi } from "./agac";

export const TREND_METINLERI = {
  haftalik: "Haftalık",
  sprint: "Sprint",
  devamEdiyor: "devam ediyor",
  bos: "Seçili aralıkta gösterilecek veri yok.",
  sprintYok: "Bu programda henüz başlamış sprint yok.",
} as const;

type Sekme = "haftalik" | "sprint";

// Grafik tuvali (viewBox): sol kenar eksen yazıları için ayrılmıştır.
const GENISLIK = 640;
const YUKSEKLIK = 270;
const SOL = 64;
const SAG = 616;
const UST = 20;
const ALT = 220;
const EKSEN = [0, 25, 50, 75, 100] as const;

const yDegeri = (oran: number) => ALT - (oran / 100) * (ALT - UST);

/** Noktaların x konumu: tek nokta ortada, çoksa eşit aralıklı. */
export function noktaX(sira: number, adet: number): number {
  return adet === 1 ? (SOL + SAG) / 2 : SOL + (sira * (SAG - SOL)) / (adet - 1);
}

/** Satır ve nokta ipucu: "Hafta 3: %66,1" ya da "veri yok". */
export function noktaIpucu(n: TrendNoktasi): string {
  return `${n.ad}: ${n.oran === null ? "veri yok" : formatOran(n.oran)}${
    n.devamEdiyor ? " (devam ediyor)" : ""
  }`;
}

/**
 * Devam trendi kartının içeriği (196): Haftalık / Sprint sekmeleri, solda çizgi
 * grafik, sağda hafta (sprint) listesi. Bir noktaya ya da satıra tıklayınca
 * ikisi birlikte vurgulanır. Oran yoksa nokta çizilmez (%0 değil, boşluk).
 * Eşiğin altındaki noktalar kritik renkli çerçeveli; devam eden dönem kesik
 * çizgili. Renk tek başına anlam taşımaz: eşik altı satırda "kritik" yazar.
 */
export function DevamTrendi({
  trend,
  esik,
}: {
  trend: TrendModeli;
  esik: Esik;
}) {
  const [sekme, setSekme] = useState<Sekme>("haftalik");
  const [vurgulu, setVurgulu] = useState<number | null>(null);
  const noktalar = trend[sekme];
  const secili = vurgulu !== null && vurgulu < noktalar.length ? vurgulu : null;

  const konumlu = noktalar.map((n, i) => ({
    n,
    i,
    x: noktaX(i, noktalar.length),
    y: n.oran === null ? null : yDegeri(n.oran),
  }));
  const cizilen = konumlu.filter(
    (k): k is typeof k & { y: number } => k.y !== null,
  );
  const cizgi = cizilen.map((k) => `${k.x},${k.y.toFixed(1)}`).join(" ");
  const alan =
    cizilen.length > 1
      ? `M ${cizilen[0].x} ${ALT} L ${cizilen
          .map((k) => `${k.x} ${k.y.toFixed(1)}`)
          .join(" L ")} L ${cizilen.at(-1)!.x} ${ALT} Z`
      : "";

  return (
    <div className="flex flex-col gap-3">
      <KayanSecim
        aria-label="Devam trendi görünümü"
        className="inline-flex w-fit items-center gap-1 bg-muted p-1"
      >
        {(["haftalik", "sprint"] as const).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={sekme === s}
            onClick={() => {
              setSekme(s);
              setVurgulu(null);
            }}
            className={`inline-flex h-8 items-center px-4 text-body-sm font-medium whitespace-nowrap transition-[background-color,color,box-shadow] duration-200 ease-out motion-reduce:transition-none ${
              sekme === s
                ? "bg-secili font-semibold text-secili-yazi shadow-card"
                : "text-muted-foreground hover:bg-card/60 hover:text-foreground"
            }`}
          >
            {TREND_METINLERI[s]}
          </button>
        ))}
      </KayanSecim>

      {noktalar.length === 0 ? (
        <p role="status" className="text-body-md text-muted-foreground">
          {sekme === "sprint" && trend.haftalik.length === 0
            ? TREND_METINLERI.sprintYok
            : TREND_METINLERI.bos}
        </p>
      ) : (
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <svg
            viewBox={`0 0 ${GENISLIK} ${YUKSEKLIK}`}
            className="block w-full"
            role="img"
            aria-label={`Devam oranı trendi, ${sekme === "haftalik" ? "haftalık" : "sprint"}; kritik eşik %${esik}`}
          >
            {EKSEN.map((e) => (
              <g key={e}>
                <line
                  x1={SOL}
                  x2={SAG}
                  y1={yDegeri(e)}
                  y2={yDegeri(e)}
                  strokeDasharray="3 4"
                  className="stroke-border"
                />
                <text
                  x={SOL - 12}
                  y={yDegeri(e) + 4}
                  textAnchor="end"
                  className="fill-muted-foreground text-label"
                >
                  %{e}
                </text>
              </g>
            ))}
            {/* Kritik eşik çizgisi */}
            <line
              x1={SOL}
              x2={SAG}
              y1={yDegeri(esik)}
              y2={yDegeri(esik)}
              strokeWidth={1.4}
              className="stroke-destructive"
            />
            {alan && <path d={alan} className="fill-brand opacity-20" />}
            {cizilen.length > 1 && (
              <polyline
                points={cizgi}
                fill="none"
                strokeWidth={2.2}
                strokeLinejoin="round"
                strokeLinecap="round"
                className="stroke-brand"
              />
            )}
            {konumlu.map(({ n, i, x, y }) => (
              <g key={n.no}>
                {y !== null && (
                  <circle
                    cx={x}
                    cy={y}
                    r={secili === i ? 7.5 : 5.5}
                    strokeWidth={2}
                    strokeDasharray={n.devamEdiyor ? "3 2" : undefined}
                    className={`${
                      n.esikAltinda ? "stroke-destructive" : "stroke-foreground"
                    } ${secili === i ? "fill-brand" : "fill-card"}`}
                  />
                )}
                <circle
                  cx={x}
                  cy={y ?? ALT}
                  r={16}
                  fill="transparent"
                  tabIndex={0}
                  role="button"
                  aria-label={noktaIpucu(n)}
                  aria-pressed={secili === i}
                  onClick={() => setVurgulu(secili === i ? null : i)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setVurgulu(secili === i ? null : i);
                    }
                  }}
                  className="cursor-pointer"
                >
                  <title>{noktaIpucu(n)}</title>
                </circle>
                <text
                  x={x}
                  y={250}
                  textAnchor="middle"
                  className="fill-muted-foreground text-label"
                >
                  {sekme === "haftalik" ? `H${n.no}` : n.ad}
                </text>
              </g>
            ))}
          </svg>

          <ul className="flex flex-col gap-2">
            {noktalar.map((n, i) => (
              <li key={n.no}>
                <button
                  type="button"
                  aria-pressed={secili === i}
                  onClick={() => setVurgulu(secili === i ? null : i)}
                  className={`flex w-full items-center gap-3 rounded-md border px-2.5 py-2 text-left transition-colors duration-200 hover:bg-muted motion-reduce:transition-none ${
                    secili === i
                      ? "border-border bg-muted"
                      : "border-transparent"
                  }`}
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted font-heading text-body-sm text-foreground tabular-nums">
                    {n.no}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <span className="flex items-baseline gap-2">
                      <span className="font-heading text-body-md text-foreground">
                        {n.ad}
                      </span>
                      <span className="text-label text-muted-foreground tabular-nums">
                        {formatGun(n.baslangic)} – {formatGun(n.bitis)}
                      </span>
                      {n.devamEdiyor && (
                        <span className="border border-border px-1.5 text-label text-muted-foreground">
                          {TREND_METINLERI.devamEdiyor}
                        </span>
                      )}
                      <span
                        className={`ml-auto font-heading text-body-md text-foreground tabular-nums ${
                          n.esikAltinda ? "nokta-destructive" : ""
                        }`}
                      >
                        {n.oran === null ? "veri yok" : formatOran(n.oran)}
                        {n.esikAltinda && (
                          <span className="sr-only"> (kritik)</span>
                        )}
                      </span>
                    </span>
                    <span className="h-1.5 overflow-hidden rounded-sm bg-muted">
                      {n.oran !== null && (
                        <span
                          className={`block h-full rounded-sm ${
                            n.esikAltinda ? "bg-destructive" : "bg-brand"
                          }`}
                          style={{
                            width: `${Math.min(100, Math.max(0, n.oran))}%`,
                          }}
                        />
                      )}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
