"use client";

import { useState } from "react";

import { SecimSatiri } from "@/components/SecimSatiri";

import { KARSILASTIR_PARAMETRESI } from "./gorunum";

/**
 * Grafikte program geneliyle karşılaştırılacak ekipler (deneme/ui-ux, 16
 * Aralık): birden çok ekip işaretlenebilir. İşaretli her ekip
 * `karsilastir` adıyla gönderilir (?karsilastir=A&karsilastir=B); hiçbiri
 * işaretli değilse grafikte yalnız program geneli kalır.
 */
export function KarsilastirmaSecimi({
  secenekler,
  secili,
}: {
  secenekler: readonly string[];
  secili: readonly string[];
}) {
  const [isaretli, setIsaretli] = useState<string[]>(() => [...secili]);
  const degistir = (ad: string) =>
    setIsaretli((o) =>
      o.includes(ad)
        ? o.filter((x) => x !== ad)
        : secenekler.filter((x) => x === ad || o.includes(x)),
    );

  return (
    <fieldset className="flex flex-col gap-2 pb-2">
      <legend className="flex w-full items-center justify-between px-2 pb-2 font-heading text-heading-sm text-foreground">
        Grafikte karşılaştır
        <span
          className="font-sans text-body-sm font-normal text-muted-foreground"
          aria-live="polite"
        >
          {isaretli.length === 0 ? "Yalnız program" : `${isaretli.length} ekip`}
        </span>
      </legend>
      {isaretli.map((ad) => (
        <input
          key={ad}
          type="hidden"
          name={KARSILASTIR_PARAMETRESI}
          value={ad}
        />
      ))}
      <div className="flex flex-col">
        {secenekler.map((ad, i) => (
          <SecimSatiri
            key={ad}
            sira={i}
            checked={isaretli.includes(ad)}
            onChange={() => degistir(ad)}
          >
            {ad}
          </SecimSatiri>
        ))}
      </div>
    </fieldset>
  );
}
