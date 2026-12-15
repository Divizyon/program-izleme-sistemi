"use client";

import { useId, useState, type CSSProperties } from "react";

import {
  ekibiDegistir,
  ekipleriAra,
  isaretliEkipler,
  tumuIsaretliMi,
  tumunuSecDegistir,
} from "@/lib/ekip-secimi";
import { FILTRE_PARAMETRELERI } from "@/lib/ortak-filtre";

import { Ikon } from "./Ikon";

// Satır yüksekliği (h-9 = 36 px). Kayan vurgu bu adımla kayar.
const SATIR_PX = 36;

/**
 * Ekip çoklu seçimi (T-35.1). Bir GET formunun içinde kullanılır: işaretli her
 * ekip `ekip` adıyla gönderilir, adres ?ekip=A&ekip=B olur ve ortak filtre
 * (lib/ortak-filtre.ts) okur. Arama yalnızca listeyi daraltır; aramada görünmeyen
 * işaretli ekipler de gönderilir. Hiçbiri ya da hepsi işaretliyse Tümü sayılır.
 *
 * Görünüm (deneme/ui-ux; React Bits "GlideSelect"): açılır listenin en
 * üstünde arama, altında alt alta ekip satırları. Fare satırlar üzerinde
 * gezerken vurgu satırdan satıra kayar; işaretli satırın sağında tik durur.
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
  // Fare altındaki satırın görünen listedeki sırası; yoksa null.
  const [vurgu, setVurgu] = useState<number | null>(null);

  const gorunenler = ekipleriAra(secenekler, arama);
  const gorunen = new Set(gorunenler);
  const isaretliKume = new Set(isaretli);
  const tumu = tumuIsaretliMi(secenekler, isaretli);

  // Görünen satırlar: önce "Tümünü Seç", sonra aramaya uyan ekipler.
  const sira = new Map(gorunenler.map((e, i) => [e, i + 1]));

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="flex w-full items-center justify-between px-2 pb-2 font-heading text-heading-sm text-foreground">
        Ekip
        <span
          className="font-sans text-label text-muted-foreground"
          aria-live="polite"
        >
          {tumu || isaretli.length === 0
            ? "Tüm ekipler"
            : `${isaretli.length} ekip seçili`}
        </span>
      </legend>
      <label className="liste-ogesi relative block">
        <span className="pointer-events-none absolute inset-y-0 start-3 flex items-center text-muted-foreground">
          <Ikon ad="arama" />
        </span>
        <input
          type="search"
          value={arama}
          onChange={(e) => {
            setArama(e.target.value);
            setVurgu(null);
          }}
          placeholder="Ekip ara"
          aria-label="Ekip ara"
          aria-controls={`${kimlik}-liste`}
          className="h-9 w-full rounded-xl border border-border bg-muted ps-9 pe-3 text-body-md text-foreground transition-colors duration-200 placeholder:text-muted-foreground hover:bg-muted-hover focus-visible:border-ring focus-visible:bg-card"
        />
      </label>
      <ul
        id={`${kimlik}-liste`}
        className="liste-kaydirma relative flex max-h-64 flex-col overflow-y-auto py-1"
        onPointerLeave={() => setVurgu(null)}
      >
        {/* Kayan vurgu */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-9 rounded-xl bg-muted transition-[translate,opacity] duration-200 ease-out motion-reduce:transition-none ${
            vurgu === null ? "opacity-0" : "opacity-100"
          }`}
          style={{ translate: `0 ${(vurgu ?? 0) * SATIR_PX + 4}px` }}
        />
        <li
          className="liste-ogesi"
          style={{ "--sira": 1 } as CSSProperties}
          onPointerEnter={() => setVurgu(0)}
        >
          <label className={SATIR}>
            <input
              type="checkbox"
              checked={tumu}
              disabled={secenekler.length === 0}
              onChange={() =>
                setIsaretli(tumunuSecDegistir(secenekler, isaretli))
              }
              className="peer sr-only"
            />
            <span className="min-w-0 flex-1 truncate font-medium">
              Tümünü Seç
            </span>
            <Tik />
          </label>
        </li>
        {secenekler.map((ekip) => (
          <li
            key={ekip}
            hidden={!gorunen.has(ekip)}
            className="liste-ogesi"
            style={{ "--sira": (sira.get(ekip) ?? 0) + 1 } as CSSProperties}
            onPointerEnter={() => setVurgu(sira.get(ekip) ?? null)}
          >
            <label className={SATIR}>
              <input
                type="checkbox"
                name={FILTRE_PARAMETRELERI.ekip}
                value={ekip}
                checked={isaretliKume.has(ekip)}
                onChange={() =>
                  setIsaretli(ekibiDegistir(secenekler, isaretli, ekip))
                }
                className="peer sr-only"
              />
              <span className="min-w-0 flex-1 truncate">{ekip}</span>
              <Tik />
            </label>
          </li>
        ))}
        {gorunen.size === 0 && (
          <li className="flex h-9 items-center px-3 text-body-sm text-muted-foreground">
            {secenekler.length === 0
              ? "Seçilebilecek ekip yok."
              : "Bu adla ekip yok."}
          </li>
        )}
      </ul>
    </fieldset>
  );
}

// Satır: onay kutusu görünmez ama odaklanabilir; işaretliyken yazı
// kalınlaşır ve sağda tik belirir. Klavye odağı satırın çevresinde.
const SATIR =
  "relative flex h-9 cursor-pointer items-center gap-2 rounded-xl px-3 text-body-md text-foreground select-none has-checked:font-semibold has-disabled:cursor-not-allowed has-disabled:opacity-50 has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-ring";

function Tik() {
  return (
    <span className="invisible inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground peer-checked:visible">
      <Ikon ad="tik" className="size-3.5" />
    </span>
  );
}
