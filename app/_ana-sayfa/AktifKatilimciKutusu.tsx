"use client";

import { useState } from "react";

import { OrnekVeriEtiketi } from "@/components/OrnekVeriEtiketi";
import { formatOran } from "@/lib/devam";
import {
  GELISIM_PROGRAMLARI,
  type GelisimProgrami,
} from "@/lib/gelisim-programi";
import type { OranGunu } from "@/lib/gunluk-aktiflik-orani";
import { formatKisaGun } from "@/lib/tarih";

import { Bos, Kutu, KUTU_BASLIGI } from "./ozet-parcalari";

/**
 * Ana sayfa · Aktif katılımcı: son program günleri; program filtresine
 * basınca o programın katılımcıları, yeniden basınca hepsi.
 */
export function AktifKatilimciKutusu({
  tumu,
  programlar,
  hata,
}: {
  tumu: readonly OranGunu[];
  programlar: Record<GelisimProgrami, readonly OranGunu[]>;
  hata: boolean;
}) {
  const [program, setProgram] = useState<GelisimProgrami | null>(null);
  const gunler = program ? programlar[program] : tumu;
  const son = gunler.at(-1);
  return (
    <Kutu>
      <h3 className={KUTU_BASLIGI}>
        Aktif katılımcı
        <OrnekVeriEtiketi program={program} />
      </h3>
      <div
        role="group"
        aria-label="Program filtresi"
        className="flex flex-wrap gap-1.5"
      >
        {GELISIM_PROGRAMLARI.map((p) => (
          <button
            key={p.kod}
            type="button"
            aria-pressed={program === p.kod}
            onClick={() => setProgram(program === p.kod ? null : p.kod)}
            className={`h-8 rounded-md border px-2.5 text-label font-semibold whitespace-nowrap transition-colors duration-200 motion-reduce:transition-none ${
              program === p.kod
                ? "border-kehribar bg-chart-1/20 text-foreground"
                : "border-border bg-muted/40 text-foreground hover:bg-muted"
            }`}
          >
            {p.ad}
          </button>
        ))}
      </div>
      {son ? (
        <div className="flex items-start gap-3">
          <p className="flex shrink-0 items-baseline gap-1.5 font-heading text-heading-lg font-semibold text-foreground tabular-nums">
            {son.kisiSayisi}
            <span className="text-body-md font-normal text-muted-foreground">
              / {son.payda}
            </span>
          </p>
          <p className="min-w-0 text-label font-normal text-muted-foreground">
            {formatKisaGun(son.gun)} program günü · programdakilerin{" "}
            {formatOran(son.oran)}&apos;i Günlük&apos;e yazdı
          </p>
        </div>
      ) : (
        <Bos hata={hata} />
      )}
      {gunler.length > 1 && <Kivrim gunler={gunler} />}
    </Kutu>
  );
}

function Kivrim({
  gunler,
}: {
  gunler: readonly { gun: string; kisiSayisi: number | null }[];
}) {
  const degerler = gunler.map((g) => g.kisiSayisi ?? 0);
  const en = Math.max(...degerler, 1);
  const x = (i: number) => 24 + (i * 412) / (gunler.length - 1);
  const y = (v: number) => 150 - (v / en) * 90;
  const d = degerler.map((v, i) => `${i ? "L" : "M"}${x(i)} ${y(v)}`).join(" ");
  return (
    <svg
      viewBox="0 0 460 190"
      className="mt-auto block h-auto w-full overflow-visible"
      role="img"
      aria-label={`Son program günlerinde Günlük'e yazan katılımcı: ${gunler
        .map((g) => `${formatKisaGun(g.gun)} ${g.kisiSayisi}`)
        .join(", ")}`}
    >
      {[60, 105, 150].map((v) => (
        <line
          key={v}
          x1="24"
          x2="436"
          y1={v}
          y2={v}
          className="stroke-border"
        />
      ))}
      <path
        d={`${d} L${x(degerler.length - 1)} 162 L${x(0)} 162 Z`}
        className="fill-chart-1"
        fillOpacity={0.18}
      />
      <path
        d={d}
        fill="none"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-chart-1"
      />
      {degerler.map((v, i) => {
        const son = i === degerler.length - 1;
        return (
          <g key={gunler[i].gun}>
            <circle
              cx={x(i)}
              cy={y(v)}
              r={son ? 6 : 4}
              strokeWidth="2"
              className="fill-card stroke-chart-1"
            />
            <text
              x={x(i)}
              y={y(v) - 13}
              textAnchor="middle"
              className="fill-foreground text-label font-semibold tabular-nums"
            >
              {v}
            </text>
            <text
              x={x(i)}
              y="186"
              textAnchor="middle"
              className={`text-label ${son ? "fill-foreground font-semibold" : "fill-muted-foreground"}`}
            >
              {formatKisaGun(gunler[i].gun)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
