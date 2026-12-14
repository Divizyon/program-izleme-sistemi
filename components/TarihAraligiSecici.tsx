"use client";

import { useId, useState, type CSSProperties } from "react";

import type { Gun } from "@/lib/devam";
import { FILTRE_PARAMETRELERI, type TarihFiltresi } from "@/lib/ortak-filtre";
import { formatGun } from "@/lib/tarih";
import { seciciSinirlari, type ProgramSiniri } from "@/lib/tarih-araligi";

import { Ikon } from "./Ikon";

const ALAN =
  "h-9 w-full rounded-xl border border-border bg-muted px-3 text-body-md text-foreground tabular-nums transition-colors duration-200 hover:bg-muted-hover focus-visible:border-ring focus-visible:bg-card";

/**
 * Tarih aralığı seçici (T-36.1). Bir GET formunun içinde kullanılır:
 * `baslangic` ve `bitis` gönderilir, ortak filtre (lib/ortak-filtre.ts) okur.
 * Program dışındaki günler ve bitişten sonraki başlangıç / başlangıçtan önceki
 * bitiş seçilemez (min/max). Tarihler sayıyla gösterilir: GG.AA.YYYY. İki alan
 * da boşsa Tüm Program.
 *
 * Görünüm (deneme/ui-ux): açılır filtre listesinde tek bir "Tarihler"
 * satırı; basınca tarih alanları altında açılır. Kapalıyken alanlar sayfada
 * kalır (form değerleri gönderilir) ama `inert` olur.
 */
export function TarihAraligiSecici({
  tarih,
  sinir,
}: {
  /** Ortak filtredeki tarih. */
  tarih: TarihFiltresi;
  /** Programın ilk ve son günü; bilinmiyorsa null. */
  sinir: ProgramSiniri | null;
}) {
  const [baslangic, setBaslangic] = useState<Gun | "">(
    tarih.tur === "aralik" ? tarih.baslangic : "",
  );
  const [bitis, setBitis] = useState<Gun | "">(
    tarih.tur === "aralik" ? tarih.bitis : "",
  );
  const s = seciciSinirlari(sinir, baslangic, bitis);

  const kimlik = useId();
  const [acik, setAcik] = useState(false);
  const ozet =
    baslangic && bitis
      ? `${formatGun(baslangic)} – ${formatGun(bitis)}`
      : "Tüm Program";

  return (
    <fieldset
      className="liste-ogesi flex flex-col"
      style={{ "--sira": 8 } as CSSProperties}
    >
      <legend className="sr-only">Tarih</legend>
      <button
        type="button"
        aria-expanded={acik}
        aria-controls={kimlik}
        onClick={() => setAcik((a) => !a)}
        className="flex h-9 w-full items-center gap-2 rounded-xl px-3 text-left text-body-md text-foreground transition-colors duration-200 hover:bg-muted motion-reduce:transition-none"
      >
        <span className="text-muted-foreground">
          <Ikon ad="takvim" />
        </span>
        <span className="flex-1 font-medium">Tarihler</span>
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
          <div className="flex flex-col gap-2 px-3 pt-2 pb-1">
            <label className="flex flex-col gap-1 text-label text-muted-foreground">
              Başlangıç
              <input
                type="date"
                lang="tr"
                name={FILTRE_PARAMETRELERI.baslangic}
                value={baslangic}
                min={s.baslangic.min}
                max={s.baslangic.max}
                onChange={(e) => setBaslangic(e.target.value)}
                className={ALAN}
              />
            </label>
            <label className="flex flex-col gap-1 text-label text-muted-foreground">
              Bitiş
              <input
                type="date"
                lang="tr"
                name={FILTRE_PARAMETRELERI.bitis}
                value={bitis}
                min={s.bitis.min}
                max={s.bitis.max}
                onChange={(e) => setBitis(e.target.value)}
                className={ALAN}
              />
            </label>
            <p className="text-label text-muted-foreground tabular-nums">
              {baslangic && bitis
                ? `Seçili: ${formatGun(baslangic)} – ${formatGun(bitis)}`
                : "Seçili: Tüm Program"}
              {sinir && (
                <>
                  {" "}
                  · Program: {formatGun(sinir.ilk)} – {formatGun(sinir.son)}
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </fieldset>
  );
}
