"use client";

import { useId, useState, type CSSProperties } from "react";

import { Ikon, type IkonAdi } from "./Ikon";

type Secenek = { deger: string; etiket: string };

const SATIR =
  "liste-ogesi flex min-h-9 cursor-pointer items-center gap-2 px-3 py-1.5 text-body-md text-foreground transition-colors duration-200 select-none hover:bg-muted has-checked:font-semibold has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-ring motion-reduce:transition-none";

/**
 * Açılır filtrenin içinde doğrudan görünen tek seçimli liste (deneme/ui-ux):
 * ekip seçimiyle aynı kavram; seçili satır kalın, sağında turuncu tik.
 * Seçim filtrenin altındaki "Göster" ile uygulanır.
 */
export function TekliSecimListesi({
  name,
  secili,
  secenekler,
  onSec,
}: {
  name: string;
  secili: string;
  secenekler: Secenek[];
  onSec?: (deger: string) => void;
}) {
  return (
    <div role="radiogroup" className="flex flex-col">
      {secenekler.map((s, i) => (
        <label
          key={s.deger || "__bos"}
          style={{ "--sira": i } as CSSProperties}
          className={SATIR}
        >
          <input
            type="radio"
            name={name}
            value={s.deger}
            defaultChecked={s.deger === secili}
            onChange={() => onSec?.(s.deger)}
            className="peer sr-only"
          />
          {/* Uzun ad kesilmez, alt satıra geçer (deneme/ui-ux). */}
          <span className="min-w-0 flex-1 break-words">{s.etiket}</span>
          <span className="invisible inline-flex size-5 shrink-0 items-center justify-center bg-primary text-primary-foreground peer-checked:visible">
            <Ikon ad="tik" className="size-3.5" />
          </span>
        </label>
      ))}
    </div>
  );
}

/**
 * Filtre kutusunda katlanır tek seçim (deneme/ui-ux): "Tarihler" satırı
 * gibi; satırda simge, ad ve seçili değer, basınca altında liste açılır.
 */
export function KatlanirTekliSecim({
  baslik,
  ikon,
  sira = 0,
  ...liste
}: {
  baslik: string;
  ikon: IkonAdi;
  sira?: number;
  name: string;
  secili: string;
  secenekler: Secenek[];
}) {
  const kimlik = useId();
  const [acik, setAcik] = useState(false);
  const [deger, setDeger] = useState(liste.secili);
  const ozet = liste.secenekler.find((s) => s.deger === deger)?.etiket ?? "—";
  return (
    <fieldset
      className="liste-ogesi flex flex-col"
      style={{ "--sira": sira } as CSSProperties}
    >
      <legend className="sr-only">{baslik}</legend>
      <button
        type="button"
        aria-expanded={acik}
        aria-controls={kimlik}
        onClick={() => setAcik((a) => !a)}
        className="flex h-9 w-full items-center gap-2 px-3 text-left text-body-md text-foreground transition-colors duration-200 hover:bg-muted motion-reduce:transition-none"
      >
        <span className="text-muted-foreground">
          <Ikon ad={ikon} />
        </span>
        <span className="flex-1 font-medium">{baslik}</span>
        <span className="truncate text-body-sm text-muted-foreground tabular-nums">
          {ozet}
        </span>
        <span
          className={`text-muted-foreground transition-transform duration-200 ease-out motion-reduce:transition-none ${
            acik ? "rotate-180" : ""
          }`}
        >
          <Ikon ad="asagi" className="size-3.5" />
        </span>
      </button>
      {/* grid-rows 0fr → 1fr: yüksekliği ölçmeden yumuşak açılır. */}
      <div
        id={kimlik}
        inert={!acik}
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${
          acik ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="max-h-56 overflow-y-auto pt-1">
            <TekliSecimListesi {...liste} onSec={setDeger} />
          </div>
        </div>
      </div>
    </fieldset>
  );
}
