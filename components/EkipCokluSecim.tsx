"use client";

import { useId, useState } from "react";

import {
  ekibiDegistir,
  ekipleriAra,
  isaretliEkipler,
  tumuIsaretliMi,
  tumunuSecDegistir,
} from "@/lib/ekip-secimi";
import { FILTRE_PARAMETRELERI } from "@/lib/ortak-filtre";

import { Ikon } from "./Ikon";

// Seçim hapı: onay kutusu görünmez ama odaklanabilir; işaretliyken hap koyu
// (ters renk) olur ve solunda tik belirir. Klavye odağı hapın çevresinde.
const HAP =
  "group/hap inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-3 text-body-sm font-medium text-foreground transition-[background-color,color,border-color,translate] duration-200 ease-out select-none hover:-translate-y-px hover:bg-muted has-checked:border-foreground has-checked:bg-foreground has-checked:text-background has-disabled:cursor-not-allowed has-disabled:opacity-50 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring motion-reduce:transition-none";

function Tik() {
  return (
    <span className="hidden group-has-checked/hap:inline-flex">
      <Ikon ad="tik" className="size-3.5" />
    </span>
  );
}

/**
 * Ekip çoklu seçimi (T-35.1). Bir GET formunun içinde kullanılır: işaretli her
 * ekip `ekip` adıyla gönderilir, adres ?ekip=A&ekip=B olur ve ortak filtre
 * (lib/ortak-filtre.ts) okur. Arama yalnızca listeyi daraltır; aramada görünmeyen
 * işaretli ekipler de gönderilir. Hiçbiri ya da hepsi işaretliyse Tümü sayılır.
 */
export function EkipCokluSecim({
  secenekler,
  secili,
}: {
  /** Seçilebilir ekipler, gösterilecek sırada. */
  secenekler: readonly string[];
  /** Ortak filtredeki seçili ekipler; boş liste Tümü. */
  secili: readonly string[];
}) {
  const kimlik = useId();
  const [arama, setArama] = useState("");
  const [isaretli, setIsaretli] = useState(() =>
    isaretliEkipler(secenekler, secili),
  );

  const gorunen = new Set(ekipleriAra(secenekler, arama));
  const isaretliKume = new Set(isaretli);
  const tumu = tumuIsaretliMi(secenekler, isaretli);

  return (
    <fieldset className="relative flex min-w-72 flex-1 flex-col gap-3">
      <legend className="mb-3 font-heading text-heading-sm text-foreground">
        Ekip
      </legend>
      {/* Seçim özeti başlığın sağında */}
      <div className="absolute end-0 top-0">
        <p
          className="rounded-full bg-muted px-2.5 py-0.5 text-label text-muted-foreground"
          aria-live="polite"
        >
          {tumu || isaretli.length === 0
            ? "Tüm ekipler"
            : `${isaretli.length} ekip seçili`}
        </p>
      </div>
      <label className="relative block">
        <span className="pointer-events-none absolute inset-y-0 start-3.5 flex items-center text-muted-foreground">
          <Ikon ad="arama" />
        </span>
        <input
          type="search"
          value={arama}
          onChange={(e) => setArama(e.target.value)}
          placeholder="Ekip ara"
          aria-label="Ekip ara"
          aria-controls={`${kimlik}-liste`}
          className="h-10 w-full rounded-full border border-border bg-muted ps-10 pe-4 text-body-md text-foreground transition-colors duration-200 placeholder:text-muted-foreground hover:bg-muted-hover focus-visible:border-ring focus-visible:bg-card"
        />
      </label>
      <ul
        id={`${kimlik}-liste`}
        className="flex max-h-40 flex-wrap content-start gap-2 overflow-y-auto"
      >
        <li>
          <label className={HAP}>
            <input
              type="checkbox"
              checked={tumu}
              disabled={secenekler.length === 0}
              onChange={() =>
                setIsaretli(tumunuSecDegistir(secenekler, isaretli))
              }
              className="sr-only"
            />
            <Tik />
            Tümünü Seç
          </label>
        </li>
        {secenekler.map((ekip) => (
          <li key={ekip} hidden={!gorunen.has(ekip)}>
            <label className={HAP}>
              <input
                type="checkbox"
                name={FILTRE_PARAMETRELERI.ekip}
                value={ekip}
                checked={isaretliKume.has(ekip)}
                onChange={() =>
                  setIsaretli(ekibiDegistir(secenekler, isaretli, ekip))
                }
                className="sr-only"
              />
              <Tik />
              {ekip}
            </label>
          </li>
        ))}
        {gorunen.size === 0 && (
          <li className="flex h-8 items-center text-body-sm text-muted-foreground">
            {secenekler.length === 0
              ? "Seçilebilecek ekip yok."
              : "Bu adla ekip yok."}
          </li>
        )}
      </ul>
    </fieldset>
  );
}
