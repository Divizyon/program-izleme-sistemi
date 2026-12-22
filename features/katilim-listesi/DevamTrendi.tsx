"use client";

import { useState } from "react";

import { formatOran } from "@/lib/devam";
import { formatGunAraligi } from "@/lib/tarih";

import type { Esik, TrendModeli, TrendNoktasi } from "./agac";

export const TREND_METINLERI = {
  haftalik: "Haftalık",
  sprint: "Sprint",
  devamEdiyor: "devam ediyor",
  bos: "Seçili aralıkta gösterilecek veri yok.",
  sprintYok: "Bu programda henüz başlamış sprint yok.",
} as const;

export type TrendSekmesi = "haftalik" | "sprint";

// Grafik tuvali (viewBox, tasarımdaki ölçüler): sol kenar eksen yazıları için
// ayrılmıştır. Noktalar 138 birim aralıkla dizilir.
const GENISLIK = 640;
const YUKSEKLIK = 270;
const SOL = 64;
const SAG = 616;
const UST = 30;
const ALT = 220;
const ARALIK = 138;
const EKSEN = [100, 75, 50, 25, 0] as const;

const yDegeri = (oran: number) => UST + (100 - oran) * ((ALT - UST) / 100);

/**
 * Noktaların x konumu: tasarımdaki gibi 138 birim aralıkla soldan başlar;
 * çok nokta varsa grafiğe sığacak şekilde sıkışır; tek nokta ortada.
 */
export function noktaX(sira: number, adet: number): number {
  if (adet === 1) return (SOL + SAG) / 2;
  const aralik = Math.min(ARALIK, (SAG - SOL) / (adet - 1));
  return SOL + sira * aralik;
}

/** Satır ve nokta ipucu: "Hafta 3: %66,1" ya da "veri yok". */
export function noktaIpucu(n: TrendNoktasi): string {
  return `${n.ad}: ${n.oran === null ? "veri yok" : formatOran(n.oran)}${
    n.devamEdiyor ? " (devam ediyor)" : ""
  }`;
}

/**
 * Devam trendi içeriği (196, tasarım: PO-S Katılımcılar V2.1): solda çizgi
 * grafik, sağda hafta (sprint) listesi. Bir noktaya ya da satıra tıklayınca
 * ikisi birlikte vurgulanır. Oran yoksa nokta çizilmez (%0 değil, boşluk).
 * Eşik çizgisi çizilmez; eşiğin altındaki noktalar kırmızı çerçeveli; devam eden dönem kesik
 * çizgili. Renk tek başına anlam taşımaz: eşik altı satırda "kritik" yazar.
 * Sekmeler üstteki satırda (DevamTrendiKarti).
 */
export function DevamTrendi({
  trend,
  esik,
  sekme = "haftalik",
}: {
  trend: TrendModeli;
  esik: Esik;
  sekme?: TrendSekmesi;
}) {
  const [vurgulu, setVurgulu] = useState<number | null>(null);
  const noktalar = trend[sekme];
  const secili = vurgulu !== null && vurgulu < noktalar.length ? vurgulu : null;

  if (noktalar.length === 0)
    return (
      <p role="status" className="text-body-md text-muted-foreground">
        {sekme === "sprint" && trend.haftalik.length === 0
          ? TREND_METINLERI.sprintYok
          : TREND_METINLERI.bos}
      </p>
    );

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
      ? `M${cizilen
          .map((k) => `${k.x},${k.y.toFixed(1)}`)
          .join(" L")} L${cizilen.at(-1)!.x},${ALT} L${cizilen[0].x},${ALT} Z`
      : "";

  return (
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
        {alan && <path d={alan} className="fill-grafik opacity-20" />}
        {cizilen.length > 1 && (
          <polyline
            points={cizgi}
            fill="none"
            strokeWidth={2.2}
            strokeLinejoin="round"
            strokeLinecap="round"
            className="stroke-grafik"
          />
        )}
        {konumlu.map(({ n, i, x, y }) => (
          <g key={n.no}>
            {y !== null && (
              <circle
                cx={x}
                cy={y}
                r={5.5}
                strokeWidth={2}
                strokeDasharray={
                  n.devamEdiyor && secili !== i ? "2 2" : undefined
                }
                className={
                  secili === i
                    ? "fill-foreground stroke-foreground"
                    : `fill-card ${n.esikAltinda ? "stroke-destructive" : "stroke-grafik"}`
                }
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
              className="cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <title>{noktaIpucu(n)}</title>
            </circle>
            <text
              x={x}
              y={250}
              textAnchor="middle"
              className="fill-muted-foreground text-label"
            >
              {n.ad}
            </text>
          </g>
        ))}
      </svg>

      <ul className="flex flex-col gap-2.5">
        {noktalar.map((n, i) => (
          <li key={n.no}>
            <button
              type="button"
              aria-pressed={secili === i}
              onClick={() => setVurgulu(secili === i ? null : i)}
              className={`flex w-full items-center gap-3.5 rounded-md border px-2.5 py-2 text-left hover:bg-muted ${
                secili === i ? "border-border bg-muted" : "border-transparent"
              }`}
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted font-sans text-body-sm font-semibold text-foreground tabular-nums">
                {n.no}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-2">
                <span className="flex items-baseline gap-2.5">
                  <span className="shrink-0 font-heading text-heading-sm font-bold whitespace-nowrap text-foreground">
                    {n.ad}
                  </span>
                  <span
                    title={formatGunAraligi(n.baslangic, n.bitis)}
                    className="min-w-0 truncate text-label whitespace-nowrap text-muted-foreground tabular-nums"
                  >
                    {formatGunAraligi(n.baslangic, n.bitis)}
                  </span>
                  {n.devamEdiyor && (
                    <span className="shrink-0 rounded-md bg-muted px-2 text-label whitespace-nowrap text-muted-foreground">
                      {TREND_METINLERI.devamEdiyor}
                    </span>
                  )}
                  <span
                    className={`ml-auto shrink-0 font-heading text-heading-sm font-bold whitespace-nowrap text-foreground tabular-nums ${
                      n.esikAltinda ? "nokta-destructive" : ""
                    }`}
                  >
                    {n.oran === null ? "veri yok" : formatOran(n.oran)}
                    {n.esikAltinda && <span> (kritik)</span>}
                  </span>
                </span>
                <span className="h-1.5 overflow-hidden rounded-sm bg-muted">
                  {n.oran !== null && (
                    <span
                      className={`block h-full rounded-sm ${
                        n.esikAltinda ? "bg-destructive" : "bg-grafik"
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
  );
}
