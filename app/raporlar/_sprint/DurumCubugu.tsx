"use client";

import { useState } from "react";

import type { DurumDilimi } from "./model";
import { DURUM_ZEMINI } from "./renkler";

/**
 * Sprint raporu · durum dağılımı çubuğu. Bir dilimin üzerine gelince durum ve
 * kart sayısı hemen yazılır (Sıla Aktaş, 22 Aralık: "üzerine gelince hangi
 * durum olduğu yazsın"); öteki dilimler hafifçe soluklaşır. Ekran okuyucu için
 * bütün dağılım aria-label'da, sayılar altındaki açıklamada da durur.
 */
export function DurumCubugu({
  durumlar,
  className,
}: {
  durumlar: readonly DurumDilimi[];
  className: string;
}) {
  const [ipucu, setIpucu] = useState<{ sira: number; sol: number } | null>(
    null,
  );
  const secili = ipucu === null ? null : durumlar[ipucu.sira];

  return (
    <div
      className={`relative ${className}`}
      onPointerLeave={() => setIpucu(null)}
    >
      <div
        role="img"
        aria-label={`Durum dağılımı: ${durumlar
          .map((d) => `${d.ad} ${d.sayi}`)
          .join(", ")}`}
        className="flex h-5 gap-0.5 overflow-hidden rounded-md bg-card"
      >
        {durumlar.map((d, i) => (
          <span
            key={d.ad}
            onPointerEnter={(e) => {
              const dilim = e.currentTarget.getBoundingClientRect();
              const kutu =
                e.currentTarget.parentElement!.getBoundingClientRect();
              setIpucu({
                sira: i,
                sol: dilim.left - kutu.left + dilim.width / 2,
              });
            }}
            className={`block h-full transition-opacity duration-200 motion-reduce:transition-none ${DURUM_ZEMINI[d.renk]} ${
              ipucu !== null && ipucu.sira !== i ? "opacity-50" : ""
            }`}
            style={{ flexGrow: d.sayi, flexBasis: 0 }}
          />
        ))}
      </div>
      {secili && ipucu && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-full z-10 mb-2 flex -translate-x-1/2 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1.5 text-body-sm whitespace-nowrap text-foreground shadow-card"
          style={{ left: ipucu.sol }}
        >
          <span className={`size-2.5 shrink-0 ${DURUM_ZEMINI[secili.renk]}`} />
          {secili.ad}:{" "}
          <b className="font-heading tabular-nums">{secili.sayi}</b>
        </div>
      )}
    </div>
  );
}
