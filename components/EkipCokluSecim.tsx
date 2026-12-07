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
    <fieldset className="flex min-w-64 flex-col gap-2">
      <legend className="text-label text-muted-foreground">Ekip</legend>
      <input
        type="search"
        value={arama}
        onChange={(e) => setArama(e.target.value)}
        placeholder="Ekip ara"
        aria-label="Ekip ara"
        aria-controls={`${kimlik}-liste`}
        className="rounded-sm border border-border bg-card px-3 py-2 text-body-md text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      />
      <label className="flex items-center gap-2 text-body-md">
        <input
          type="checkbox"
          checked={tumu}
          disabled={secenekler.length === 0}
          onChange={() => setIsaretli(tumunuSecDegistir(secenekler, isaretli))}
          className="accent-primary"
        />
        Tümünü Seç
      </label>
      <ul
        id={`${kimlik}-liste`}
        className="flex max-h-48 flex-col gap-1 overflow-y-auto rounded-sm border border-border p-2"
      >
        {secenekler.map((ekip) => (
          <li key={ekip} hidden={!gorunen.has(ekip)}>
            <label className="flex items-center gap-2 text-body-md">
              <input
                type="checkbox"
                name={FILTRE_PARAMETRELERI.ekip}
                value={ekip}
                checked={isaretliKume.has(ekip)}
                onChange={() =>
                  setIsaretli(ekibiDegistir(secenekler, isaretli, ekip))
                }
                className="accent-primary"
              />
              {ekip}
            </label>
          </li>
        ))}
        {gorunen.size === 0 && (
          <li className="text-body-sm text-muted-foreground">
            {secenekler.length === 0
              ? "Seçilebilecek ekip yok."
              : "Bu adla ekip yok."}
          </li>
        )}
      </ul>
      <p className="text-body-sm text-muted-foreground" aria-live="polite">
        {tumu || isaretli.length === 0
          ? "Tüm ekipler"
          : `${isaretli.length} ekip seçili`}
      </p>
    </fieldset>
  );
}
