"use client";

import { useId, useState, type ReactNode } from "react";

import { Ikon } from "./Ikon";

/**
 * Filtre kartı: üst satır her zaman görünür (ör. dönem kısayolları ve kritik
 * filtresi); ayrıntılı filtreler (ekip, tarih) "Filtrele" düğmesiyle açılan
 * bir kutudadır. Kutu kapalıyken içindeki alanlar `inert` olur, form yine
 * sayfada kalır. Kutu her zaman kapalı başlar; etkin ayrıntılı filtre varsa
 * düğmede sayısı görünür.
 */
export function AcilirFiltre({
  sol,
  sag,
  etkinSayisi,
  children,
}: {
  /** Üst satırın solu (her zaman görünür). */
  sol: ReactNode;
  /** Üst satırın sağı, "Filtrele" düğmesinin yanında. */
  sag?: ReactNode;
  /** Etkin ayrıntılı filtre sayısı; 0 ise rozet yok. */
  etkinSayisi: number;
  /** Ayrıntılı filtreler. */
  children: ReactNode;
}) {
  const kimlik = useId();
  const [acik, setAcik] = useState(false);

  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {sol}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-expanded={acik}
            aria-controls={kimlik}
            onClick={() => setAcik((a) => !a)}
            className={`group/ac inline-flex h-9 items-center gap-2 rounded-full ps-3 pe-4 text-body-md font-medium transition-[background-color,color,translate,box-shadow] duration-200 ease-out hover:-translate-y-px active:translate-y-0 motion-reduce:transition-none ${
              acik
                ? "bg-foreground text-background"
                : "border border-border bg-card text-foreground hover:bg-muted hover:shadow-card"
            }`}
          >
            <Ikon ad="ayar" />
            Filtrele
            {etkinSayisi > 0 ? (
              <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary text-label text-primary-foreground tabular-nums">
                {etkinSayisi}
                <span className="sr-only"> etkin filtre</span>
              </span>
            ) : null}
            <span
              className={`transition-transform duration-200 ease-out motion-reduce:transition-none ${
                acik ? "rotate-180" : ""
              }`}
            >
              <Ikon ad="asagi" className="size-3.5" />
            </span>
          </button>
          {sag}
        </div>
      </div>

      {/* grid-rows 0fr → 1fr: yüksekliği ölçmeden yumuşak açılır/kapanır. */}
      <div
        id={kimlik}
        inert={!acik}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
          acik ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="mt-5 border-t border-border pt-5">{children}</div>
        </div>
      </div>
    </div>
  );
}
